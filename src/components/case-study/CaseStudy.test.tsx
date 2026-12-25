import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import mermaid from "mermaid";
import type { Project } from "../../types/projects";

vi.mock("mermaid", () => ({
  default: { initialize: vi.fn(), render: vi.fn() },
}));

import CaseStudy from "./CaseStudy";

const mockedRender = vi.mocked(mermaid.render);

const fakeSvg = {
  svg: '<svg data-testid="diagrama-mermaid"><g></g></svg>',
} as unknown as Awaited<ReturnType<typeof mermaid.render>>;

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    name: "Demo",
    slug: "demo",
    level: 1,
    prettyName: "Demo Project",
    description: null,
    lenguajes: ["TypeScript"],
    enlaceDemo: "",
    enlacePage: "",
    imgUserUrl: "",
    nameUserUrl: "",
    ...overrides,
  };
}

/** Fixture completa al estilo tdsgt: avisos + arquitectura con mermaid + APIs + resto. */
const mdCompleta = [
  "# T",
  "",
  "## Avisos",
  "",
  "- Aviso importante.",
  "",
  "## Arquitectura",
  "",
  "Prosa de arquitectura.",
  "",
  "```mermaid",
  "graph TD;",
  "  A-->B;",
  "```",
  "",
  "## Servicios",
  "",
  "| Servicio | Puerto | Rol |",
  "| --- | --- | --- |",
  "| `api-core` | 8081 | Núcleo REST |",
  "| `kafka` | 9092 | Mensajería |",
  "",
  "## Endpoints",
  "",
  "**`api-core` (REST):**",
  "",
  "| Método | Ruta | Descripción |",
  "| --- | --- | --- |",
  "| `GET` | `/api/x` | Algo |",
  "",
  "Docs finales.",
  "",
  "## Reto",
  "",
  "El reto.",
  "",
  "## Resultados",
  "",
  "Los resultados.",
].join("\n");

beforeEach(() => {
  mockedRender.mockReset();
});
afterEach(() => cleanup());

