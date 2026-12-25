import { describe, expect, it } from "vitest";
import { splitAvisos } from "./parseCaseStudy";

describe("splitAvisos", () => {
  it("extrae la sección '## Avisos' hasta el siguiente encabezado ##", () => {
    const md = [
      "# Caso de estudio",
      "",
      "Texto del body antes.",
      "",
      "## Avisos",
      "",
      "- Cuidado con X.",
      "- No tocar Y.",
      "",
      "## Detalles",
      "",
      "Más texto después.",
    ].join("\n");
    const { avisos, body } = splitAvisos(md);
    expect(avisos).toBe("- Cuidado con X.\n- No tocar Y.");
    expect(body).toContain("Texto del body antes.");
    expect(body).toContain("Más texto después.");
    expect(body).not.toContain("Cuidado con X.");
  });

  it("la sección de avisos llega hasta el final del fichero si no hay más ##", () => {
    const md = "# Título\n\nintro\n\n## Avisos\n\n- Solo al final.";
    const { avisos, body } = splitAvisos(md);
    expect(avisos).toBe("- Solo al final.");
    expect(body).toBe("# Título\n\nintro");
  });

  it("acepta también '## Notices' y '## Warnings' (traducción EN)", () => {
    expect(splitAvisos("# T\n\n## Notices\n\n- a").avisos).toBe("- a");
    expect(splitAvisos("# T\n\n## Warnings\n\n- b").avisos).toBe("- b");
  });

  it("acepta '## Notes' (lo que DeepL traduce de '## Avisos')", () => {
    const md = "# T\n\nintro\n\n## Notes\n\n- There is no public demo.";
    const { avisos, body } = splitAvisos(md);
    expect(avisos).toBe("- There is no public demo.");
    expect(body).toContain("intro");
    expect(body).not.toContain("## Notes");
  });

  it("sin encabezado de avisos devuelve { avisos: null, body: md }", () => {
    const md = "# Título\n\n## Detalles\n\ntexto";
    const { avisos, body } = splitAvisos(md);
    expect(avisos).toBeNull();
    expect(body).toBe(md);
  });

  it("una sección '## Avisos' vacía deja avisos null y conserva el resto", () => {
    const md = "# Título\n\nantes\n\n## Avisos\n\n## Después\n\ndespués";
    const { avisos, body } = splitAvisos(md);
    expect(avisos).toBeNull();
    expect(body).toContain("antes");
    expect(body).toContain("## Después");
    expect(body).toContain("después");
    expect(body).not.toContain("## Avisos");
  });
});
