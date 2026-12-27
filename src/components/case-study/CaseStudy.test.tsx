import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
  tecnologias: [
    { nombre: "Angular", svgPath: "M0 0h24v24H0z", hex: "#dd0031" },
    { nombre: "React", svgPath: "M0 0h24v24H0z", hex: "#61dafb" },
    { nombre: "Vite", svgPath: "M0 0h24v24H0z", hex: "#646cff" },
  ],
  caseStudy: `# Demo
Intro.

## Avisos
> Aviso de prueba.

## Reto y rol
El reto.

## Stack
- PilaZeta
- **Frontend:** React 19, Vite; el estilo vive en SASS.
- **Testing:** JUnit 5 y Playwright, sin chips del proyecto.

Explicación del stack.

## Arquitectura
La prosa antes.

- **Frontend:** Uno.
- **Backend:** Dos.

\`\`\`isoplan
{ "nodes": [ { "id": "a", "label": "A" } ] }
\`\`\`

Más prosa después.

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

/** PORTFOLIO.md con los encabezados canónicos (nombres nuevos + orden nuevo). */
const caseStudyCanonico = `# Demo
Intro.

## Avisos
> Aviso de prueba.

## Cómo funciona
La prosa antes.

- Paso uno.
- Paso dos.

\`\`\`isoplan
{ "nodes": [ { "id": "a", "label": "A" } ] }
\`\`\`

Más prosa después.

## Retos técnicos
El reto.

## Servicios y endpoints

**\`tickets-service\` (REST):**

| Método | Ruta | Descripción |
| --- | --- | --- |
| \`GET\` | \`/api/tickets\` | Lista tickets |

## Stack
- **Frontend:** Angular, Vite.
- **Backend:** React.
- **Base de datos:** PostgreSQL.
- **Infraestructura:** Docker.
- **Testing:** JUnit 5.
- **Otros:** TypeScript.

## Resultados
- Éxito uno

## Limitaciones
Limitación final.

## Despliegue
Docker Compose.
`;

function renderCaseStudy(override: Partial<Project> = {}) {
  const merged = { ...project, ...override };
  return render(
    <LanguageProvider>
      <CaseStudy project={merged} />
    </LanguageProvider>,
  );
}

afterEach(cleanup);

