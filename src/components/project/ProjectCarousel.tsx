// Expositor 3D de cartuchos: un cartucho por proyecto (píxel procedural con
// three.js vía InstancedMesh, ver cartridge3d.ts), navegación por índices
// con flechas, teclado, arrastre y rueda; el seleccionado hace pop con halo
// dorado y el panel de detalle sigue la selección. Sin WebGL el escenario
// cae a una lista de enlaces y los controles siguen operativos.
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { Project } from "../../types/projects";
import { useLanguage } from "../../i18n/LanguageContext";
import ApiTechIcon from "../ui/ApiTechIcon";
import PadSymbol from "../ui/PadSymbol";
import { coverAccent, initials } from "./projectIdentity";
import type { SceneHandles } from "./cartridge3d";
import arrowLeft from "../../assets/sprites/arrow-left.webp";
import arrowRight from "../../assets/sprites/arrow-right.webp";
import crossSprite from "../../assets/sprites/cross.webp";
import dotGold from "../../assets/sprites/dot-gold.webp";

const mod = (v: number, n: number) => ((v % n) + n) % n;

export default function ProjectCarousel({ projects }: { projects: Project[] }) {
  const { t } = useLanguage();
  const n = projects.length;
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneHandles | null>(null);
  const selRef = useRef(0);
  const [sel, setSel] = useState(0);
  const [failed, setFailed] = useState(false);
  // Contenido pintado en el panel: se cruza-fade cuando cambia la selección.
  const [shown, setShown] = useState(0);
  const [exiting, setExiting] = useState(false);

  const applySel = useCallback((i: number) => {
    if (selRef.current === i) return;
    selRef.current = i;
    setSel(i);
  }, []);

  // Escena 3D: el módulo three.js se carga de forma dinámica (chunk propio,
  // fuera del bundle inicial) y SOLO cuando el escenario entra en el viewport
  // (IntersectionObserver), para que sus ~550 kB no bloqueen la carga inicial
  // (TBT en Lighthouse). El shell con flechas y panel ya está pintado mientras
  // llega. Si falla la carga o no hay WebGL, fallback con lista de enlaces.
  // La limpieza libera GPU y listeners (StrictMode monta dos veces).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || n === 0) return;
    let disposed = false;
    let scene: SceneHandles | null = null;
    // Selección hecha antes de que la escena estuviera lista: se restaura
    // en cuanto el scene arranca (si no, un clic temprano se perdería).
    const wanted = selRef.current;

    const boot = async () => {
      let mod3d: typeof import("./cartridge3d");
      try {
        mod3d = await import("./cartridge3d");
      } catch {
        if (!disposed) setFailed(true);
        return;
      }
      if (disposed) return;
      try {
        scene = mod3d.createScene(
          stage,
          projects.map((p) => ({
            slug: p.slug,
            mono: initials(p.prettyName),
            accent: coverAccent(p),
          })),
          applySel,
        );
      } catch {
        // Sin WebGL (jsdom, GPU bloqueada).
        if (!disposed) setFailed(true);
        return;
      }
      sceneRef.current = scene;
      if (wanted > 0) scene.setIndex(wanted);
    };

    // Sin IntersectionObserver (jsdom en tests) la escena arranca directo.
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io?.disconnect();
            io = null;
            void boot();
          }
        },
        { rootMargin: "200px 0px" },
      );
      io.observe(stage);
    } else {
      void boot();
    }

    return () => {
      disposed = true;
      io?.disconnect();
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [projects, n, applySel]);

  // Controles: con escena se manda el destino (el bucle anima y avisa);
  // sin escena la selección salta directa.
  const go = useCallback(
    (d: number) => {
      const scene = sceneRef.current;
      if (scene) scene.goTo(d);
      else applySel(mod(selRef.current + d, n));
    },
    [n, applySel],
  );

  const setIndex = useCallback(
    (i: number) => {
      const scene = sceneRef.current;
      if (scene) scene.setIndex(i);
      else applySel(i);
    },
    [applySel],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "Home") {
      e.preventDefault();
      setIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setIndex(n - 1);
    }
  };

  // Crossfade del panel: el contenido saliente se desvanece (pcar-out) y el
  // montado nuevo (key=shown) entra con pcar-in, easing suave sin rebote.
  // Con reduced-motion el cambio es directo.
  useEffect(() => {
    if (sel === shown) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(sel);
      return;
    }
    setExiting(true);
    const t = setTimeout(() => {
      setExiting(false);
      setShown(sel);
    }, 170);
    return () => clearTimeout(t);
  }, [sel, shown]);

  const cur = projects[shown] ?? projects[0];
  if (!cur) return null;
  const accent = coverAccent(cur);

  return (
    <div className="pcar">
      <div
        ref={stageRef}
        className="pcar-stage"
        role="group"
        aria-roledescription="carousel"
        aria-label={t.projects.title}
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        {failed ? (
          <ul className="pcar-fallback">
            {projects.map((p, i) => (
              <li key={p.slug}>
                <a href={`#/proyecto/${p.slug}`} aria-current={i === sel ? "true" : undefined}>
                  {p.prettyName}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <img
              className="pcar-decor pcar-decor--l"
              src={crossSprite}
              alt=""
              width="33"
              height="33"
            />
            <img
              className="pcar-decor pcar-decor--r"
              src={crossSprite}
              alt=""
              width="33"
              height="33"
            />
          </>
        )}
        <button
          type="button"
          className="pcar-arrow pcar-arrow--prev"
          aria-label={t.projects.carousel.prev}
          onClick={() => go(-1)}
        >
          <img src={arrowLeft} alt="" width="28" height="28" />
        </button>
        <button
          type="button"
          className="pcar-arrow pcar-arrow--next"
          aria-label={t.projects.carousel.next}
          onClick={() => go(1)}
        >
          <img src={arrowRight} alt="" width="28" height="28" />
        </button>
      </div>

      <p className="pcar-hint">{t.projects.carousel.hint}</p>

      <section className="pcar-detail" aria-live="polite">
        <div className="pcar-detail-box">
          <div
            key={shown}
            className={exiting ? "pcar-detail-content pcar-out" : "pcar-detail-content pcar-in"}
          >
            <div className="pcar-detail-head">
              <span className="pcar-detail-lvl">LVL. {cur.level}</span>
              <div className="pcar-meter" role="img" aria-label={t.projects.levelMeter(cur.level)}>
                {Array.from({ length: 10 }, (_, i) => (
                  <i
                    key={i}
                    className={i < cur.level ? "is-on" : undefined}
                    style={i < cur.level ? { background: accent } : undefined}
                  />
                ))}
              </div>
              <img className="pcar-dot" src={dotGold} alt="" width="15" height="15" />
            </div>
            <h3 className="pcar-detail-name">{cur.prettyName}</h3>
            <p className="pcar-detail-desc">{cur.description ?? t.noDesc}</p>
            <div className="pcar-detail-tech">
              {cur.tecnologias?.length
                ? cur.tecnologias.map((tech) => (
                    <span key={tech.nombre}>
                      <ApiTechIcon tech={tech} />
                      {tech.nombre}
                    </span>
                  ))
                : cur.lenguajes.map((tag) => <span key={tag}>{`{ ${tag} }`}</span>)}
            </div>
            <a className="pcar-go" href={`#/proyecto/${cur.slug}`}>
              <span className="pad-btn pad-btn--go">
                <PadSymbol kind="x" />
              </span>
              {t.projects.go}
            </a>
          </div>
        </div>
      </section>

      {!failed && (
        <ul className="pcar-srlist" aria-label={t.projects.title}>
          {projects.map((p, i) => (
            <li key={p.slug} aria-current={i === sel ? "true" : undefined}>
              {p.prettyName}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
