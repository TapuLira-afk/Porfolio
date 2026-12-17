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

// Convierte "El-Reloj-del-Juicio-Final" a "El Reloj Del Juicio Final"
function formatName(name: string): string {
    return name
        .replace(/[-_]/g, " ") // Cambia guiones y guiones bajos por espacios
        .replace(/\b\w/g, (char) => char.toUpperCase()); // Capitaliza
}

function deriveLevel(lenguajes: string[]): number {
    return Math.min(1 + lenguajes.length, 10);
}

// Caché a nivel de módulo: todos los consumidores comparten la misma petición.
let cache: Promise<Project[]> | null = null;

function fetchProjects(): Promise<Project[]> {
    if (!cache) {
        const jsonUrl = `${import.meta.env.BASE_URL}data/projects.json`.replace(/\/\//g, "/");
        cache = fetch(jsonUrl)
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
        // Si falla, limpiamos la caché para que un reintento vuelva a pedir los datos.
        cache.catch(() => {
            cache = null;
        });
    }
    return cache;
}

export function useProjects(): StateWithRetry {
    const [state, setState] = useState<State>({ status: "loading" });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let cancelled = false;

        fetchProjects()
            .then((projects) => {
                if (!cancelled) setState({ status: "success", projects });
            })
            .catch((error: Error) => {
                if (!cancelled) setState({ status: "error", error });
            });

        return () => { cancelled = true; };
    }, [attempt]);

    const retry = () => {
        cache = null;
        setAttempt((n) => n + 1);
    };

    return { ...state, retry };
}
