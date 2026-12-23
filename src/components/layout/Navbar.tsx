import { useEffect, useRef, useState } from "react";
import { skipNextLoader } from "../../hooks/loaderSkip";
import { navItems } from "../../data/nav";
import { profile } from "../../data/profile";
import useActiveSection from "../../hooks/useActiveSection";
import PixelHand from "../ui/PixelHand";
import { useLanguage } from "../../i18n/LanguageContext";

const ids = navItems.map((n) => n.id);

export default function Navbar() {
  const { t, lang, toggle } = useLanguage();
  const active = useActiveSection(ids);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const [navOverflow, setNavOverflow] = useState(false);

  // Pista de scroll: avisa (vía máscara CSS) cuando hay más enlaces fuera de
  // la vista; se desactiva al llegar al final del desplazamiento.
  useEffect(() => {
    const el = mobileNavRef.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setNavOverflow(max > 1 && el.scrollLeft < max - 1);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <header className="topbar">
      <nav className="topbar-inner" aria-label={t.nav.aria}>
        <a className="brand" href="#inicio" onClick={skipNextLoader} aria-label={t.nav.home}>
          lira<span>.</span>
        </a>

        <div className="topbar-links">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={skipNextLoader}
              className={active === item.id ? "is-active" : ""}
              aria-current={active === item.id ? "location" : undefined}
            >
              <PixelHand />
              <span>{"{"}</span> {t.navItems[item.id][0]} <span>{"}"}</span>
            </a>
          ))}
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="lang-btn"
            onClick={toggle}
            lang={lang === "es" ? "en" : "es"}
            title={t.nav.switch}
          >
            <span className={lang === "es" ? "is-on" : ""}>ES</span>
            <i aria-hidden="true">/</i>
            <span className={lang === "en" ? "is-on" : ""}>EN</span>
            <span className="lb-sr">{`, ${t.nav.switch}`}</span>
          </button>
          <a
            className="gh-link"
            href={profile.github}
            target="_blank"
            rel="noreferrer"
            aria-label={t.nav.github}
          >
            <img src={profile.avatar} alt="" width={96} height={96} decoding="async" />
          </a>
        </div>
      </nav>

      <div className={navOverflow ? "mobile-nav has-overflow" : "mobile-nav"} ref={mobileNavRef}>
        {navItems.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={skipNextLoader}
            className={active === item.id ? "is-active" : ""}
            aria-current={active === item.id ? "location" : undefined}
          >
            {"{ "}
            {t.navItems[item.id][1]}
            {" }"}
          </a>
        ))}
      </div>
    </header>
  );
}
