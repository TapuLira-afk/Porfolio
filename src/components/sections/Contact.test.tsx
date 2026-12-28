import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";

import Contact from "./Contact";
import { profile } from "../../data/profile";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Contact", () => {
  it("compose cómic sin cuadro: bocadillo blanco relleno con «¿Hablamos?» y cola hacia la boca de LIRA", () => {
    render(<Contact />);
    const sec = document.querySelector("#contacto");
    expect(sec).toBeTruthy();
    // Sin DialogBox: fuera la pestaña «LIRA» y el panel rosa
    expect(sec?.querySelector(".dialog-label")).toBeNull();
    expect(sec?.querySelector(".contact-gif-panel")).toBeNull();
    // Sin tarjeta: la composición flota directamente sobre el fondo
    expect(sec?.querySelector(".contact-card")).toBeNull();
    expect(sec?.querySelector(".contact-comic")).toBeTruthy();
    // El bocadillo es blanco plano (máscara CSS sobre asset relleno); el
    // texto es DOM real encima, sin SVG ni filtros
    const bubble = sec?.querySelector(".contact-bubble");
    expect(bubble).toBeTruthy();
    expect(bubble?.textContent).toContain("¿Hablamos?");
    expect(bubble?.querySelector("svg")).toBeNull();
    // LIRA directa sobre el fondo, sin marco
    expect(sec?.querySelector(".contact-lira")).toBeTruthy();
    // v7 (pedido de Lira): fuera la nota «Pincha aquí» y la flecha
    expect(sec?.querySelector(".contact-note")).toBeNull();
    expect(sec?.querySelector(".contact-arrow")).toBeNull();
    expect(screen.queryByText("Pincha aquí para hablar")).toBeNull();
    // Enlace de correo como botón de mando del porfolio: pad-btn con el
    // sobre DENTRO + etiqueta pixel; única CTA, con mailto
    const mail = sec?.querySelector<HTMLAnchorElement>(".contact-mail");
    expect(mail?.getAttribute("href")).toBe(`mailto:${profile.email}`);
    expect(mail?.querySelector(".pad-btn")).toBeTruthy();
    expect(mail?.querySelector(".pad-btn svg.pixel-icon")).toBeTruthy();
    expect(mail?.textContent).toContain(profile.email);
  });

  it("no incluye GitHub ni GitLab: esos enlaces viven en la navbar y el footer", () => {
    render(<Contact />);
    const sec = document.querySelector("#contacto");
    const hrefs = [...(sec?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href") ?? "");
    expect(hrefs.filter((h) => /github\.com|gitlab\.com/i.test(h))).toEqual([]);
    expect(hrefs).toEqual([`mailto:${profile.email}`]);
  });

  it("fuera el botón «Copiar correo»: la única CTA es el botón de mando mailto", () => {
    render(<Contact />);
    const sec = document.querySelector("#contacto");
    expect(sec?.querySelector("button")).toBeNull();
    expect(sec?.querySelector(".contact-copy")).toBeNull();
  });

  it("v10 P2: al entrar en viewport el cuadro se marca is-inview (pop + mecanografía) una sola vez", () => {
    // jsdom no trae IntersectionObserver: se stubbea para capturar el callback
    // (mismo patrón que HoloCard.test / Navbar.test).
    let ioCallback: IntersectionObserverCallback | null = null;
    const observe = vi.fn();
    const disconnect = vi.fn();
    class IntersectionObserverStub {
      constructor(callback: IntersectionObserverCallback) {
        ioCallback = callback;
      }
      observe = observe;
      unobserve = vi.fn();
      disconnect = disconnect;
      takeRecords() {
        return [];
      }
    }
    vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);

    render(<Contact />);
    const comic = document.querySelector(".contact-comic");
    expect(comic).toBeTruthy();
    // Con IO disponible el cuadro ESPERA: nada animado hasta entrar en viewport
    expect(comic?.classList.contains("is-inview")).toBe(false);

    act(() => {
      ioCallback?.(
        [{ isIntersecting: true, target: comic as Element } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    expect(comic?.classList.contains("is-inview")).toBe(true);
    // Una sola vez: se desconecta al intersectar (el pop no se repite al volver)
    expect(disconnect).toHaveBeenCalled();
    expect(observe).toHaveBeenCalledTimes(1);
  });
});
