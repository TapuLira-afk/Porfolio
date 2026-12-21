import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("../../hooks/useProjects", () => ({ useProjects: vi.fn() }));

import { useProjects } from "../../hooks/useProjects";
import Projects from "./Projects";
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

beforeEach(() => hook.mockReset());
afterEach(() => cleanup());

describe("Projects (topic)", () => {
    it("muestra los proyectos del topic", () => {
        hook.mockReturnValue({ status: "success", projects: [project("Project-2026")], retry: vi.fn() });
        render(<Projects />);
        expect(hook).toHaveBeenCalledWith("proyectos.json");
        expect(screen.getByText("{ proyectos }")).toBeTruthy();
        expect(screen.getByText("Project-2026")).toBeTruthy();
    });

    it("con lista vacía muestra el título sin tarjetas y no rompe", () => {
        hook.mockReturnValue({ status: "success", projects: [], retry: vi.fn() });
        render(<Projects />);
        expect(screen.getByText("{ proyectos }")).toBeTruthy();
        expect(document.querySelector("#proyectos .char-card")).toBeNull();
    });
});
