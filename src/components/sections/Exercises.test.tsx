import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("../../hooks/useProjects", () => ({ useProjects: vi.fn() }));

import { useProjects } from "../../hooks/useProjects";
import Exercises from "./Exercises";
import type { Project } from "../../types/projects";

const hook = vi.mocked(useProjects);

const project = (name: string): Project => ({
    name,
    description: `Descripción de ${name}`,
    lenguajes: ["HTML"],
    enlaceDemo: `https://github.com/TapuLira-afk/${name}`,
    enlacePage: `https://tapulira-afk.github.io/${name}/`,
    imgUserUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    nameUserUrl: "tapulira-afk",
    slug: name.toLowerCase(),
    level: 2,
    prettyName: name,
});

const success = (projects: Project[]) => ({ status: "success" as const, projects, retry: vi.fn() });

beforeEach(() => hook.mockReset());
afterEach(() => cleanup());

describe("Exercises", () => {
    it("excluye los repos que ya aparecen como proyectos", () => {
        hook.mockImplementation((file) =>
            file === "proyectos.json"
                ? success([project("Project-2026")])
                : success([project("armeria"), project("Project-2026")]),
        );
        render(<Exercises />);
        expect(screen.getByText("armeria")).toBeTruthy();
        expect(screen.queryByText("Project-2026")).toBeNull();
        expect(document.querySelector("#ejercicios")).toBeTruthy();
        expect(screen.getByText("{ ejercicios prácticos }")).toBeTruthy(); // idioma por defecto: ES
    });

    it("si una carga falla muestra error y retry reintenta ambas peticiones", () => {
        const retryAll = vi.fn();
        const retryTopic = vi.fn();
        const error = { status: "error" as const, error: new Error("x"), retry: undefined };
        hook.mockImplementation((file) =>
            file === "proyectos.json"
                ? { ...error, retry: retryTopic }
                : { ...error, retry: retryAll },
        );
        render(<Exercises />);
        expect(screen.getByText("No se pudieron cargar los proyectos.")).toBeTruthy();
        fireEvent.click(screen.getByRole("button"));
        expect(retryAll).toHaveBeenCalledTimes(1);
        expect(retryTopic).toHaveBeenCalledTimes(1);
    });
});
