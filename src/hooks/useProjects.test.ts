import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { formatName } from "./useProjects";
import type { ProjectJson } from "../types/projects";

// Control del idioma activo: vi.mock se hoistea, por eso la variable lleva prefijo "mock".
const mockLang = { current: "es" as "es" | "en" };

vi.mock("../i18n/LanguageContext", () => ({
  useLanguage: () => ({ lang: mockLang.current, t: {}, toggle: () => {} }),
  LanguageProvider: () => null,
}));

const RAW: ProjectJson[] = [
  {
    name: "armeria",
    description: "A",
    lenguajes: ["CSS", "JavaScript", "HTML"],
    enlaceDemo: "d1",
    enlacePage: "p1",
    imgUserUrl: "i",
    nameUserUrl: "u",
    tecnologias: [{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }],
  },
  {
    name: "Solo-Uno",
    description: null,
    lenguajes: ["Python"],
    enlaceDemo: "d2",
    enlacePage: "p2",
    imgUserUrl: "i",
    nameUserUrl: "u",
  },
];

const json = (body: unknown) => Promise.resolve({ ok: true, json: () => Promise.resolve(body) });

let fetchMock: ReturnType<typeof vi.fn>;

// Módulo fresco por test: la caché vive a nivel de módulo.
async function loadUseProjects() {
  vi.resetModules();
  return (await import("./useProjects")).useProjects;
}

beforeEach(() => {
  mockLang.current = "es";
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe("formatName", () => {
  it("mantiene en minúscula las partículas españolas (del, de, la…)", () => {
    expect(formatName("El-Reloj-del-Juicio-Final")).toBe("El Reloj del Juicio Final");
    expect(formatName("buscador-gasolineras-del-principado")).toBe(
      "Buscador Gasolineras del Principado",
    );
  });

  it("capitaliza la primera palabra aunque sea partícula", () => {
    expect(formatName("del-molino")).toBe("Del Molino");
  });

  it("conserva el comportamiento previo para nombres sin partículas", () => {
    expect(formatName("Solo-Uno")).toBe("Solo Uno");
    expect(formatName("Registro_Enunciado")).toBe("Registro Enunciado");
    expect(formatName("armeria")).toBe("Armeria");
  });
});

describe("useProjects", () => {
  it("deriva slug, nivel y nombre legible, y ordena por nivel", async () => {
    fetchMock.mockResolvedValue(json(RAW));
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("success"));
    const projects = result.current.status === "success" ? result.current.projects : [];
    expect(projects.map((p) => p.name)).toEqual(["armeria", "Solo-Uno"]); // nivel 4 antes que 2
    expect(projects[1].slug).toBe("solo-uno");
    expect(projects[1].prettyName).toBe("Solo Uno");
    expect(projects[1].level).toBe(2);
    expect(projects[0].tecnologias).toEqual([{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }]);
  });

  it("cachea una petición por archivo de datos", async () => {
    fetchMock.mockResolvedValue(json(RAW));
    const useProjects = await loadUseProjects();
    const a = renderHook(() => useProjects());
    const b = renderHook(() => useProjects("proyectos.json"));
    await waitFor(() => expect(a.result.current.status).toBe("success"));
    await waitFor(() => expect(b.result.current.status).toBe("success"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const urls = fetchMock.mock.calls.map(([url]) => url as string);
    expect(urls.some((u) => u.endsWith("data/projects.json"))).toBe(true);
    expect(urls.some((u) => u.endsWith("data/proyectos.json"))).toBe(true);
    // Un tercer consumidor del primer archivo no añade peticiones.
    const c = renderHook(() => useProjects());
    await waitFor(() => expect(c.result.current.status).toBe("success"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("un fallo deja el estado en error y retry vuelve a pedir", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network")); // projects.json
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("error"));
    fetchMock.mockResolvedValue(json(RAW));
    result.current.retry();
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(fetchMock).toHaveBeenCalledTimes(2); // 1 fichero × (fallo + reintento)
  });
});

describe("useProjects petición por defecto", () => {
  const urls = () => fetchMock.mock.calls.map(([url]) => url as string);

  const mkProject = (name: string, description: string, lenguajes: string[]): ProjectJson => ({
    name,
    description,
    lenguajes,
    enlaceDemo: "d",
    enlacePage: "p",
    imgUserUrl: "i",
    nameUserUrl: "u",
  });

  it("por defecto solo pide projects.json (proyectos.json es su subconjunto topic:proyecto)", async () => {
    const projectsFile = [
      mkProject("Project-2026", "version projects.json", ["JavaScript"]),
      mkProject("Alfa", "solo en projects.json", ["A", "B", "C", "D", "E", "F", "G"]),
    ];
    fetchMock.mockImplementation(async (input) => {
      const u = String(input);
      if (u.endsWith("data/projects.json")) return json(projectsFile);
      return { ok: false, status: 404 };
    });
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(urls().every((u) => u.endsWith("data/projects.json"))).toBe(true);
    const projects = result.current.status === "success" ? result.current.projects : [];
    // Orden por nivel (8, 4); proyectos.json ya no se pide por defecto.
    expect(projects.map((p) => p.name)).toEqual(["Alfa", "Project-2026"]);
    const dup = projects.find((p) => p.name === "Project-2026");
    expect(dup?.description).toBe("version projects.json");
    expect(dup?.level).toBe(2); // 1 lenguaje → nivel 2 (deriveLevel = len + 1)
  });

  it("con archivo explícito solo pide ese fichero", async () => {
    fetchMock.mockImplementation(async (input) => {
      const u = String(input);
      if (u.endsWith("data/proyectos.json")) return json(RAW);
      return { ok: false, status: 404 };
    });
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects("proyectos.json"));
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("data/proyectos.json");
  });

  it("con lang=en pide projects.en.json y cae a su base si 404 (sin pedir proyectos.*)", async () => {
    mockLang.current = "en";
    const projectsBase = [
      mkProject("Project-2026", "project-2026 base", ["JavaScript"]),
      mkProject("Alfa", "alfa base", ["A", "B", "C", "D", "E", "F", "G"]),
    ];
    fetchMock.mockImplementation(async (input) => {
      const u = String(input);
      if (u.endsWith("data/projects.en.json")) return { ok: false, status: 404 };
      if (u.endsWith("data/projects.json")) return json(projectsBase);
      return { ok: false, status: 404 };
    });
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(urls().some((u) => u.endsWith("data/projects.en.json"))).toBe(true);
    expect(urls().some((u) => u.endsWith("data/projects.json"))).toBe(true);
    // El subconjunto proyectos.* ya no se pide por defecto.
    expect(urls().every((u) => !u.includes("proyectos"))).toBe(true);
    const projects = result.current.status === "success" ? result.current.projects : [];
    expect(projects.map((p) => p.name)).toEqual(["Alfa", "Project-2026"]);
    expect(projects.find((p) => p.name === "Project-2026")?.description).toBe("project-2026 base");
  });

  it("retry limpia la caché y reintentar vuelve a pedir projects.json", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fetchMock.mockResolvedValue(json(RAW));
    result.current.retry();
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1][0])).toContain("data/projects.json");
  });
});

