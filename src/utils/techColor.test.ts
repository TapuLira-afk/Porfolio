import { describe, expect, it } from "vitest";
import { techColor } from "./techColor";

describe("techColor", () => {
  it("usa blanco para hex oscuros", () => {
    expect(techColor("181717")).toBe("#ffffff"); // GitHub
  });
  it("mezcla con blanco para hex medios", () => {
    expect(techColor("8B8B8B")).toBe("color-mix(in srgb, #8B8B8B 55%, #fff)");
  });
  it("usa el hex tal cual para hex claros", () => {
    expect(techColor("61DAFB")).toBe("#61DAFB"); // React
  });
  it("conserva el rojo de marca de Angular pese a su luminancia baja", () => {
    expect(techColor("DD0031")).toBe("#DD0031"); // Angular
  });
});
