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

// Tres categorías: frontend (dos medallas), backend y tools (una cada una).
const GROUPS: TechUsageGroup[] = [
  {
    id: "frontend",
    items: [
      {
        name: "HTML",
        count: 12,
        svgPath: "M12 2",
        hex: "E34F26",
        projects: [{ name: "armeria", slug: "armeria" }],
      },
      {
        name: "React",
        count: 3,
        svgPath: "M6 0",
        hex: "61DAFB",
        projects: [
          { name: "El-Reloj-del-Juicio-Final", slug: "el-reloj-del-juicio-final" },
          { name: "Porfolio", slug: "porfolio" },
        ],
      },
    ],
  },
  {
    id: "backend",
    items: [
      {
        name: "Java",
        count: 4,
        svgPath: "M7 9",
        hex: "F89820",
        projects: [{ name: "game_card", slug: "game-card" }],
      },
    ],
  },
  {
    id: "tools",
    items: [{ name: "Docker", count: 4, svgPath: "M4 12", hex: "2496ED", projects: [] }],
  },
];

const renderSuccess = () => {
  hook.mockReturnValue({ status: "success", groups: GROUPS, retry: vi.fn() });
  return render(<Tech />);
};

describe("Tech — medallero", () => {
  it("mientras carga muestra el aviso de carga", () => {
    hook.mockReturnValue({ status: "loading", groups: [], retry: vi.fn() });
    render(<Tech />);
    expect(screen.getByText("Cargando…")).toBeTruthy();
  });

  it("en error ofrece reintentar", () => {
    const retry = vi.fn();
    hook.mockReturnValue({ status: "error", groups: [], retry });
    render(<Tech />);
    fireEvent.click(screen.getByRole("button", { name: "reintentar" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("pinta una pestaña por categoría y, por defecto, las medallas del primer grupo", () => {
    renderSuccess();

    // Labels reales del idioma por defecto en tests (es).
    for (const label of ["Frontend", "Backend", "Herramientas"])
      expect(screen.getByRole("button", { name: label })).toBeTruthy();

    // El primer grupo está activo por defecto y solo se pintan sus medallas.
    expect(screen.getByRole("button", { name: "Frontend" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: "HTML" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "React" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Java" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Docker" })).toBeNull();
  });

  it("no pinta ningún conteo xN", () => {
    renderSuccess();
    expect(document.querySelector(".tech-count")).toBeNull();
    expect(screen.queryByText(/^x\d+$/)).toBeNull();
  });

  it("cada medalla es un botón con la silueta svg de su tecnología", () => {
    renderSuccess();

    const html = screen.getByRole("button", { name: "HTML" });
    const react = screen.getByRole("button", { name: "React" });

    const paths = (btn: HTMLElement) =>
      [...btn.querySelectorAll("svg path")].map((p) => p.getAttribute("d"));
    // Todas las capas de la medalla (relleno, velo, bordes y clip del destello)
    // comparten la silueta del logo.
    expect(paths(html).length).toBeGreaterThanOrEqual(4);
    expect(paths(html).every((d) => d === "M12 2")).toBe(true);
    expect(paths(react).length).toBeGreaterThanOrEqual(4);
    expect(paths(react).every((d) => d === "M6 0")).toBe(true);
  });

  it("al pulsar una pestaña muestra las medallas de ese grupo y quita el activo anterior", () => {
    renderSuccess();

    fireEvent.click(screen.getByRole("button", { name: "Herramientas" }));

    expect(screen.getByRole("button", { name: "Herramientas" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: "Frontend" }).getAttribute("aria-pressed")).toBe(
      "false",
    );
    expect(screen.getByRole("button", { name: "Docker" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "HTML" })).toBeNull();
  });

  it("las categorías vacías no se pintan ni como pestaña", () => {
    hook.mockReturnValue({
      status: "success",
      groups: [
        {
          id: "frontend",
          items: [{ name: "HTML", count: 12, svgPath: "M12 2", hex: "E34F26", projects: [] }],
        },
      ],
      retry: vi.fn(),
    });
    render(<Tech />);
    expect(screen.getByRole("button", { name: "Frontend" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Backend" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Herramientas" })).toBeNull();
  });
});

describe("Tech — diálogo de la medalla", () => {
  const openReactDialog = () => {
    renderSuccess();
    fireEvent.click(screen.getByRole("button", { name: "React" }));
    return screen.getByRole("dialog");
  };

  it("al pulsar una medalla abre el diálogo con nombre, categoría y usos", () => {
    const dialog = openReactDialog();

    expect(dialog.hasAttribute("open")).toBe(true);
    // El nombre va en la cabecera del diálogo (la medalla queda detrás, en el DOM).
    expect(dialog.querySelector("h3")?.textContent).toBe("React");
    // Categoría de React → Frontend.
    expect(dialog.textContent).toContain("Frontend");
    // Lista «usado en» con enlaces enlazables a cada proyecto.
    expect(dialog.textContent).toContain("usado en");
    const links = [...dialog.querySelectorAll("a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "#/proyecto/el-reloj-del-juicio-final",
      "#/proyecto/porfolio",
    ]);
    // Nombres legibles (formatName), no el slug crudo.
    expect(links.map((a) => a.textContent)).toEqual(["El Reloj del Juicio Final", "Porfolio"]);
  });

  it("el diálogo pinta la medalla grande con la silueta de la tecnología", () => {
    const dialog = openReactDialog();
    const paths = [...dialog.querySelectorAll("svg path")].map((p) => p.getAttribute("d"));
    expect(paths.length).toBeGreaterThan(0);
    expect(paths.every((d) => d === "M6 0")).toBe(true);
  });

  it("el botón ✕ cierra el diálogo y el foco vuelve a la medalla", () => {
    renderSuccess();
    const medal = screen.getByRole("button", { name: "React" });
    fireEvent.click(medal);
    expect(screen.getByRole("dialog")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "cerrar" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(medal);
  });

  it("Escape cierra el diálogo", () => {
    renderSuccess();
    fireEvent.click(screen.getByRole("button", { name: "React" }));
    const dialog = screen.getByRole("dialog");

    fireEvent.keyDown(dialog, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("un clic fuera del contenido (el propio <dialog>) cierra el diálogo", () => {
    renderSuccess();
    fireEvent.click(screen.getByRole("button", { name: "React" }));
    const dialog = screen.getByRole("dialog");

    fireEvent.click(dialog);

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("un clic dentro del contenido no cierra el diálogo", () => {
    renderSuccess();
    fireEvent.click(screen.getByRole("button", { name: "React" }));
    const dialog = screen.getByRole("dialog");
    const heading = dialog.querySelector("h3");

    fireEvent.click(heading!);

    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