describe("CaseStudy (layout del demo)", () => {
  it("abre la caja con h1 y el lead dentro del artículo", () => {
    const { container } = renderCaseStudy();
    const article = container.querySelector("article.case-study");
    expect(article).not.toBeNull();
    expect(article?.querySelector("h1")?.textContent).toBe("Demo");
    // El lead es el párrafo introductorio de la ficha («Intro.»), no el
    // campo description del proyecto («Resumen corto.»).
    expect(article?.querySelector(".case-study__lead")?.textContent).toBe("Intro.");
  });

  it("el lead cae al description del proyecto si la ficha no trae intro", () => {
    const { container } = renderCaseStudy({
      caseStudy: `# Demo\n\n## Reto y rol\nEl reto.\n`,
    });
    expect(container.querySelector(".case-study__lead")?.textContent).toBe(project.description);
  });

  it("ordena las secciones como el demo: cómo funciona, retos, endpoints, stack y el resto", () => {
    const { container } = renderCaseStudy();
    const headings = [...container.querySelectorAll("h2")].map((h) =>
      (h.textContent ?? "").replace(/\s+/g, " ").trim(),
    );
    expect(headings).toEqual([
      en.detail.secHow,
      en.detail.secChallenges,
      en.detail.secEndpoints,
      en.detail.stack,
      "Resultados",
      "Limitaciones y siguientes pasos",
    ]);
  });

  it("pinta los avisos como nota antes de los enlaces y el resto de la ficha", () => {
    const { container } = renderCaseStudy();
    const note = container.querySelector(".case-study__note");
    expect(note).not.toBeNull();
    expect(note?.textContent).toContain("Aviso de prueba");
    const links = container.querySelector(".demo-links");
    expect(links).not.toBeNull();
    expect(
      (note?.compareDocumentPosition(links as Node) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("no embebe la demo: dentro de la caja solo hay los enlaces del proyecto", () => {
    const { container } = renderCaseStudy();
    // La demo ya no se embebe en un iframe: sin marco ni pantalla propia.
    expect(container.querySelector(".project-frame")).toBeNull();
    expect(container.querySelector("iframe")).toBeNull();
    const links = container.querySelector(".demo-links");
    expect(links?.querySelectorAll("a").length).toBe(2);
    expect(links?.textContent).toContain(en.detail.code);
  });

  it("renderiza «cómo funciona» con isograma en .scheme y viñetas como ol.flow", async () => {
    const { container } = renderCaseStudy();
    expect(screen.getByText("La prosa antes.")).not.toBeNull();
    const scheme = container.querySelector(".case-study .scheme");
    expect(scheme).not.toBeNull();
    const iso = await screen.findByTestId("isoplan");
    expect(scheme?.contains(iso)).toBe(true);
    expect(iso.textContent).toContain('"nodes"');
    const flow = container.querySelector(".case-study ol.flow");
    expect(flow).not.toBeNull();
    expect(flow?.querySelectorAll("li").length).toBe(2);
    expect(flow?.textContent).toContain("Frontend:");
    expect(screen.getByText("Más prosa después.")).not.toBeNull();
  });

  it("degrada «cómo funciona» a prosa cuando no hay bloque isoplan", () => {
    const { container } = renderCaseStudy({
      caseStudy: project.caseStudy?.replace(/```isoplan[\s\S]*?```\n/, ""),
    });
    expect(container.querySelector('[data-testid="isoplan"]')).toBeNull();
    expect(container.querySelector(".case-study .scheme")).toBeNull();
    expect(screen.getByText("La prosa antes.")).not.toBeNull();
  });

  it("retira el mermaid del flujo en cualquier sección", () => {
    const { container } = renderCaseStudy({
      caseStudy: project.caseStudy?.replace(
        "## Arquitectura\nLa prosa antes.",
        "## Arquitectura\n```mermaid\nflowchart TD\nA-->B\n```\nLa prosa antes.",
      ),
    });
    expect(container.textContent).not.toContain("flowchart TD");
    expect(screen.getByText("La prosa antes.")).not.toBeNull();
  });

  it("«retos técnicos» sale como prosa, sin tarjetas", () => {
    const { container } = renderCaseStudy();
    expect(screen.getByText(en.detail.secChallenges)).not.toBeNull();
    expect(screen.getByText("El reto.")).not.toBeNull();
    expect(container.querySelector(".case-study__section .grid")).toBeNull();
  });

  it("«servicios y endpoints» agrupa en <details> con filas ep por método", () => {
    const { container } = renderCaseStudy();
    expect(screen.getByText(en.detail.secEndpoints)).not.toBeNull();
    const details = container.querySelector(".case-study details");
    expect(details).not.toBeNull();
    // El summary lleva sólo el nombre del grupo (estilo demo).
    expect(details?.querySelector("summary")?.textContent).toBe("tickets-service");
    const row = details?.querySelector(".ep li");
    expect(row?.querySelector("b")?.textContent).toBe("GET");
    expect(row?.querySelector("code")?.textContent).toBe("/api/tickets");
    expect(row?.querySelector("span")?.textContent).toBe("Lista tickets");
    // La nota final tras la tabla se conserva.
    expect(container.querySelector(".case-study__tail")?.textContent).toContain(
      "Documentación Swagger.",
    );
    fireEvent.click(details?.querySelector("summary") as Element);
    expect((details as HTMLDetailsElement).open).toBe(true);
  });

  it("no pinta la sección de endpoints cuando la ficha no trae tabla", () => {
    const { container } = renderCaseStudy({
      caseStudy: `# Demo

## Reto y rol
El reto.

## Stack
- PilaZeta
`,
    });
    expect(screen.queryByText(en.detail.secEndpoints)).toBeNull();
    expect(container.querySelectorAll("details").length).toBe(0);
  });

  it("cada categoría de la tabla del stack muestra SOLO sus chips: sin texto de la viñeta", () => {
    const { container } = renderCaseStudy();
    const table = container.querySelector(".case-study__stack-table");
    expect(table).not.toBeNull();
    // La viñeta «React 19, Vite; el estilo vive en SASS.» deja únicamente
    // sus chips (React, Vite); ni la versión ni la prosa se pintan.
    const rows = [...(table as HTMLTableElement).rows];
    const rowFront = rows.find(
      (tr) => tr.querySelector('th[scope="row"]')?.textContent === "Frontend",
    );
    expect(rowFront).toBeDefined();
    const td = rowFront!.querySelector("td") as Element;
    const chips = [...td.querySelectorAll(".case-study__stack-chips li")].map(
      (li) => li.textContent,
    );
    expect(chips).toEqual(["React", "Vite"]);
    expect(td.querySelectorAll(".tech-logo").length).toBe(2);
    expect(td.textContent).not.toContain("SASS");
    expect(td.textContent).not.toContain("React 19");
    // Una categoría cuya viñeta no menciona ningún chip («Testing») no se
    // pinta: el Stack solo muestra tecnologías.
    expect(container.textContent).not.toContain("Testing");
    // La sección «{ tecnologías }» desaparece: no hay bloque de chips suelto.
    expect(container.querySelector(".case-study .project-tech")).toBeNull();
    expect(container.querySelector(".case-study__num")).toBeNull();
  });

  it("los chips sin categoría cierran en «Otros»; la prosa del stack NO se pinta", () => {
    const { container } = renderCaseStudy();
    const table = container.querySelector(".case-study__stack-table") as HTMLTableElement;
    const rows = [...table.rows];
    const rowOtros = rows.find(
      (tr) => tr.querySelector('th[scope="row"]')?.textContent === en.detail.stackOther,
    );
    expect(rowOtros).toBeDefined();
    // Angular no se menciona en ninguna viñeta: vive solo en «Otros».
    const tdOtros = rowOtros!.querySelector("td") as Element;
    const chipsOtros = [...tdOtros.querySelectorAll(".case-study__stack-chips li")].map(
      (li) => li.textContent,
    );
    expect(chipsOtros).toEqual(["Angular"]);
    // La viñeta sin etiqueta «PilaZeta» sigue descartada.
    expect(container.textContent).not.toContain("PilaZeta");
    // El Stack va SOLO con tecnologías: la prosa («Explicación del stack.»)
    // no se pinta ni como nota ni en otro lugar de la ficha.
    expect(container.textContent).not.toContain("Explicación del stack.");
    // La tabla vive dentro del bloque «Stack», y dentro no queda prosa.
    const stack = container.querySelector(".case-study__stack");
    expect(stack).not.toBeNull();
    expect(stack?.querySelector("h2")?.textContent).toBe(en.detail.stack);
    expect(stack?.contains(table)).toBe(true);
    expect(stack?.querySelector("p")).toBeNull();
  });

  it("el «Despliegue» del markdown se descarta; Resultados y Limitaciones cierran la ficha", () => {
    const { container } = renderCaseStudy();
    // Ni encabezado ni contenido: la sección de despliegue ya no se pinta.
    expect(container.textContent).not.toContain("Docker Compose.");
    expect(screen.queryByText("Despliegue")).toBeNull();
    expect(screen.getByText("Éxito uno")).not.toBeNull();
    expect(screen.getByText("Limitación final.")).not.toBeNull();
    const h2s = [...container.querySelectorAll("h2")].map((h) => h.textContent);
    expect(h2s.slice(-2)).toEqual(["Resultados", "Limitaciones y siguientes pasos"]);
  });
});

describe("CaseStudy (encabezados canónicos del PORTFOLIO.md)", () => {
  it("«Cómo funciona», «Retos técnicos» y «Servicios y endpoints» se reconocen y ordenan como el demo", () => {
    const { container } = renderCaseStudy({ caseStudy: caseStudyCanonico });
    const headings = [...container.querySelectorAll("h2")].map((h) =>
      (h.textContent ?? "").replace(/\s+/g, " ").trim(),
    );
    expect(headings).toEqual([
      en.detail.secHow,
      en.detail.secChallenges,
      en.detail.secEndpoints,
      en.detail.stack,
      "Resultados",
      "Limitaciones",
    ]);
  });

  it("«Cómo funciona» pinta .scheme con el isograma y las viñetas previas como ol.flow", async () => {
    const { container } = renderCaseStudy({ caseStudy: caseStudyCanonico });
    expect(screen.getByText("La prosa antes.")).not.toBeNull();
    const scheme = container.querySelector(".case-study .scheme");
    expect(scheme).not.toBeNull();
    const iso = await screen.findByTestId("isoplan");
    expect(scheme?.contains(iso)).toBe(true);
    const flow = container.querySelector(".case-study ol.flow");
    expect(flow).not.toBeNull();
    expect(flow?.querySelectorAll("li").length).toBe(2);
    expect(flow?.textContent).toContain("Paso uno.");
    expect(screen.getByText("Más prosa después.")).not.toBeNull();
  });

  it("«Retos técnicos» no cae en «otras»: sale con su título i18n", () => {
    const { container } = renderCaseStudy({ caseStudy: caseStudyCanonico });
    expect(screen.getByText(en.detail.secChallenges)).not.toBeNull();
    expect(screen.getByText("El reto.")).not.toBeNull();
    // El encabezado crudo del markdown no reaparece como sección suelta al final.
    expect(screen.queryByText("Retos técnicos")).toBeNull();
  });

  it("«Servicios y endpoints» agrupa en <details> con filas ep por método", () => {
    const { container } = renderCaseStudy({ caseStudy: caseStudyCanonico });
    expect(screen.getByText(en.detail.secEndpoints)).not.toBeNull();
    const details = container.querySelector(".case-study details");
    expect(details).not.toBeNull();
    expect(details?.querySelector("summary")?.textContent).toBe("tickets-service");
    const row = details?.querySelector(".ep li");
    expect(row?.querySelector("b")?.textContent).toBe("GET");
    expect(row?.querySelector("code")?.textContent).toBe("/api/tickets");
  });

  it("las variantes EN de los encabezados (salida DeepL) también se reconocen", () => {
    const { container } = renderCaseStudy({
      caseStudy: `# Demo
Intro.

## How it works
Prosa.

\`\`\`isoplan
{ "nodes": [ { "id": "a", "label": "A" } ] }
\`\`\`

## Technical challenges
Reto.

## Services and endpoints

| Método | Ruta | Descripción |
| --- | --- | --- |
| \`GET\` | \`/api/tickets\` | Lista tickets |

## Stack
- **Frontend:** Angular.

## Results
- Éxito

## Limitations
Fin.
`,
    });
    const headings = [...container.querySelectorAll("h2")].map((h) => h.textContent);
    expect(headings).toEqual([
      en.detail.secHow,
      en.detail.secChallenges,
      en.detail.secEndpoints,
      en.detail.stack,
      "Results",
      "Limitations",
    ]);
  });

  it("la viñeta «Otros» explícita absorbe los chips restantes: una sola fila «Otros»", () => {
    const { container } = renderCaseStudy({
      tecnologias: [
        { nombre: "Angular", svgPath: "M0 0h24v24H0z", hex: "#dd0031" },
        { nombre: "React", svgPath: "M0 0h24v24H0z", hex: "#61dafb" },
        { nombre: "Vite", svgPath: "M0 0h24v24H0z", hex: "#646cff" },
        { nombre: "Svelte", svgPath: "M0 0h24v24H0z", hex: "#ff3e00" },
      ],
      caseStudy: `# Demo
Intro.

## Stack
- **Frontend:** Angular.
- **Otros:** React.
`,
    });
    const table = container.querySelector(".case-study__stack-table") as HTMLTableElement;
    const labels = [...table.rows]
      .map((tr) => tr.querySelector('th[scope="row"]')?.textContent)
      .filter((d): d is string => d !== undefined);
    const otrosRows = labels.filter((d) => d === "Otros" || d === en.detail.stackOther);
    expect(otrosRows).toHaveLength(1);
    const rowOtros = [...table.rows].find(
      (tr) => tr.querySelector('th[scope="row"]')?.textContent === en.detail.stackOther,
    );
    expect(rowOtros).toBeDefined();
    const td = rowOtros!.querySelector("td") as Element;
    const chips = [...td.querySelectorAll(".case-study__stack-chips li")].map(
      (li) => li.textContent,
    );
    // Los chips de la viñeta explícita (React) y los no mencionados (Vite,
    // Svelte) viven en la MISMA fila, etiquetada con el i18n («Others»).
    expect(chips).toEqual(["React", "Vite", "Svelte"]);
  });

  it("la viñeta «Other» (EN singular, la traduce DeepL) también se absorbe: una sola fila «Others»", () => {
    const { container } = renderCaseStudy({
      tecnologias: [
        { nombre: "Angular", svgPath: "M0 0h24v24H0z", hex: "#dd0031" },
        { nombre: "React", svgPath: "M0 0h24v24H0z", hex: "#61dafb" },
        { nombre: "Vite", svgPath: "M0 0h24v24H0z", hex: "#646cff" },
        { nombre: "Svelte", svgPath: "M0 0h24v24H0z", hex: "#ff3e00" },
      ],
      caseStudy: `# Demo
Intro.

## Stack
- **Frontend:** Angular.
- **Other:** React.
`,
    });
    const table = container.querySelector(".case-study__stack-table") as HTMLTableElement;
    const labels = [...table.rows]
      .map((tr) => tr.querySelector('th[scope="row"]')?.textContent)
      .filter((d): d is string => d !== undefined);
    // «Other» (crudo del markdown EN) NO debe pintarse como fila propia: solo
    // existe la fila i18n «Others».
    const otherRows = labels.filter((d) => d === "Other" || d === en.detail.stackOther);
    expect(otherRows).toHaveLength(1);
    const rowOtros = [...table.rows].find(
      (tr) => tr.querySelector('th[scope="row"]')?.textContent === en.detail.stackOther,
    );
    expect(rowOtros).toBeDefined();
    const td = rowOtros!.querySelector("td") as Element;
    const chips = [...td.querySelectorAll(".case-study__stack-chips li")].map(
      (li) => li.textContent,
    );
    // React (viñeta «Other»), Vite y Svelte (sin mencionar) — misma fila.
    expect(chips).toEqual(["React", "Vite", "Svelte"]);
  });
});
