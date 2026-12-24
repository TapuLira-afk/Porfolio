import { useEffect, useState } from "react";
import { TECH_GROUP_IDS, techCategoryOf, type TechCategoryId } from "../data/technologies";
import type { ProjectJson } from "../types/projects";

export type TechUsageItem = {
  name: string;
  count: number;
  svgPath: string;
  hex: string;
};
export type TechUsageGroup = { id: TechCategoryId; items: TechUsageItem[] };

export type TechUsageState = {
  status: "loading" | "success" | "error";
  groups: TechUsageGroup[];
  retry: () => void;
};

// Caché a nivel de módulo por archivo: todos los consumidores comparten la petición
// (mismo patrón que useProjects).
const cache = new Map<string, Promise<ProjectJson[]>>();

function fetchJson(file: string): Promise<ProjectJson[]> {
  let promise = cache.get(file);
  if (!promise) {
    const jsonUrl = `${import.meta.env.BASE_URL}data/${file}`.replace(/\/\//g, "/");
    promise = fetch(jsonUrl).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<ProjectJson[]>;
    });
    cache.set(file, promise);
    // Si falla, limpiamos la entrada para que un reintento vuelva a pedir los datos.
    promise.catch(() => {
      cache.delete(file);
    });
  }
  return promise;
}

function buildGroups(entries: ProjectJson[]): TechUsageGroup[] {
  // Conteo + datos del icono (svgPath/hex son consistentes entre entradas;
  // se conserva el primero visto).
  const counts = new Map<string, { count: number; svgPath: string; hex: string }>();
  for (const entry of entries)
    for (const tech of entry.tecnologias ?? []) {
      const prev = counts.get(tech.nombre);
      counts.set(tech.nombre, {
        count: (prev?.count ?? 0) + 1,
        svgPath: prev?.svgPath ?? tech.svgPath,
        hex: prev?.hex ?? tech.hex,
      });
    }

  const byCategory = new Map<TechCategoryId, TechUsageItem[]>();
  for (const [name, icon] of counts) {
    const id = techCategoryOf(name);
    const items = byCategory.get(id) ?? [];
    items.push({ name, count: icon.count, svgPath: icon.svgPath, hex: icon.hex });
    byCategory.set(id, items);
  }

  // Orden fijo de categorías; dentro, desc por conteo y empates alfabéticos;
  // las categorías vacías se omiten.
  return TECH_GROUP_IDS.flatMap((id) => {
    const items = byCategory.get(id);
    if (!items || items.length === 0) return [];
    items.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return [{ id, items }];
  });
}

export function useTechUsage(): TechUsageState {
  const [state, setState] = useState<Omit<TechUsageState, "retry">>({
    status: "loading",
    groups: [],
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading", groups: [] });
    Promise.all([fetchJson("projects.json"), fetchJson("proyectos.json")])
      .then(([exercises, projects]) => {
        if (cancelled) return;
        setState({
          status: "success",
          groups: buildGroups([...exercises, ...projects]),
        });
      })
      .catch(() => {
        if (!cancelled) setState((prev) => ({ ...prev, status: "error" }));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
