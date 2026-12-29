import { useEffect, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import type { Project, ProjectJson } from "../types/projects";

type State =
  | { status: "loading" }
  | { status: "error"; error: Error }
  | { status: "success"; projects: Project[] };

type StateWithRetry = State & { retry: () => void };

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Partículas españolas que van en minúscula en nombres legibles (salvo la primera).
const PARTICLES = new Set([
  "a",
  "al",
  "con",
  "de",
  "del",
  "e",
  "el",
  "en",
  "la",
  "las",
  "los",
  "o",
  "por",
  "para",
  "y",
]);

// Convierte "El-Reloj-del-Juicio-Final" a "El Reloj del Juicio Final"
export function formatName(name: string): string {
  return name
    .replace(/[-_]/g, " ") // Cambia guiones y guiones bajos por espacios
    .split(" ")
    .filter(Boolean)
    .map((word, i) => {
      const lower = word.toLowerCase();
      if (i > 0 && PARTICLES.has(lower)) return lower; // partícula en minúscula
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function deriveLevel(lenguajes: string[]): number {
  return Math.min(1 + lenguajes.length, 10);
}

// Caché a nivel de módulo por archivo: todos los consumidores comparten la petición.
const cache = new Map<string, Promise<Project[]>>();

function loadFile(file: string): Promise<Project[]> {
  const jsonUrl = `${import.meta.env.BASE_URL}data/${file}`.replace(/\/\//g, "/");
  return fetch(jsonUrl)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<ProjectJson[]>;
    })
    .then((raw) =>
      raw
        .map((p) => ({
          ...p,
          slug: slugify(p.name),
          level: deriveLevel(p.lenguajes),
          prettyName: formatName(p.name),
        }))
        .sort((a, b) => b.level - a.level),
    );
}

function fetchProjects(file: string, fallback?: string): Promise<Project[]> {
  let promise = cache.get(file);
  if (!promise) {
    promise = loadFile(file).catch((error: Error) => {
      // El .en aún no existe (p. ej. workflow sin ejecutar): cae al archivo base.
      if (!fallback) throw error;
      return fetchProjects(fallback);
    });
    cache.set(file, promise);
    // Si falla, limpiamos la entrada para que un reintento vuelva a pedir los datos.
    promise.catch(() => {
      cache.delete(file);
    });
  }
  return promise;
}

// Archivos pedidos por defecto: SOLO projects.json (catálogo completo).
// proyectos.json es su subconjunto `topic:proyecto` — el mismo update-projects.yml
// genera ambos desde la misma API (github.com/TapuLira-afk), así que el superset
// siempre contiene al subconjunto y pedir los dos redundaba (~55 KB por montaje).
// Quien necesite el subconjunto lo pide explícito: useProjects("proyectos.json")
// (Projects.tsx, el carrusel de repos reales).
const DEFAULT_FILES = ["projects.json"];

export function useProjects(file?: string): StateWithRetry {
  const { lang } = useLanguage();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  const files = file ? [file] : DEFAULT_FILES;

  // En inglés se pide la variante .en.json de cada archivo; si no existe, se cae al base.
  const requests = files.map((f) => ({
    resolved: lang === "en" ? f.replace(/\.json$/, ".en.json") : f,
    fallback: lang === "en" ? f : undefined,
  }));

  useEffect(() => {
    let cancelled = false;

    Promise.all(requests.map((r) => fetchProjects(r.resolved, r.fallback)))
      .then((lists) => {
        const byName = new Map<string, Project>();
        for (const list of lists) for (const p of list) byName.set(p.name, p); // último gana
        const projects = [...byName.values()].sort((a, b) => b.level - a.level);
        if (!cancelled) setState({ status: "success", projects });
      })
      .catch((error: Error) => {
        if (!cancelled) setState({ status: "error", error });
      });

    return () => {
      cancelled = true;
    };
  }, [file, lang, attempt]);

  const retry = () => {
    for (const r of requests) {
      cache.delete(r.resolved);
      if (r.fallback) cache.delete(r.fallback);
    }
    setAttempt((n) => n + 1);
  };

  return { ...state, retry };
}
