import { useEffect, useRef } from "react";
import { useLanguage } from "../../i18n/LanguageContext";
import { formatName } from "../../hooks/useProjects";
import { techCategoryOf } from "../../data/technologies";
import MedalArt from "./MedalArt";
import type { TechUsageItem } from "../../hooks/useTechUsage";

// Diálogo mínimo de una medalla: medalla grande + nombre + categoría +
// «usado en» con enlaces a los proyectos donde se usa. <dialog> nativo
// (showModal cuando existe; jsdom no lo implementa y se abre con el atributo
// open). Cierra con ✕, Escape o clic fuera, y avisa al padre para que el foco
// vuelva a la medalla que lo abrió.
export default function TechDialog({
  item,
  onClose,
}: {
  item: TechUsageItem;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  const closedRef = useRef(false);

  const close = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    const el = ref.current;
    if (el) {
      // jsdom no implementa close(): se retira el atributo open a mano.
      if (typeof el.close === "function") el.close();
      else el.removeAttribute("open");
    }
    onClose();
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof el.showModal === "function") el.showModal();
    else el.setAttribute("open", "");
    // El Escape y el cierre nativos del <dialog> (navegadores reales) avisan
    // también por el evento "close"; closedRef evita llamar dos veces al padre.
    const onNativeClose = () => close();
    el.addEventListener("close", onNativeClose);
    return () => el.removeEventListener("close", onNativeClose);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categoryId = techCategoryOf(item.name);

  return (
    <dialog
      ref={ref}
      className="tech-dialog"
      aria-labelledby="tech-dialog-title"
      onClick={(e) => {
        // Clic en el backdrop = clic en el propio <dialog>, no en su contenido.
        if (e.target === e.currentTarget) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <button
        type="button"
        className="tech-dialog-close"
        aria-label={t.tech.dialog.close}
        onClick={close}
      >
        ✕
      </button>
      <MedalArt item={item} className="medal-art-lg" />
      <h3 id="tech-dialog-title" className="tech-dialog-name">
        {item.name}
      </h3>
      <p className="tech-dialog-cat">{categoryId ? t.tech.groups[categoryId] : ""}</p>
      {item.projects.length > 0 && (
        <>
          <p className="tech-dialog-used">{`${t.tech.dialog.usedIn}:`}</p>
          <ul className="tech-dialog-list">
            {item.projects.map((p) => (
              <li key={p.slug}>
                <a href={`#/proyecto/${p.slug}`}>{formatName(p.name)}</a>
              </li>
            ))}
          </ul>
        </>
      )}
    </dialog>
  );
}