describe("useProjects con idioma", () => {
  const urls = () => fetchMock.mock.calls.map(([url]) => url as string);

  it("con lang=en pide la variante .en.json", async () => {
    mockLang.current = "en";
    fetchMock.mockResolvedValue(json(RAW));
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(urls().some((u) => u.endsWith("data/projects.en.json"))).toBe(true);
  });

  it("con lang=es pide el archivo base", async () => {
    mockLang.current = "es";
    fetchMock.mockResolvedValue(json(RAW));
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(urls().some((u) => u.endsWith("data/projects.json"))).toBe(true);
    expect(urls().every((u) => !u.endsWith(".en.json"))).toBe(true);
  });

  it("si el .en no existe (404), cae al archivo base", async () => {
    mockLang.current = "en";
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith(".en.json") ? { ok: false, status: 404 } : json(RAW),
    );
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(urls()[0].endsWith("data/projects.en.json")).toBe(true);
    expect(urls().some((u) => u.endsWith("data/projects.json"))).toBe(true);
  });

  it("si .en y base fallan, el estado es error", async () => {
    mockLang.current = "en";
    fetchMock.mockResolvedValue({ ok: false, status: 500 });
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("error"));
  });

  it("cambiar de idioma dispara la petición de la otra variante", async () => {
    fetchMock.mockResolvedValue(json(RAW));
    const useProjects = await loadUseProjects();
    const { result, rerender } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("success"));
    mockLang.current = "en";
    rerender();
    await waitFor(() => {
      expect(urls().some((u) => u.endsWith("data/projects.en.json"))).toBe(true);
    });
  });
});
