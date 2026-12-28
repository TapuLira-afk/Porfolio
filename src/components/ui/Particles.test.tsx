import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import Particles from "./Particles";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Particles — fondo WebGL2", () => {
  it("renderiza el canvas oculto a lectores de pantalla", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const { container } = render(
      <Particles className="particles-bg" particleCount={1310} shape="sparkle" />,
    );
    const canvas = container.querySelector("canvas");
    expect(canvas).toBeTruthy();
    expect(canvas?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector(".particles-container.particles-bg")).toBeTruthy();
  });

  it("no rompe cuando no hay WebGL2 (getContext devuelve null)", () => {
    // jsdom no implementa WebGL2: el efecto sale temprano y el componente
    // se queda con el canvas en blanco, sin lanzar errores.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    expect(() => render(<Particles />)).not.toThrow();
  });
});
