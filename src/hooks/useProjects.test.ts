import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { formatName } from "./useProjects";
import type { ProjectJson } from "../types/projects";

const RAW: ProjectJson[] = [
    { name: "armeria", description: "A", lenguajes: ["CSS", "JavaScript", "HTML"], enlaceDemo: "d1", enlacePage: "p1", imgUserUrl: "i", nameUserUrl: "u", tecnologias: [{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }] },
    { name: "Solo-Uno", description: null, lenguajes: ["Python"], enlaceDemo: "d2", enlacePage: "p2", imgUserUrl: "i", nameUserUrl: "u" },
];

const json = (body: unknown) => Promise.resolve({ ok: true, json: () => Promise.resolve(body) });

let fetchMock: ReturnType<typeof vi.fn>;

// Módulo fresco por test: la caché vive a nivel de módulo.
async function loadUseProjects() {
    vi.resetModules();
    return (await import("./useProjects")).useProjects;
}

beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe("formatName", () => {
    it("mantiene en minúscula las partículas españolas (del, de, la…)", () => {
        expect(formatName("El-Reloj-del-Juicio-Final")).toBe("El Reloj del Juicio Final");
        expect(formatName("buscador-gasolineras-del-principado")).toBe("Buscador Gasolineras del Principado");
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
        fetchMock.mockRejectedValueOnce(new Error("network"));
        const useProjects = await loadUseProjects();
        const { result } = renderHook(() => useProjects());
        await waitFor(() => expect(result.current.status).toBe("error"));
        fetchMock.mockResolvedValue(json(RAW));
        result.current.retry();
        await waitFor(() => expect(result.current.status).toBe("success"));
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});