import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import Navbar from "./Navbar";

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

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", ResizeObserverStub);
  vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// jsdom no calcula layout: simulamos las métricas de scroll del nav.
function setNavMetrics(el: HTMLElement, scrollWidth: number, clientWidth: number) {
  let scrollLeft = 0;
  Object.defineProperty(el, "scrollWidth", { value: scrollWidth, configurable: true });
  Object.defineProperty(el, "clientWidth", { value: clientWidth, configurable: true });
  Object.defineProperty(el, "scrollLeft", { get: () => scrollLeft, configurable: true });
  return (left: number) => {
    scrollLeft = left;
  };
}

describe("Navbar: pista de scroll del .mobile-nav", () => {
  it("sin overflow no muestra la pista", () => {
    render(<Navbar />);
    const nav = document.querySelector(".mobile-nav") as HTMLElement;
    setNavMetrics(nav, 390, 390);
    fireEvent.resize(window);
    expect(nav.className).not.toContain("has-overflow");
  });

  it("con contenido desbordado activa la pista", () => {
    render(<Navbar />);
    const nav = document.querySelector(".mobile-nav") as HTMLElement;
    setNavMetrics(nav, 447, 390);
    fireEvent.resize(window);
    expect(nav.className).toContain("has-overflow");
  });

  it("al llegar al final del scroll quita la pista", () => {
    render(<Navbar />);
    const nav = document.querySelector(".mobile-nav") as HTMLElement;
    const setScrollLeft = setNavMetrics(nav, 447, 390);
    fireEvent.resize(window);
    expect(nav.className).toContain("has-overflow");
    setScrollLeft(57); // 447 - 390 = tope derecho
    fireEvent.scroll(nav);
    expect(nav.className).not.toContain("has-overflow");
  });
});
