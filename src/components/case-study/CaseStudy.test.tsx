import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import mermaid from "mermaid";

vi.mock("mermaid", () => ({
  default: { initialize: vi.fn(), render: vi.fn() },
}));

import CaseStudy from "./CaseStudy";

const mockedRender = vi.mocked(mermaid.render);

const fakeSvg = {
  svg: '<svg data-testid="diagrama-mermaid"><g></g></svg>',
} as unknown as Awaited<ReturnType<typeof mermaid.render>>;

beforeEach(() => {
  mockedRender.mockReset();
});
afterEach(() => cleanup());

describe("CaseStudy", () => {
  it("quita el H1 inicial y no lo pinta", () => {
    render(<CaseStudy markdown={"# Caso de estudio\n\nContenido del cuerpo."} />);
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.getByText("Contenido del cuerpo.")).toBeTruthy();
  });

  it("renderiza tablas GFM y el callout de avisos con su título i18n", () => {
    const md = [
      "# Título",
      "",
      "| Columna | Valor |",
      "| --- | --- |",
      "| a | 1 |",
      "",
      "## Avisos",
      "",
      "- Aviso importante.",
    ].join("\n");
    render(<CaseStudy markdown={md} />);
    expect(document.querySelector("table")).toBeTruthy();
    const aside = document.querySelector(".case-study__avisos");
    expect(aside).toBeTruthy();
    expect(aside?.querySelector("h2")?.textContent).toBe("avisos");
    expect(aside?.textContent).toContain("Aviso importante.");
  });

  it("un bloque ```mermaid se renderiza con el módulo mermaid (import dinámico)", async () => {
    mockedRender.mockResolvedValue(fakeSvg);
    render(<CaseStudy markdown={"# T\n\n```mermaid\ngraph TD;\n  A-->B;\n```"} />);
    await waitFor(() => expect(screen.getByTestId("diagrama-mermaid")).toBeTruthy());
    expect(mockedRender).toHaveBeenCalled();
  });

  it("si mermaid.render falla, muestra el código fuente en un <pre>", async () => {
    mockedRender.mockRejectedValue(new Error("boom"));
    render(<CaseStudy markdown={"# T\n\n```mermaid\ngraph TD;\n  A-->B;\n```"} />);
    await waitFor(() => {
      const pre = document.querySelector("pre.case-study__code");
      expect(pre).toBeTruthy();
      expect(pre?.textContent).toContain("graph TD;");
      expect(pre?.textContent).toContain("A-->B;");
    });
  });
});
