import { describe, expect, it } from "vitest";
import es from "./es";
import en from "./en";
import { TECH_GROUP_IDS } from "../data/technologies";

describe("i18n: elipsis tipográfica", () => {
  it("usa … (U+2026) en carga y envío en ambos idiomas", () => {
    expect(es.loading).toBe("Cargando…");
    expect(en.loading).toBe("Loading…");
    expect(es.playground.sending).toBe("enviando…");
    expect(en.playground.sending).toBe("sending…");
  });
});

describe("i18n: sección de tecnologías (medallero)", () => {
  it("cada categoría tiene etiqueta en ES y EN", () => {
    // La paridad estructural no la fuerza tsc (groups va como Record<string,string>):
    // este test evita que una etiqueta se quede en un solo idioma o falte.
    for (const id of TECH_GROUP_IDS) {
      expect(es.tech.groups[id], `es.tech.groups.${id}`).toBeTruthy();
      expect(en.tech.groups[id], `en.tech.groups.${id}`).toBeTruthy();
    }
  });

  it("«Todas» y los renombrados de categoría (DevOps, Otros) existen en ES y EN", () => {
    expect(es.tech.groups.all).toBe("Todas");
    expect(en.tech.groups.all).toBe("All");
    expect(es.tech.groups.devops).toBe("DevOps");
    expect(en.tech.groups.devops).toBe("DevOps");
    expect(es.tech.groups.other).toBe("Otros");
    expect(en.tech.groups.other).toBe("Other");
  });

  it("el diálogo tiene sus textos en ES y EN", () => {
    expect(es.tech.dialog.usedIn).toBeTruthy();
    expect(en.tech.dialog.usedIn).toBeTruthy();
    expect(es.tech.dialog.close).toBeTruthy();
    expect(en.tech.dialog.close).toBeTruthy();
  });
});
