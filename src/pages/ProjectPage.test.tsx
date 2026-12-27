import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("../hooks/useProjects", () => ({ useProjects: vi.fn() }));

// Stub de la ficha: pinta el markdown recibido sin arrastrar react-markdown a
// estos tests. Intercepta también el import() diferido del lazy() de ProjectPage.
vi.mock("../components/case-study/CaseStudy", () => ({
  default: ({ project }: { project: Project }) => (
    <div data-testid="case-study-stub">{project.caseStudy ?? ""}</div>
  ),
}));

import { useProjects } from "../hooks/useProjects";
import ProjectPage from "./ProjectPage";
import es from "../i18n/es";
import type { Project } from "../types/projects";

const hook = vi.mocked(useProjects);

const project: Project = {
  name: "Armeria",
  description: "A",
  lenguajes: ["HTML"],
  enlaceDemo: "d",
  enlacePage: "",
  imgUserUrl: "i",
  nameUserUrl: "u",
  slug: "armeria",
  level: 2,
  prettyName: "Armeria",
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
      projects: [
        { ...project, tecnologias: [{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }] },
      ],
      retry: vi.fn(),
    });
    render(<ProjectPage slug="armeria" />);
    expect(screen.getByText("React")).toBeTruthy();
    // El lenguaje ya NO se pinta aparte: la lista viene unificada desde la API.
    expect(screen.queryByText("HTML")).toBeNull();
    // Cableado ApiTechIcon → techColor → fill: hex claro de React se pinta tal cual.
    const reactItem = [...document.querySelectorAll(".project-tech li")].find((li) =>
      li.textContent?.includes("React"),
    );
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
  it("con desplegado=false no hay demo embebida ni enlace «ver demo»", () => {
    hook.mockReturnValue({
      status: "success",
      projects: [{ ...project, enlacePage: "p", desplegado: false }],
      retry: vi.fn(),
    });
    render(<ProjectPage slug="armeria" />);
    // La demo ya no se embebe nunca: sin marco ni iframe...
    expect(document.querySelector(".project-frame")).toBeNull();
    expect(document.querySelector("iframe")).toBeNull();
    // ...y sin despliegue tampoco aparece el enlace «ver demo».
    expect(screen.queryByText("ver demo")).toBeNull();
    // ...pero la ficha sigue abierta: título, descripción y botón de código.
    expect(screen.getByText("Armeria")).toBeTruthy();
    expect(screen.getByText("A")).toBeTruthy();
    expect(screen.getByText("ver código")).toBeTruthy();
  });

  it("con desplegado=true la demo se accede por el enlace «ver demo», sin iframe", () => {
    hook.mockReturnValue({
      status: "success",
      projects: [{ ...project, enlacePage: "p", desplegado: true }],
      retry: vi.fn(),
    });
    render(<ProjectPage slug="armeria" />);
    // La demo ya no se embebe: nunca hay iframe ni marco de demo.
    expect(document.querySelector("iframe")).toBeNull();
    expect(document.querySelector(".project-frame")).toBeNull();
    // El acceso sigue siendo el enlace externo «ver demo».
    const demo = screen.getByText("ver demo").closest("a");
    expect(demo).not.toBeNull();
    expect(demo?.getAttribute("href")).toBe("p");
    expect(demo?.getAttribute("target")).toBe("_blank");
  });

  it("sin el campo desplegado (datos antiguos) el enlace «ver demo» sigue apareciendo", () => {
    hook.mockReturnValue({
      status: "success",
      projects: [{ ...project, enlacePage: "p" }],
      retry: vi.fn(),
    });
    render(<ProjectPage slug="armeria" />);
    expect(document.querySelector("iframe")).toBeNull();
    expect(screen.getByText("ver demo").closest("a")?.getAttribute("href")).toBe("p");
  });
});

describe("ProjectPage (ficha de caso de estudio)", () => {
  it("con caseStudy el título, la descripción, la demo y las tech viven dentro de la ficha: fuera no se pintan", async () => {
    hook.mockReturnValue({
      status: "success",
      projects: [
        { ...project, enlacePage: "p", desplegado: true, caseStudy: "## Ficha de prueba" },
      ],
      retry: vi.fn(),
    });
    render(<ProjectPage slug="armeria" />);
    // lazy + Suspense: el stub aparece al resolverse la importación diferida.
    const stub = await screen.findByTestId("case-study-stub");
    expect(stub.textContent).toBe("## Ficha de prueba");
    // La delegación es total: h1, descripción, demo y tech ya NO se pintan
    // fuera — CaseStudy los lleva dentro de su propia caja.
    expect(document.querySelector(".project-title")).toBeNull();
    expect(document.querySelector(".project-desc")).toBeNull();
    expect(document.querySelector(".project-frame")).toBeNull();
    expect(document.querySelector(".project-tech")).toBeNull();
    // Fuera sólo queda el enlace de volver.
    expect(screen.getByText(es.detail.back)).toBeTruthy();
  });

  it("sin caseStudy las tecnologías y los enlaces se pintan fuera como siempre", () => {
    hook.mockReturnValue({
      status: "success",
      projects: [project],
      retry: vi.fn(),
    });
    render(<ProjectPage slug="armeria" />);
    expect(screen.queryByTestId("case-study-stub")).toBeNull();
    expect(document.querySelector(".case-study")).toBeNull();
    // Sin ficha, ProjectPage conserva tech y enlaces en su sitio; la demo
    // ya no se embebe (sin marco ni iframe).
    expect(document.querySelector(".project-frame")).toBeNull();
    expect(document.querySelector("iframe")).toBeNull();
    expect(document.querySelector(".project-tech")).toBeTruthy();
  });
});
