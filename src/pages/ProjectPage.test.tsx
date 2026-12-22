import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("../hooks/useProjects", () => ({ useProjects: vi.fn() }));

import { useProjects } from "../hooks/useProjects";
import ProjectPage from "./ProjectPage";
import type { Project } from "../types/projects";

const hook = vi.mocked(useProjects);

const project: Project = {
    name: "Armeria", description: "A", lenguajes: ["HTML"], enlaceDemo: "d", enlacePage: "",
    imgUserUrl: "i", nameUserUrl: "u", slug: "armeria", level: 2, prettyName: "Armeria",
};

beforeEach(() => {
    hook.mockReset();
    window.scrollTo = vi.fn(); // jsdom no implementa scrollTo
});
afterEach(() => cleanup());

describe("ProjectPage (tecnologías detectadas)", () => {
    it("lista lenguajes y tecnologías detectadas en el mismo bloque", () => {
        hook.mockReturnValue({
            status: "success",
            projects: [{ ...project, tecnologias: [{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }] }],
            retry: vi.fn(),
        });
        render(<ProjectPage slug="armeria" />);
        expect(screen.getByText("HTML")).toBeTruthy();
        expect(screen.getByText("React")).toBeTruthy();
        expect(document.querySelector(".project-tech svg path")?.getAttribute("d")).toBeTruthy();
        // El cableado ApiTechIcon → techColor → fill: hex claro de React se pinta tal cual.
        const reactItem = [...document.querySelectorAll(".project-tech li")].find((li) => li.textContent?.includes("React"));
        expect(reactItem?.querySelector("svg path")?.getAttribute("fill")).toBe("#61DAFB");
    });

    it("sin tecnologías detectadas solo lista los lenguajes", () => {
        hook.mockReturnValue({ status: "success", projects: [project], retry: vi.fn() });
        render(<ProjectPage slug="armeria" />);
        expect(screen.getByText("HTML")).toBeTruthy();
        expect(screen.queryByText("React")).toBeNull();
    });
});