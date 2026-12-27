import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import HoloCard from "./HoloCard";

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

// jsdom no trae matchMedia: se stubbea para controlar prefers-reduced-motion.
function stubMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("reduce"),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", ResizeObserverStub);
  vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
  // jsdom no implementa getContext y escupe ruido por consola; devolver
  // null simula «sin GPU», que es justo lo que el componente debe aguantar.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("HoloCard (port de react-bits)", () => {
  it("pinta los children y un canvas aria-hidden encima de la tarjeta", () => {
    render(
      <HoloCard className="party-card" intensity={0} glare={1}>
        <p>Contenido de la tarjeta</p>
      </HoloCard>,
    );
    const root = document.querySelector(".holo-card.party-card");
    expect(root).not.toBeNull();
    expect(root?.textContent).toContain("Contenido de la tarjeta");
    const canvas = root?.querySelector("canvas.holo-card__foil");
    expect(canvas).not.toBeNull();
    expect(canvas?.getAttribute("aria-hidden")).toBe("true");
  });

  it("no rompe cuando no hay WebGL2 (getContext devuelve null)", () => {
    stubMotion(false);
    expect(() =>
      render(
        <HoloCard>
          <span>x</span>
        </HoloCard>,
      ),
    ).not.toThrow();
  });

  it("con prefers-reduced-motion no anima: la tarjeta se queda sin transform", () => {
    stubMotion(true);
    render(
      <HoloCard>
        <span>x</span>
      </HoloCard>,
    );
    const root = document.querySelector(".holo-card") as HTMLElement;
    expect(root.style.transform).toBe("");
  });

  it("al animar aplica la transform 3D (perspectiva + tilt) a la tarjeta", async () => {
    stubMotion(false);
    render(
      <HoloCard>
        <span>x</span>
      </HoloCard>,
    );
    const root = document.querySelector(".holo-card") as HTMLElement;
    // jsdom con pretendToBeVisual dispara requestAnimationFrame cada ~16ms.
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(root.style.transform).toContain("perspective(");
    // La sombra viva se alimenta de estas variables (ver secciones.css).
    expect(root.style.getPropertyValue("--tilt-x")).not.toBe("");
    expect(root.style.getPropertyValue("--lift")).not.toBe("");
  });
});
