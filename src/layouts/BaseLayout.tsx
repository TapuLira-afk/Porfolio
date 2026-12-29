import type { ReactNode } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { usePauseOnHidden } from "../hooks/usePauseOnHidden";
import Doodles from "../components/ui/Doodles";
import Particles from "../components/ui/Particles";
import Navbar from "../components/layout/Navbar";
import Bulb from "../components/sections/Bulb";
import Footer from "../components/layout/Footer";

export default function BaseLayout({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  usePauseOnHidden(); // P2-1: pausa las animaciones CSS con la pestaña oculta
  return (
    <div className="world">
      <a className="skip-link" href="#contenido">
        {t.nav.skip}
      </a>
      <div className="night-veil" aria-hidden="true" />
      {/* Fondo de estrellas pixel: el playground de Lira (sparkle, púrpuras
          7c3aed/a855f7, 1310 partículas, cámara 60, tamaño base 180, spread
          20.5) en modo pixel —cuadrícula de 2 px, bordes duros, sin halo— y
          más lento (0.05 en vez de 0.09). Fijo, detrás de los doodles y sin
          capturar punteros. */}
      <Particles
        className="particles-bg"
        shape="sparkle"
        particleColors={["#7c3aed", "#a855f7", "#a855f7"]}
        particleCount={1310}
        cameraDistance={60}
        particleBaseSize={180}
        particleSpread={20.5}
        speed={0.05}
        pixelSize={2}
        glow={0}
      />
      <Doodles />
      <Bulb />
      <Navbar />
      <main id="contenido" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
