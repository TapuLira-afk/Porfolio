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
    it("pinta solo las tecnologías unificadas cuando vienen en el payload", () => {
        hook.mockReturnValue({
            status: "success",
            projects: [{ ...project, tecnologias: [{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }] }],
            retry: vi.fn(),
        });
        render(<ProjectPage slug="armeria" />);
        expect(screen.getByText("React")).toBeTruthy();
        // El lenguaje ya NO se pinta aparte: la lista viene unificada desde la API.
        expect(screen.queryByText("HTML")).toBeNull();
        // Cableado ApiTechIcon → techColor → fill: hex claro de React se pinta tal cual.
        const reactItem = [...document.querySelectorAll(".project-tech li")].find((li) => li.textContent?.includes("React"));
        expect(reactItem?.querySelector("svg path")?.getAttribute("fill")).toBe("#61DAFB");
    });

    it("con tecnologias vacío cae al fallback de lenguajes en texto (sin iconos)", () => {
        hook.mockReturnValue({
            status: "success",
            projects: [{ ...project, tecnologias: [] }],
            retry: vi.fn(),
        });
        render(<ProjectPage slug="armeria" />);
        expect(screen.getByText("HTML")).toBeTruthy();
        // Sin iconos de tecnología en la lista (el PixelHand de los enlaces no cuenta).
        expect(document.querySelectorAll(".project-tech li svg").length).toBe(0);
    });

    it("sin tecnologías detectadas solo lista los lenguajes", () => {
        hook.mockReturnValue({ status: "success", projects: [project], retry: vi.fn() });
        render(<ProjectPage slug="armeria" />);
        expect(screen.getByText("HTML")).toBeTruthy();
        expect(screen.queryByText("React")).toBeNull();
    });
});

describe("ProjectPage (botones de mando)", () => {
    it("cada enlace lleva su botón de mando con el símbolo correcto", () => {
        hook.mockReturnValue({
            status: "success",
            projects: [{ ...project, enlaceDemo: "d", enlacePage: "p" }],
            retry: vi.fn(),
        });
        render(<ProjectPage slug="armeria" />);
        const links = [...document.querySelectorAll(".project-code")];
        const demo = links.find((a) => a.textContent?.includes("ver demo"));
        const code = links.find((a) => a.textContent?.includes("ver código"));
        // △ para la demo y □ para el código: si se cruzan los símbolos, esto falla.
        expect(demo?.querySelector(".pad-btn--demo svg")).toBeTruthy();
        expect(code?.querySelector(".pad-btn--code svg")).toBeTruthy();
    });
});

describe("ProjectPage (proyecto no desplegado)", () => {
    it("con desplegado=false oculta el marco de la demo y el botón 'ver demo'", () => {
        hook.mockReturnValue({
            status: "success",
            projects: [{ ...project, enlacePage: "p", desplegado: false }],
            retry: vi.fn(),
        });
        render(<ProjectPage slug="armeria" />);
        // Sin despliegue no se pinta ninguna pantalla de demo...
        expect(document.querySelector(".project-frame")).toBeNull();
        expect(document.querySelector("iframe")).toBeNull();
        expect(screen.queryByText("ver demo")).toBeNull();
        // ...pero la ficha sigue abierta: título, descripción y botón de código.
        expect(screen.getByText("Armeria")).toBeTruthy();
        expect(screen.getByText("A")).toBeTruthy();
        expect(screen.getByText("ver código")).toBeTruthy();
    });

    it("con desplegado=true mantiene el iframe y el botón 'ver demo'", () => {
        hook.mockReturnValue({
            status: "success",
            projects: [{ ...project, enlacePage: "p", desplegado: true }],
            retry: vi.fn(),
        });
        render(<ProjectPage slug="armeria" />);
        expect(document.querySelector("iframe")).toBeTruthy();
        expect(screen.getByText("ver demo")).toBeTruthy();
    });

    it("sin el campo desplegado (datos antiguos) sigue mostrando la demo", () => {
        hook.mockReturnValue({
            status: "success",
            projects: [{ ...project, enlacePage: "p" }],
            retry: vi.fn(),
        });
        render(<ProjectPage slug="armeria" />);
        expect(document.querySelector("iframe")).toBeTruthy();
        expect(screen.getByText("ver demo")).toBeTruthy();
    });
});