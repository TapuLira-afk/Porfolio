import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import CharacterCard from "./CharacterCard";
import type { Project } from "../../types/projects";

const base: Project = {
    name: "Armeria", description: "A", lenguajes: ["HTML"], enlaceDemo: "d", enlacePage: "p",
    imgUserUrl: "i", nameUserUrl: "u", slug: "armeria", level: 2, prettyName: "Armeria",
};

afterEach(() => cleanup());

describe("CharacterCard (tecnologías detectadas)", () => {
    it("no pinta la fila de tecnologías cuando el proyecto no las trae", () => {
        render(<CharacterCard project={base} />);
        expect(screen.queryByText("React")).toBeNull();
        expect(document.querySelector(".char-tech")).toBeNull();
        expect(document.querySelector(".char-tags")?.textContent).toContain("HTML");
    });

    it("no pinta la fila cuando tecnologias es un array vacío", () => {
        render(<CharacterCard project={{ ...base, tecnologias: [] }} />);
        expect(document.querySelector(".char-tech")).toBeNull();
    });

    it("con tecnologias pinta iconos y oculta los tags de texto", () => {
        render(<CharacterCard project={{ ...base, tecnologias: [{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }] }} />);
        expect(screen.getByText("React")).toBeTruthy();
        expect(document.querySelector(".char-tech svg path")?.getAttribute("d")).toBe("M6 0");
        expect(document.querySelector(".char-tags")).toBeNull();
        expect(screen.queryByText("HTML")).toBeNull();
    });
});

describe("CharacterCard (botón de mando)", () => {
    it("el acceso 'ver' lleva el botón de mando con símbolo y etiqueta legible", () => {
        render(<CharacterCard project={base} />);
        const go = document.querySelector(".char-go");
        // El ✕ pixel-art va dentro del botón verde; la etiqueta conserva el nombre.
        expect(go?.querySelector(".pad-btn--go svg")).toBeTruthy();
        expect(go?.textContent).toContain("ver");
    });
});