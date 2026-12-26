import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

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
  it("muestra los proyectos como expositor 3D con controles y panel", () => {
    hook.mockReturnValue({
      status: "success",
      projects: [project("Project-2026")],
      retry: vi.fn(),
    });
    render(<Projects />);
    expect(hook).toHaveBeenCalledWith("proyectos.json");
    expect(screen.getByText("{ proyectos }")).toBeTruthy();
    // jsdom no tiene WebGL: el escenario cae a la lista de respaldo, pero
    // flechas y panel de detalle existen siempre.
    expect(document.querySelectorAll("#proyectos .pcar-arrow").length).toBe(2);
    expect(document.querySelector("#proyectos .pcar-detail-name")?.textContent).toBe(
      "Project-2026",
    );
  });

  it("prev/next mueven la selección y el panel la siguen", async () => {
    hook.mockReturnValue({
      status: "success",
      projects: [project("TD5GT"), project("Project-2026")],
      retry: vi.fn(),
    });
    render(<Projects />);
    const arrows = document.querySelectorAll<HTMLButtonElement>("#proyectos .pcar-arrow");
    const name = () => document.querySelector("#proyectos .pcar-detail-name")?.textContent;
    expect(name()).toBe("TD5GT");
    // El panel cruza-fade el contenido (~170ms de salida), así que se espera.
    fireEvent.click(arrows[1]); // siguiente
    await waitFor(() => expect(name()).toBe("Project-2026"));
    fireEvent.click(arrows[0]); // anterior
    await waitFor(() => expect(name()).toBe("TD5GT"));
  });

  it("el respaldo sin WebGL enlaza cada proyecto a su página", async () => {
    hook.mockReturnValue({
      status: "success",
      projects: [project("Project-2026")],
      retry: vi.fn(),
    });
    render(<Projects />);
    // La escena se carga de forma dinámica; en jsdom no hay WebGL y el
    // respaldo aparece cuando falla la creación del renderer.
    const link = await screen.findByRole("link", { name: "Project-2026" });
    expect(link.getAttribute("href")).toBe("#/proyecto/project-2026");
  });

  it("con lista vacía muestra el título sin carrusel y no rompe", () => {
    hook.mockReturnValue({ status: "success", projects: [], retry: vi.fn() });
    render(<Projects />);
    expect(screen.getByText("{ proyectos }")).toBeTruthy();
    expect(document.querySelector("#proyectos .pcar")).toBeNull();
    expect(document.querySelectorAll('#proyectos a[href^="#/proyecto/"]').length).toBe(0);
  });
});
