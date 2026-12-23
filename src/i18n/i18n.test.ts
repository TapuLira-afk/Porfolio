import { describe, expect, it } from "vitest";
import es from "./es";
import en from "./en";

describe("i18n: elipsis tipográfica", () => {
  it("usa … (U+2026) en carga y envío en ambos idiomas", () => {
    expect(es.loading).toBe("Cargando…");
    expect(en.loading).toBe("Loading…");
    expect(es.playground.sending).toBe("enviando…");
    expect(en.playground.sending).toBe("sending…");
  });
});
