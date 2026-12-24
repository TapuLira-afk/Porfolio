import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Tech from "./Tech";
import { useTechUsage, type TechUsageGroup } from "../../hooks/useTechUsage";

vi.mock("../../hooks/useTechUsage", () => ({ useTechUsage: vi.fn() }));

const hook = vi.mocked(useTechUsage);

afterEach(() => {
  cleanup();
  hook.mockReset();
});

// Tres categorías con una tecnología cada una, salvo frontend (dos).
const THREE_GROUPS: TechUsageGroup[] = [
  {
    id: "frontend",
    items: [
      { name: "HTML", count: 12, svgPath: "M12 2", hex: "E34F26" },
      { name: "CSS", count: 11, svgPath: "M3 4", hex: "1572B6" },
    ],
  },
  { id: "backend", items: [{ name: "Java", count: 4, svgPath: "M7 9", hex: "F89820" }] },
  { id: "tools", items: [{ name: "Docker", count: 4, svgPath: "M4 12", hex: "2496ED" }] },
];

describe("Tech — híbrido: pestañas del pocket + filas xN", () => {
  it("mientras carga muestra el aviso de carga", () => {
    hook.mockReturnValue({ status: "loading", groups: [], retry: vi.fn() });
    render(<Tech />);
    expect(screen.getByText("Cargando…")).toBeTruthy();
  });

  it("pinta una pestaña por categoría y, por defecto, las filas del primer grupo", () => {
    hook.mockReturnValue({ status: "success", groups: THREE_GROUPS, retry: vi.fn() });
    render(<Tech />);

    // Labels reales del idioma por defecto en tests (es); el CSS los pinta en mayúsculas.
    for (const label of ["Frontend", "Backend", "Herramientas"])
      expect(screen.getByRole("button", { name: label })).toBeTruthy();

    // El primer grupo está activo por defecto y solo se pintan sus filas.
    expect(screen.getByRole("button", { name: "Frontend" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByText("HTML")).toBeTruthy();
    expect(screen.getByText("x12")).toBeTruthy();
    expect(screen.getByText("CSS")).toBeTruthy();
    expect(screen.getByText("x11")).toBeTruthy();
    expect(screen.queryByText("Java")).toBeNull();
    expect(screen.queryByText("Docker")).toBeNull();
  });

  it("cada fila pinta el icono svg de su tecnología con el path correcto", () => {
    hook.mockReturnValue({ status: "success", groups: THREE_GROUPS, retry: vi.fn() });
    const { container } = render(<Tech />);

    // Solo el grupo activo (frontend) está montado: dos filas, dos iconos.
    const icons = container.querySelectorAll(".tech-row svg.tech-logo");
    expect(icons).toHaveLength(2);
    const paths = [...icons].map((svg) => svg.querySelector("path")?.getAttribute("d"));
    expect(paths).toEqual(["M12 2", "M3 4"]);
  });

  it("al pulsar una pestaña muestra las filas de ese grupo y quita el activo anterior", () => {
    hook.mockReturnValue({ status: "success", groups: THREE_GROUPS, retry: vi.fn() });
    render(<Tech />);

    fireEvent.click(screen.getByRole("button", { name: "Herramientas" }));

    expect(screen.getByRole("button", { name: "Herramientas" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: "Frontend" }).getAttribute("aria-pressed")).toBe(
      "false",
    );
    expect(screen.getByText("Docker")).toBeTruthy();
    expect(screen.getByText("x4")).toBeTruthy();
    expect(screen.queryByText("HTML")).toBeNull();
  });

  it("las categorías vacías no se pintan ni como pestaña", () => {
    hook.mockReturnValue({
      status: "success",
      groups: [
        { id: "frontend", items: [{ name: "HTML", count: 12, svgPath: "M12 2", hex: "E34F26" }] },
      ],
      retry: vi.fn(),
    });
    render(<Tech />);
    expect(screen.getByRole("button", { name: "Frontend" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Backend" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Herramientas" })).toBeNull();
  });

  it("en error ofrece reintentar", () => {
    const retry = vi.fn();
    hook.mockReturnValue({ status: "error", groups: [], retry });
    render(<Tech />);
    fireEvent.click(screen.getByRole("button", { name: "reintentar" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
