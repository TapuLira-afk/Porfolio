import { useEffect, useState } from "react";
import type { Project, ProjectJson } from "../types/projects";

type State =
    | { status: "loading" }
    | { status: "error"; error: Error }
    | { status: "success"; projects: Project[] };

type StateWithRetry = State & { retry: () => void };

function slugify(s: string): string {
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Partículas españolas que van en minúscula en nombres legibles (salvo la primera).
const PARTICLES = new Set(["a", "al", "con", "de", "del", "e", "el", "en", "la", "las", "los", "o", "por", "para", "y"]);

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

function fetchProjects(file: string): Promise<Project[]> {
    let promise = cache.get(file);
    if (!promise) {
        const jsonUrl = `${import.meta.env.BASE_URL}data/${file}`.replace(/\/\//g, "/");
        promise = fetch(jsonUrl)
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
        cache.set(file, promise);
        // Si falla, limpiamos la entrada para que un reintento vuelva a pedir los datos.
        promise.catch(() => {
            cache.delete(file);
        });
    }
    return promise;
}

export function useProjects(file = "projects.json"): StateWithRetry {
    const [state, setState] = useState<State>({ status: "loading" });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let cancelled = false;

        fetchProjects(file)
            .then((projects) => {
                if (!cancelled) setState({ status: "success", projects });
            })
            .catch((error: Error) => {
                if (!cancelled) setState({ status: "error", error });
            });

        return () => { cancelled = true; };
    }, [file, attempt]);

    const retry = () => {
        cache.delete(file);
        setAttempt((n) => n + 1);
    };

    return { ...state, retry };
}
