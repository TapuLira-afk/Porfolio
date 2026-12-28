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

// Cuatro categorías: frontend (dos medallas) y una medalla en backend,
// devops y other. Los ids determinan la etiqueta de la opción vía i18n.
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
    id: "devops",
    items: [{ name: "Docker", count: 4, svgPath: "M4 12", hex: "2496ED", projects: [] }],
  },
  {
    id: "other",
    items: [{ name: "Python", count: 2, svgPath: "M9 9", hex: "3776AB", projects: [] }],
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

  it("el switch arranca en «Todas» con el conteo total y muestra todas las tecnologías", () => {
    renderSuccess();

    // Labels reales del idioma por defecto en tests (es). Nombres y conteos
    // salen de los datos reales del hook.
    const group = screen.getByRole("group", { name: "Categoría" });
    expect(group.querySelector("strong")?.textContent).toBe("Todas");
    expect(group.querySelector(".switch-screen span")?.textContent).toBe("5 tecnologías");

    // Un dot por categoría (Todas + 4 grupos), con el actual en dorado.
    const dots = [...group.querySelectorAll(".dots i")];
    expect(dots).toHaveLength(5);
    expect(dots.filter((d) => d.className === "on")).toHaveLength(1);
    expect(dots[0].className).toBe("on");

    // «Todas» por defecto: se pintan las medallas de TODAS las categorías.
    for (const name of ["HTML", "React", "Java", "Docker", "Python"])
      expect(screen.getByRole("button", { name })).toBeTruthy();
  });

  it("la última fila se completa con moldes circulares decorativos (aria-hidden, sin foco)", () => {
    renderSuccess();

    // 5 medallas y 6 columnas (el valor por defecto; en jsdom no hay
    // ResizeObserver): la última fila necesita 1 hueco para quedar completa.
    const empties = [...document.querySelectorAll(".medal-slot--empty")];
    expect(empties).toHaveLength(1);
    for (const slot of empties) {
      expect(slot.getAttribute("aria-hidden")).toBe("true");
      expect(slot.querySelector("button, a, [tabindex]")).toBeNull();
      expect(slot.querySelector(".mold-circle")).toBeTruthy();
    }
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

  it("las flechas del switch navegan las categorías y actualizan pantalla y tecnologías", () => {
    renderSuccess();
    const group = screen.getByRole("group", { name: "Categoría" });
    const prev = screen.getByRole("button", { name: "Categoría anterior" });
    const next = screen.getByRole("button", { name: "Categoría siguiente" });

    // Avanzar a DevOps (Todas → Frontend → Backend → DevOps).
    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(next);
    expect(group.querySelector("strong")?.textContent).toBe("DevOps");
    expect(group.querySelector(".switch-screen span")?.textContent).toBe("1 tecnología");
    expect(screen.getByRole("button", { name: "Docker" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "HTML" })).toBeNull();

    // Retroceder una categoría vuelve a Backend.
    fireEvent.click(prev);
    expect(group.querySelector("strong")?.textContent).toBe("Backend");

    // Al final de la lista se da la vuelta: «Otros» (última) → «Todas».
    fireEvent.click(next);
    fireEvent.click(next);
    expect(group.querySelector("strong")?.textContent).toBe("Otros");
    fireEvent.click(next);
    expect(group.querySelector("strong")?.textContent).toBe("Todas");

    // Y hacia atrás desde «Todas» se va a la última («Otros»).
    fireEvent.click(prev);
    expect(group.querySelector("strong")?.textContent).toBe("Otros");
  });

  it("cada medalla descansa sobre su molde generado del mismo svgPath", () => {
    renderSuccess();

    // El molde (svg.medal-mold) y la medalla comparten la silueta del icono:
    // ningún clip escrito a mano por tecnología.
    const medals = [...document.querySelectorAll(".medal")];
    expect(medals).toHaveLength(5);
    for (const medal of medals) {
      const moldPath = medal.querySelector("svg.medal-mold path");
      expect(moldPath).toBeTruthy();
      expect(moldPath?.getAttribute("d")).toBeTruthy();
      // El filtro es el compartido #mold, definido una sola vez en la página.
      expect(moldPath?.getAttribute("filter")).toBe("url(#mold)");
    }
    expect(document.querySelectorAll("filter#mold")).toHaveLength(1);
  });

  it("las categorías vacías no aparecen en el switch", () => {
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
    const group = screen.getByRole("group", { name: "Categoría" });

    // Solo «Todas» y «Frontend»: dos dots, y navegar sigue dentro de ellos.
    expect(group.querySelectorAll(".dots i")).toHaveLength(2);
    expect(group.querySelector("strong")?.textContent).toBe("Todas");
    fireEvent.click(screen.getByRole("button", { name: "Categoría siguiente" }));
    expect(group.querySelector("strong")?.textContent).toBe("Frontend");
    expect(group.querySelector(".switch-screen span")?.textContent).toBe("1 tecnología");
    fireEvent.click(screen.getByRole("button", { name: "Categoría siguiente" }));
    expect(group.querySelector("strong")?.textContent).toBe("Todas");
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
