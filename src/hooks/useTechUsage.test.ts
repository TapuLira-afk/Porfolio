import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import type { ProjectJson } from "../types/projects";

const tech = (nombre: string, svgPath = "", hex = "") => ({ nombre, svgPath, hex });

const entry = (name: string, tecnologias?: ReturnType<typeof tech>[]): ProjectJson => ({
  name,
  description: null,
  lenguajes: [],
  enlaceDemo: "d",
  enlacePage: "p",
  imgUserUrl: "i",
  nameUserUrl: "u",
  ...(tecnologias ? { tecnologias } : {}),
});

const EXERCISES: ProjectJson[] = [
  entry("ej-html", [tech("HTML"), tech("CSS")]),
  entry("ej-react", [tech("React")]),
  entry("sin-tech"), // sin tecnologias: no debe contar
];

const PROJECTS: ProjectJson[] = [
  entry("pro-1", [tech("React"), tech("Spring Boot"), tech("Redis")]), // Redis: categoría desconocida → tools
];

const json = (body: unknown) => Promise.resolve({ ok: true, json: () => Promise.resolve(body) });

let fetchMock: ReturnType<typeof vi.fn>;

// Módulo fresco por test: la caché vive a nivel de módulo.
async function loadUseTechUsage() {
  vi.resetModules();
  return (await import("./useTechUsage")).useTechUsage;
}

