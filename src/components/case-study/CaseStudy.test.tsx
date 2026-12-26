import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import CaseStudy from "./CaseStudy";
import type { Project } from "../../types/projects";
import { LanguageProvider } from "../../i18n/LanguageContext";
import en from "../../i18n/en";

vi.mock("isoplan", () => ({
  IsoPlan: (props: { graph: unknown }) => {
    // Stub: expone el grafo recibido como texto para poder assertarlo.
    return <div data-testid="isoplan">{JSON.stringify(props.graph)}</div>;
  },
  DEFAULT_LABELS: { user: "who uses it", external: "external services", repo: "code and delivery" },
}));

const project: Project = {
  slug: "demo",
  level: 1,
  prettyName: "Demo",
  name: "demo",
  description: "Resumen corto.",
  lenguajes: ["TypeScript"],
  enlaceDemo: "https://github.com/TapuLira-afk/demo",
  enlacePage: "https://demo.example.com",
  desplegado: true,
  imgUserUrl: "https://example.com/demo.png",
  nameUserUrl: "https://github.com/TapuLira-afk",
  tecnologias: [{ nombre: "Angular", svgPath: "M0 0h24v24H0z", hex: "#dd0031" }],
  caseStudy: `# Demo
Intro.

## Avisos
> Aviso de prueba.

## Reto y rol
El reto.

## Stack
- Uno

## Arquitectura
La prosa.

\`\`\`isoplan
{ "nodes": [ { "id": "a", "label": "A" } ] }
\`\`\`

Más prosa.

## Endpoints

**\`tickets-service\` (REST):**

| Método | Ruta | Descripción |
| --- | --- | --- |
| \`GET\` | \`/api/tickets\` | Lista tickets |

Documentación Swagger.

## Despliegue
Docker Compose.

## Resultados
- Éxito uno

## Limitaciones y siguientes pasos
Limitación final.
`,
};

function renderCaseStudy(override: Partial<Project> = {}) {
  const merged = { ...project, ...override };
  return render(
    <LanguageProvider>
      <CaseStudy markdown={merged.caseStudy ?? ""} project={merged} />
    </LanguageProvider>,
  );
}

afterEach(cleanup);

describe("CaseStudy (fichas de estudio)", () => {
  it("renderiza la ficha completa en el orden del demo, numerada 01–08", () => {
    const { container } = renderCaseStudy();
    const secs = [...container.querySelectorAll(".case-study__num")].map((el) =>
      (el.parentElement?.textContent ?? "").replace(/\s+/g, ""),
    );
    expect(secs).toEqual([
      "01Tecnologías",
      "02APIsyendpoints",
      "03Retoyrol",
      "04Stack",
      "05Arquitectura",
      "06Despliegue",
      "07Resultados",
      "08Limitacionesysiguientespasos",
    ]);
  });

  it("coloca los avisos como aside destacado antes de la primera sección", () => {
    const { container } = renderCaseStudy();
    const aside = container.querySelector(".case-study__avisos");
    expect(aside).not.toBeNull();
    expect(aside?.textContent).toContain("Aviso de prueba");
    const firstHeading = container.querySelector("h2");
    expect(firstHeading).not.toBeNull();
    expect(
      (aside?.compareDocumentPosition(firstHeading as Node) ?? 0) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("numera la sección de tecnologías como 01 con sus logos", () => {
    const { container } = renderCaseStudy();
    const tech = container.querySelector(".project-tech");
    expect(tech).not.toBeNull();
    expect(tech?.querySelector(".case-study__num")?.textContent).toBe("01");
    expect(tech?.querySelectorAll(".tech-logo").length).toBeGreaterThan(0);
  });

  it("renderiza APIs, Stack y Despliegue como pliegues (details.fold)", () => {
    const { container } = renderCaseStudy();
    const folds = [...container.querySelectorAll("details.fold")];
    expect(folds.length).toBe(3);
    expect(folds[0].querySelector("summary")?.textContent).toContain("02");
    expect(folds[0].querySelectorAll(".tw").length).toBe(1);
    expect(folds[1].querySelector("summary")?.textContent).toContain("04");
    expect(folds[2].querySelector("summary")?.textContent).toContain("06");
    fireEvent.click(folds[0].querySelector("summary") as Element);
    expect((folds[0] as HTMLDetailsElement).open).toBe(true);
  });

  it("pinta el isograma dentro de la sección de arquitectura con su grafo", async () => {
    renderCaseStudy();
    const iso = await screen.findByTestId("isoplan");
    expect(iso.textContent).toContain('"nodes"');
    expect(screen.getByText("La prosa.")).not.toBeNull();
    expect(screen.getByText("Más prosa.")).not.toBeNull();
  });

  it("degrada la arquitectura a prosa cuando no hay bloque isoplan", () => {
    const { container } = renderCaseStudy({
      caseStudy: project.caseStudy?.replace(/```isoplan[\s\S]*?```\n/, ""),
    });
    expect(container.querySelector('[data-testid="isoplan"]')).toBeNull();
    expect(screen.getByText("La prosa.")).not.toBeNull();
  });

  it("elimina el diagrama del resto numerado aunque no haya arquitectura", () => {
    const { container } = renderCaseStudy({
      caseStudy: `# Demo

## Arquitectura
\`\`\`isoplan
{ "nodes": [] }
\`\`\`

## Endpoints

| Método | Ruta | Descripción |
| --- | --- | --- |
| \`GET\` | \`/api/x\` | X |
`,
    });
    expect(container.textContent).not.toContain("nodes");
  });

  it("no renderiza mermaid: el código se retira del flujo", () => {
    const { container } = renderCaseStudy({
      caseStudy: project.caseStudy?.replace(
        "## Arquitectura\nLa prosa.",
        "## Arquitectura\n```mermaid\nflowchart TD\nA-->B\n```\nLa prosa.",
      ),
    });
    expect(container.querySelector(".case-study__mermaid")).toBeNull();
    expect(container.textContent).not.toContain("flowchart TD");
    expect(screen.getByText("La prosa.")).not.toBeNull();
  });

  it("renderiza los resultados como tarjetas wins y las limitaciones como markdown", () => {
    const { container } = renderCaseStudy();
    const wins = container.querySelector("section.wins");
    expect(wins).not.toBeNull();
    expect(within(wins as HTMLElement).getByText("Éxito uno")).not.toBeNull();
    expect(screen.getByText("Limitación final.")).not.toBeNull();
  });

  it("no muestra el pliegue de APIs cuando la ficha no trae tabla de endpoints", () => {
    const { container } = renderCaseStudy({
      caseStudy: `# Demo

## Reto y rol
El reto.

## Stack
- Uno
`,
    });
    const nums = [...container.querySelectorAll(".case-study__num")].map((el) => el.textContent);
    expect(nums).not.toContain("02");
    expect(nums).toContain("03");
  });

  it("muestra la demo como hero con botón de carga y los enlaces del proyecto", () => {
    const { container } = renderCaseStudy();
    const frame = container.querySelector(".project-frame");
    expect(frame).not.toBeNull();
    expect(frame?.querySelector(".project-demo-load")?.textContent).toBe(en.detail.loadDemo);
    const links = container.querySelector(".demo-links");
    expect(links).not.toBeNull();
    expect(links?.querySelectorAll("a").length).toBe(2);
    expect(links?.textContent).toContain(en.detail.code);
  });
});
