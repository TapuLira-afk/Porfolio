import type { ReactNode } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import Doodles from "../components/ui/Doodles";
import Navbar from "../components/layout/Navbar";
import Bulb from "../components/sections/Bulb";
import Footer from "../components/layout/Footer";

export default function BaseLayout({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  return (
    <div className="world">
      <a className="skip-link" href="#contenido">
        {t.nav.skip}
      </a>
      <div className="night-veil" aria-hidden="true" />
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