beforeEach(() => {
  fetchMock = vi.fn((url: string) =>
    url.endsWith("proyectos.json") ? json(PROJECTS) : json(EXERCISES),
  );
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe("useTechUsage", () => {
  it("suma usos de ejercicios y proyectos, agrupa por categoría y ordena", async () => {
    const useTechUsage = await loadUseTechUsage();
    const { result } = renderHook(() => useTechUsage());
    await waitFor(() => expect(result.current.status).toBe("success"));

    expect(result.current.groups).toEqual([
      {
        id: "frontend",
        items: [
          {
            name: "React",
            count: 2,
            svgPath: "",
            hex: "",
            projects: [
              { name: "ej-react", slug: "ej-react" }, // suma ejercicios + proyectos
              { name: "pro-1", slug: "pro-1" },
            ],
          },
          {
            name: "CSS",
            count: 1,
            svgPath: "",
            hex: "",
            projects: [{ name: "ej-html", slug: "ej-html" }], // empate alfabético antes que HTML
          },
          {
            name: "HTML",
            count: 1,
            svgPath: "",
            hex: "",
            projects: [{ name: "ej-html", slug: "ej-html" }],
          },
        ],
      },
      {
        id: "backend",
        items: [
          {
            name: "Spring Boot",
            count: 1,
            svgPath: "",
            hex: "",
            projects: [{ name: "pro-1", slug: "pro-1" }],
          },
        ],
      },
      {
        id: "tools",
        items: [
          {
            name: "Redis",
            count: 1,
            svgPath: "",
            hex: "",
            projects: [{ name: "pro-1", slug: "pro-1" }],
          },
        ],
      }, // desconocida → tools
    ]);
  });

  it("conserva el svgPath y el hex de cada tecnología para pintar su icono", async () => {
    fetchMock.mockImplementation((url: string) =>
      url.endsWith("proyectos.json")
        ? json([entry("pro-1", [tech("HTML", "M12 2", "E34F26"), tech("React", "M6 0", "61DAFB")])])
        : json([]),
    );
    const useTechUsage = await loadUseTechUsage();
    const { result } = renderHook(() => useTechUsage());
    await waitFor(() => expect(result.current.status).toBe("success"));

    expect(result.current.groups).toEqual([
      {
        id: "frontend",
        items: [
          {
            name: "HTML",
            count: 1,
            svgPath: "M12 2",
            hex: "E34F26",
            projects: [{ name: "pro-1", slug: "pro-1" }],
          },
          {
            name: "React",
            count: 1,
            svgPath: "M6 0",
            hex: "61DAFB",
            projects: [{ name: "pro-1", slug: "pro-1" }],
          },
        ],
      },
    ]);
  });

  it("cuenta una vez los proyectos que salen en los dos ficheros (dedupe por nombre)", async () => {
    // Regresión: tdsgt/Project-2026 están en projects.json Y en proyectos.json;
    // sin dedupe se contaban doble en el medallero.
    const dup = () => entry("tdsgt", [tech("Angular"), tech("Java")]);
    fetchMock.mockImplementation((url: string) =>
      json(url.endsWith("proyectos.json") ? [dup()] : [dup()]),
    );
    const useTechUsage = await loadUseTechUsage();
    const { result } = renderHook(() => useTechUsage());
    await waitFor(() => expect(result.current.status).toBe("success"));

    const flat = result.current.groups.flatMap((g) => g.items);
    expect(flat).toEqual([
      {
        name: "Angular",
        count: 1,
        svgPath: "",
        hex: "",
        projects: [{ name: "tdsgt", slug: "tdsgt" }],
      },
      {
        name: "Java",
        count: 1,
        svgPath: "",
        hex: "",
        projects: [{ name: "tdsgt", slug: "tdsgt" }],
      },
    ]);
  });

  it("genera el slug enlazable de cada proyecto (mismo criterio que useProjects)", async () => {
    fetchMock.mockImplementation((url: string) =>
      url.endsWith("proyectos.json")
        ? json([
            entry("El-Reloj-del-Juicio-Final", [tech("HTML")]),
            entry("game_card", [tech("HTML")]),
          ])
        : json([]),
    );
    const useTechUsage = await loadUseTechUsage();
    const { result } = renderHook(() => useTechUsage());
    await waitFor(() => expect(result.current.status).toBe("success"));

    expect(result.current.groups[0].items[0].projects).toEqual([
      { name: "El-Reloj-del-Juicio-Final", slug: "el-reloj-del-juicio-final" },
      { name: "game_card", slug: "game-card" },
    ]);
  });

  it("las tecnologías excluidas (Laya, Vite) no aparecen en ninguna categoría", async () => {
    fetchMock.mockImplementation((url: string) =>
      url.endsWith("proyectos.json")
        ? json([entry("tdsgt", [tech("Laya"), tech("Angular"), tech("Vite"), tech("HTML")])])
        : json([]),
    );
    const useTechUsage = await loadUseTechUsage();
    const { result } = renderHook(() => useTechUsage());
    await waitFor(() => expect(result.current.status).toBe("success"));

    const names = result.current.groups.flatMap((g) => g.items.map((i) => i.name));
    expect(names).toEqual(["Angular", "HTML"]); // empate → alfabético; ni Laya ni Vite
  });

  it("reparte cada tecnología en su categoría (databases, testing, devops, other)", async () => {
    fetchMock.mockImplementation((url: string) =>
      url.endsWith("proyectos.json")
        ? json([
            entry("p", [
              tech("PostgreSQL"),
              tech("MongoDB"),
              tech("Vitest"),
              tech("k6"),
              tech("Docker"),
              tech("K3s"),
              tech("Python"),
            ]),
          ])
        : json([]),
    );
    const useTechUsage = await loadUseTechUsage();
    const { result } = renderHook(() => useTechUsage());
    await waitFor(() => expect(result.current.status).toBe("success"));

    // Orden de TECH_GROUP_IDS (frontend/backend vacíos se omiten) y alfabético dentro.
    expect(result.current.groups.map((g) => g.id)).toEqual([
      "databases",
      "testing",
      "devops",
      "other",
    ]);
    expect(result.current.groups.map((g) => g.items.map((i) => i.name))).toEqual([
      ["MongoDB", "PostgreSQL"],
      ["k6", "Vitest"],
      ["Docker", "K3s"],
      ["Python"],
    ]);
  });

  it("una tecnología con nombre de propiedad heredada no se pierde: cae en tools", async () => {
    // Regresión: "toString"/"constructor" existen en Object.prototype; sin
    // hasOwnProperty la búsqueda leería la propiedad heredada y el ítem
    // desaparecería del render en vez de caer en tools.
    fetchMock.mockImplementation((url: string) =>
      url.endsWith("proyectos.json")
        ? json([entry("pro-1", [tech("toString"), tech("constructor")])])
        : json([]),
    );
    const useTechUsage = await loadUseTechUsage();
    const { result } = renderHook(() => useTechUsage());
    await waitFor(() => expect(result.current.status).toBe("success"));

    expect(result.current.groups).toEqual([
      {
        id: "tools",
        items: [
          {
            name: "constructor",
            count: 1,
            svgPath: "",
            hex: "",
            projects: [{ name: "pro-1", slug: "pro-1" }],
          }, // orden alfabético tras empate
          {
            name: "toString",
            count: 1,
            svgPath: "",
            hex: "",
            projects: [{ name: "pro-1", slug: "pro-1" }],
          },
        ],
      },
    ]);
  });

  it("cachea una petición por archivo", async () => {
    const useTechUsage = await loadUseTechUsage();
    const a = renderHook(() => useTechUsage());
    const b = renderHook(() => useTechUsage());
    await waitFor(() => expect(a.result.current.status).toBe("success"));
    await waitFor(() => expect(b.result.current.status).toBe("success"));
    expect(fetchMock).toHaveBeenCalledTimes(2); // una vez por archivo
  });

  it("un fallo deja el estado en error y retry vuelve a pedir", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network")); // primer fetch: projects.json
    const useTechUsage = await loadUseTechUsage();
    const { result } = renderHook(() => useTechUsage());
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(fetchMock).toHaveBeenCalledTimes(2); // ambos archivos se pidieron

    result.current.retry();
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(fetchMock).toHaveBeenCalledTimes(3); // solo se repite el archivo fallido
  });
});
