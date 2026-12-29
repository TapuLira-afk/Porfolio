import { useEffect } from "react";

/**
 * P2-1 (audit impeccable): pausa TODAS las animaciones CSS infinitas cuando
 * la pestaña está oculta (batería/CPU en segundo plano). Las 4 ramas rAF ya
 * se auto-limitan (Bulb, Loader, HoloCard con IO, Particles con
 * visibilitychange propio); esto cubre las 7 animaciones `infinite` de CSS
 * (twinkle, drift, blink, nudge, loader-dots, loader-nudge) vía la clase
 * `tab-hidden` en <html> + la regla html.tab-hidden * en base.css.
 */
export function usePauseOnHidden(): void {
  useEffect(() => {
    const sync = () => {
      document.documentElement.classList.toggle("tab-hidden", document.hidden);
    };
    sync(); // por si la página arranca con la pestaña oculta
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      document.documentElement.classList.remove("tab-hidden");
    };
  }, []);
}
