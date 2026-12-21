import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Tech from "./Tech";

afterEach(() => cleanup());

const pressed = (el: HTMLElement) => el.getAttribute("aria-pressed") === "true";

describe("Tech — selección de tecnologías", () => {
    it("al hacer clic en otro ítem, la selección se mueve al ítem clicado", () => {
        render(<Tech />);

        const html = screen.getByRole("button", { name: /^HTML/ });
        const css = screen.getByRole("button", { name: /^CSS/ });

        // Estado inicial: el primero viene seleccionado.
        expect(pressed(html)).toBe(true);
        expect(pressed(css)).toBe(false);

        fireEvent.click(css);

        // El ítem clicado pasa a estar seleccionado y el anterior deja de estarlo.
        expect(pressed(css)).toBe(true);
        expect(css.className).toContain("is-active");
        expect(pressed(html)).toBe(false);
        expect(html.className).not.toContain("is-active");
    });

    it("al cambiar de pestaña de grupo, cambia la pestaña activa y la lista se actualiza", () => {
        render(<Tech />);

        const frontendTab = screen.getByRole("button", { name: /^Frontend/ });
        const backendTab = screen.getByRole("button", { name: /^Backend/ });

        expect(pressed(frontendTab)).toBe(true);

        fireEvent.click(backendTab);

        expect(pressed(backendTab)).toBe(true);
        expect(pressed(frontendTab)).toBe(false);

        // La lista pasa a mostrar los ítems del grupo backend.
        // Nota: el nombre accesible es "Java" + etiqueta del nivel (p. ej. "JavaNovato"),
        // por eso se usa prefijo sin \b (no hay separación entre ambos textos).
        expect(screen.getByRole("button", { name: /^Java/ })).toBeTruthy();
        expect(screen.queryByRole("button", { name: /^HTML/ })).toBeNull();
    });

    it("al hacer clic en un ítem tras cambiar de grupo, la selección funciona en el nuevo grupo", () => {
        render(<Tech />);

        fireEvent.click(screen.getByRole("button", { name: /^Tools|^Herramientas/ }));
        const figma = screen.getByRole("button", { name: /^Figma/ });

        fireEvent.click(figma);

        expect(pressed(figma)).toBe(true);
        expect(figma.className).toContain("is-active");
        // (?!Hub) descarta "GitHub", que también empieza por "Git".
        const git = screen.getByRole("button", { name: /^Git(?!Hub)/ });
        expect(pressed(git)).toBe(false);
    });
});
