import { profile } from "../../data/profile";
import { useLanguage } from "../../i18n/LanguageContext";
import About from "./About";

export default function Hero() {
  const { t } = useLanguage();
  return (
    <section id="inicio" className="scene hero">
      <div
        id="sobre-mi"
        className="shell hero-inner content-center min-h-[calc(100dvh-12rem)] max-[800px]:min-h-[calc(100dvh-12.5rem)] max-[521px]:min-h-[calc(100dvh-10.5rem)]"
      >
        <div className="hero-heading">
          <p className="hero-kicker">{`{ ${t.role} }`}</p>
          <h1 className="hero-title">{profile.name}</h1>
        </div>
        <About />
      </div>
    </section>
  );
}
