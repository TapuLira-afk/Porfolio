import { useEffect, useRef, useState } from "react";
import gifUrl from "../../assets/chico-tecleando.webp";
import { profile } from "../../data/profile";
import PixelIcon from "../ui/PixelIcon";
import { useLanguage } from "../../i18n/LanguageContext";

export default function Contact() {
  const { t } = useLanguage();
  const comicRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  // v10 (P2): al entrar el cuadro en el viewport se marca `is-inview` UNA sola
  // vez — desde CSS arrancan el pop del bocadillo y la máquina de escribir.
  // Mismo patrón que ProjectCarousel/HoloCard: sin IntersectionObserver (jsdom
  // en tests) el cuadro se marca directo y todo queda en su estado final.
  useEffect(() => {
    const el = comicRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="contacto" className="scene">
      <div className="shell">
        <h2 className="scene-title">{`{ ${t.contact.title} }`}</h2>
        {/* Composición de tira cómica EN cuadrado del sitio (v12, pedidos de Lira):
            el CUADRO mide el 80% del contenedor; el CONTENIDO conserva SIEMPRE
            el mismo tamaño (escena fija de v7 — no escala con el cuadro).
            v10 (propuestas P1+P2 de Lira): el cuadro es una VENTANA DE RPG —
            doble borde interno fino (como .dialog) + escuadras doradas en las 4
            esquinas; el bocadillo hace pop con fotogramas escalonados y
            «¿Hablamos?» se mecanografía al entrar en viewport (texto real en el
            DOM); un cursor «▶» parpadeante invita a pinchar el botón dorado.
            v12: el cuadro es HORIZONTAL — la escena a la IZQUIERDA y el correo
            ANCLA ABAJO a la derecha del cuadro («el correo debe ir abajo»,
            right 3% / bottom 4% de la referencia de Lira). Geometría de la
            escena intacta: personaje abajo-izquierda; bocadillo BLANCO relleno
            encima con el rabillo en el lateral de la gorra (v4.3). El diálogo
            va en Gaeñu; el enlace usa el formato de botón de mando del porfolio:
            pad-btn dorado con el sobre pixel dentro + etiqueta al lado. */}
        <div className={`contact-comic${inView ? " is-inview" : ""}`} ref={comicRef}>
          <div className="contact-stage">
            <img
              className="contact-lira"
              src={gifUrl}
              alt=""
              aria-hidden="true"
              width={434}
              height={389}
              decoding="async"
              loading="lazy"
            />
            <div className="contact-bubble">
              <p className="contact-bubble-text">{t.contact.text}</p>
            </div>
          </div>
          {/* v12: el correo sigue siendo hijo DIRECTO del cuadro — su absolute
              (right 3% / bottom 4%) lo ancla abajo a la derecha del cuadro,
              con la escena anclada a la izquierda. */}
          <a className="contact-mail" href={`mailto:${profile.email}`}>
            <span className="pad-btn pad-btn--demo">
              <PixelIcon name="mail" />
            </span>
            <span className="contact-mail-text">{profile.email}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