describe("CaseStudy", () => {
  it("quita el H1 inicial y el preámbulo (la descripción ya la pinta la ficha)", () => {
    render(
      <CaseStudy
        markdown={
          "# Caso de estudio\n\nPárrafo introductorio.\n\n## Cuerpo\n\nContenido del cuerpo."
        }
        project={makeProject()}
      />,
    );
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.queryByText("Párrafo introductorio.")).toBeNull();
    expect(screen.getByText("Contenido del cuerpo.")).toBeTruthy();
  });

  it("renderiza tablas GFM y el callout de avisos con su título i18n", () => {
    const md = [
      "# Título",
      "",
      "## Stack",
      "",
      "| Columna | Valor |",
      "| --- | --- |",
      "| a | 1 |",
      "",
      "## Avisos",
      "",
      "- Aviso importante.",
    ].join("\n");
    render(<CaseStudy markdown={md} project={makeProject()} />);
    expect(document.querySelector("table")).toBeTruthy();
    const aside = document.querySelector(".case-study__avisos");
    expect(aside).toBeTruthy();
    expect(aside?.querySelector("h2")?.textContent).toBe("avisos");
    expect(aside?.textContent).toContain("Aviso importante.");
  });

  it("ordena el layout: hero → avisos → tech → apis → resto numerado", async () => {
    mockedRender.mockResolvedValue(fakeSvg);
    render(<CaseStudy markdown={mdCompleta} project={makeProject()} />);

    const root = document.querySelector(".case-study");
    expect(root?.tagName).toBe("DIV");
    const clases = [...(root?.children ?? [])].map((el) => el.className);
    const iHero = clases.findIndex((c) => c.includes("case-study__hero"));
    const iAvisos = clases.findIndex((c) => c.includes("case-study__avisos"));
    const iTech = clases.findIndex((c) => c.includes("project-tech"));
    const iApis = clases.findIndex((c) => c.includes("case-study__apis"));
    expect(iHero).toBeGreaterThanOrEqual(0);
    expect(iAvisos).toBeGreaterThan(iHero);
    expect(iTech).toBeGreaterThan(iAvisos);
    expect(iApis).toBeGreaterThan(iTech);
    // Después de las APIs solo van las secciones del resto.
    expect(clases.slice(iApis + 1).every((c) => c.includes("case-study__section"))).toBe(true);
    // Arquitectura (solo su prosa), Reto y Resultados, numerados.
    const nums = [...document.querySelectorAll(".case-study__num")].map((n) => n.textContent);
    expect(nums).toEqual(["01", "02", "03"]);
    const titulos = [...document.querySelectorAll(".case-study__section h2")].map(
      (h) => h.textContent,
    );
    expect(titulos.some((t) => t?.includes("Arquitectura"))).toBe(true);
    expect(titulos.some((t) => t?.includes("Reto"))).toBe(true);
    expect(titulos.some((t) => t?.includes("Resultados"))).toBe(true);
    // El diagrama vive en el hero.
    await waitFor(() => expect(document.querySelector(".case-study__diagram")).toBeTruthy());
  });

  it("con demo desplegada el hero es la demo y no hay hero de diagrama", () => {
    const md = ["# T", "", "## Reto", "", "El reto."].join("\n");
    render(
      <CaseStudy
        markdown={md}
        project={makeProject({ desplegado: true, enlacePage: "https://example.com" })}
      />,
    );
    expect(document.querySelector("figure.project-frame")).toBeTruthy();
    expect(document.querySelector("figure.case-study__hero")).toBeNull();
    expect(screen.getByRole("button", { name: "cargar vista previa" })).toBeTruthy();
  });

  it("sin demo el hero es el diagrama de arquitectura con su aria-label i18n", async () => {
    mockedRender.mockResolvedValue(fakeSvg);
    const md = ["# T", "", "## Arquitectura", "", "```mermaid", "graph TD;", "```"].join("\n");
    render(<CaseStudy markdown={md} project={makeProject({ desplegado: false })} />);
    const hero = document.querySelector("figure.case-study__hero");
    expect(hero).toBeTruthy();
    expect(hero?.getAttribute("aria-label")).toBe("diagrama de arquitectura");
    await waitFor(() => expect(document.querySelector(".case-study__diagram")).toBeTruthy());
    expect(mockedRender).toHaveBeenCalledTimes(1);
    // La sección quedaba vacía tras extraer el mermaid: no ensucia el resto.
    expect(document.querySelector(".case-study__section")).toBeNull();
  });

  it("sin demo ni mermaid no se pinta hero", () => {
    render(
      <CaseStudy
        markdown={"# T\n\n## Reto\n\nEl reto."}
        project={makeProject({ desplegado: true })}
      />,
    );
    expect(document.querySelector("figure")).toBeNull();
  });

  it("sin tabla de servicios degrada: las secciones siguen en el resto como markdown", () => {
    const md = [
      "# T",
      "",
      "## Servicios",
      "",
      "Servicios en prosa.",
      "",
      "## Endpoints",
      "",
      "| Método | Ruta | Descripción |",
      "| --- | --- | --- |",
      "| `GET` | `/a` | Algo |",
      "",
      "## Reto",
      "",
      "El reto.",
    ].join("\n");
    render(<CaseStudy markdown={md} project={makeProject()} />);
    expect(document.querySelector("section.case-study__apis")).toBeNull();
    const titulos = [...document.querySelectorAll(".case-study__section h2")].map(
      (h) => h.textContent,
    );
    expect(titulos).toEqual(["01Servicios", "02Endpoints", "03Reto"]);
    // La tabla de endpoints sigue visible como tabla normal.
    expect(document.querySelector("table")).toBeTruthy();
  });

  it("renderiza una tarjeta por API con chips de apoyo y la cola documentada", () => {
    const md = [
      "# T",
      "",
      "## Servicios",
      "",
      "| Servicio | Puerto | Rol |",
      "| --- | --- | --- |",
      "| `api-core` | 8081 | Núcleo REST |",
      "| `kafka` | 9092 | Mensajería |",
      "",
      "## Endpoints",
      "",
      "**`api-core` (REST):**",
      "",
      "| Método | Ruta | Descripción |",
      "| --- | --- | --- |",
      "| `GET` | `/api/x` | Algo |",
      "| `POST` | `/api/x` | Crear |",
      "",
      "Docs finales.",
    ].join("\n");
    render(<CaseStudy markdown={md} project={makeProject()} />);
    const apis = document.querySelector("section.case-study__apis");
    expect(apis).toBeTruthy();
    expect(apis?.querySelector("h2")?.textContent).toBe("apis");
    const cards = [...(apis?.querySelectorAll("article.api-card") ?? [])];
    expect(cards.length).toBe(1);
    expect(cards[0].getAttribute("data-api")).toBe("api-core");
    expect(cards[0].querySelector(".api-card__badges li")?.textContent).toBe("8081");
    expect(cards[0].querySelector(".api-card__rol")?.textContent).toContain("Núcleo REST");
    expect(cards[0].querySelector(".api-method--get")).toBeTruthy();
    expect(cards[0].querySelector(".api-method--post")).toBeTruthy();
    // kafka, sin endpoints casados, va como chip de apoyo.
    const apoyo = [...(apis?.querySelectorAll(".api-support li") ?? [])].map(
      (li) => li.textContent,
    );
    expect(apoyo.join("|")).toContain("kafka");
    // El párrafo final de la sección Endpoints queda bajo las tarjetas.
    expect(apis?.textContent).toContain("Docs finales.");
    // Servicios/Endpoints consumidos: el resto queda vacío.
    expect(document.querySelector(".case-study__section")).toBeNull();
  });

  it("si mermaid.render falla, el hero degrada mostrando el código fuente", async () => {
    mockedRender.mockRejectedValue(new Error("boom"));
    const md = [
      "# T",
      "",
      "## Arquitectura",
      "",
      "```mermaid",
      "graph TD;",
      "  A-->B;",
      "```",
    ].join("\n");
    render(<CaseStudy markdown={md} project={makeProject()} />);
    await waitFor(() => {
      const pre = document.querySelector("figure.case-study__hero pre.case-study__code");
      expect(pre).toBeTruthy();
      expect(pre?.textContent).toContain("graph TD;");
      expect(pre?.textContent).toContain("A-->B;");
    });
  });
});
