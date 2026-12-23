import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Tech from "./Tech";

afterEach(() => cleanup());

const pressed = (el: HTMLElement) => el.getAttribute("aria-pressed") === "true";

describe("Tech — selección de tecnologías", () => {
    it("al cargar, ningún ítem viene seleccionado y se muestra el aviso", () => {
        render(<Tech />);

        const html = screen.getByRole("button", { name: /^HTML/ });
        const css = screen.getByRole("button", { name: /^CSS/ });

        // Ningún ítem de la lista viene marcado por defecto.
        expect(pressed(html)).toBe(false);
        expect(pressed(css)).toBe(false);
        expect(html.className).not.toContain("is-active");
        expect(css.className).not.toContain("is-active");

        // En vez de los detalles de un ítem, se muestra el aviso.
        expect(screen.getByText("Elige una tecnología para ver sus detalles.")).toBeTruthy();
        expect(screen.queryByText("El esqueleto de toda página. Semántico y accesible.")).toBeNull();
    });

    it("al hacer clic en un ítem se selecciona y, al clicar otro, la selección se mueve", () => {
        render(<Tech />);

        const html = screen.getByRole("button", { name: /^HTML/ });
        const css = screen.getByRole("button", { name: /^CSS/ });

        fireEvent.click(css);

        // El ítem clicado pasa a estar seleccionado y muestra sus detalles.
        expect(pressed(css)).toBe(true);
        expect(css.className).toContain("is-active");
        expect(screen.getByText("Layouts, animaciones y mucho pixel-art con box-shadow.")).toBeTruthy();
        expect(screen.queryByText("Elige una tecnología para ver sus detalles.")).toBeNull();

        // Al clicar otro ítem, la selección se mueve al clicado.
        fireEvent.click(html);

        expect(pressed(html)).toBe(true);
        expect(html.className).toContain("is-active");
        expect(pressed(css)).toBe(false);
        expect(css.className).not.toContain("is-active");
    });

    it("al cambiar de pestaña de grupo, cambia la pestaña activa, la lista se actualiza y no queda selección", () => {
        render(<Tech />);

        const frontendTab = screen.getByRole("button", { name: /^Frontend/ });
        const backendTab = screen.getByRole("button", { name: /^Backend/ });

        expect(pressed(frontendTab)).toBe(true);

        fireEvent.click(backendTab);

        expect(pressed(backendTab)).toBe(true);
        expect(pressed(frontendTab)).toBe(false);

        // La lista pasa a mostrar los ítems del grupo backend y ninguno viene seleccionado.
        // Nota: el nombre accesible es "Java" + etiqueta del nivel (p. ej. "JavaNovato"),
        // por eso se usa prefijo sin \b (no hay separación entre ambos textos).
        const java = screen.getByRole("button", { name: /^Java/ });
        expect(java).toBeTruthy();
        expect(pressed(java)).toBe(false);
        expect(java.className).not.toContain("is-active");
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
