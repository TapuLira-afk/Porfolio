import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext";
import { useTechUsage, type TechUsageItem } from "../../hooks/useTechUsage";
import TechMedal from "../ui/TechMedal";
import TechDialog from "../ui/TechDialog";
import PixelHand from "../ui/PixelHand";

// Identificador sintético de la pestaña «Todas»: no es una categoría de
// datos, se pinta antes que las categorías y agrupa todas las medallas.
const ALL_ID = "all";

export default function Tech() {
  const { t } = useLanguage();
  const { status, groups, retry } = useTechUsage();
  const [groupId, setGroupId] = useState<string>(ALL_ID);
  const [selected, setSelected] = useState<TechUsageItem | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const gridRef = useRef<HTMLUListElement | null>(null);
  // Columnas visibles de la rejilla, para calcular los huecos de relleno de
  // la última fila. 6 es el valor de escritorio y el que queda en entornos
  // sin ResizeObserver (el jsdom de los tests).
  const [columns, setColumns] = useState(6);

  // Al cerrarse el diálogo, el foco vuelve a la medalla que lo abrió. El
  // efecto corre tras desmontar el diálogo (DOM ya actualizado).
  useEffect(() => {
    if (selected === null && triggerRef.current) triggerRef.current.focus();
  }, [selected]);

  // Las columnas las decide el CSS (6 → 4 → 3 según el ancho); aquí se leen
  // para completar la última fila. Se recalcula al cambiar de tamaño o al
  // aparecer la rejilla (cuando deja de haber «loading»).
  useEffect(() => {
    const el = gridRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const cols = getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length;
      if (cols > 0) setColumns(cols);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [groups.length]);

  // «Todas»: todas las tecnologías de todas las categorías. Sin duplicados
  // porque cada tecnología pertenece a una única categoría (techCategoryOf).
  const allItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const items = groupId === ALL_ID ? allItems : (groups.find((g) => g.id === groupId)?.items ?? []);
  // Huecos decorativos para que la última fila quede completa (0 si ya lo está).
  const padCount = (columns - (items.length % columns)) % columns;

  if (status === "loading")
    return (
      <section id="tecnologias" className="scene">
        <div className="shell">
          <h2 className="scene-title">{`{ ${t.tech.title} }`}</h2>
          <p>{t.loading}</p>
        </div>
      </section>
    );

  if (status === "error")
    return (
      <section id="tecnologias" className="scene">
        <div className="shell">
          <h2 className="scene-title">{`{ ${t.tech.title} }`}</h2>
          <p>{t.loadError}</p>
          <button type="button" className="retry-btn" onClick={retry}>
            {t.retry}
          </button>
        </div>
      </section>
    );

  // Pestañas: «Todas» primero + una por categoría con datos (las vacías no
  // llegan aquí: useTechUsage ya omite las categorías sin medallas).
  const tabs = [
    { id: ALL_ID, label: t.tech.groups.all },
    ...groups.map((g) => ({ id: g.id, label: t.tech.groups[g.id] })),
  ];

  return (
    <section id="tecnologias" className="scene">
      <div className="shell">
        <h2 className="scene-title">{`{ ${t.tech.title} }`}</h2>

        {groups.length > 0 && (
          <div className="pocket">
            <div className="pocket-box pocket-tabs">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={tab.id === groupId}
                  className={tab.id === groupId ? "is-active" : ""}
                  onClick={() => setGroupId(tab.id)}
                >
                  <PixelHand />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Estuche de medallas: panel con marco pixel y cuadrícula de
                casillas cuadradas hundidas; la última fila se completa con
                huecos decorativos (aria-hidden, sin foco). */}
            <div className="medal-case">
              <ul className="medal-grid" ref={gridRef}>
                {items.map((item) => (
                  <li className="medal-slot" key={item.name}>
                    <TechMedal
                      item={item}
                      onOpen={(trigger) => {
                        triggerRef.current = trigger;
                        setSelected(item);
                      }}
                    />
                  </li>
                ))}
                {Array.from({ length: padCount }, (_, i) => (
                  <li
                    className="medal-slot medal-slot--empty"
                    key={`pad-${i}`}
                    aria-hidden="true"
                  />
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {selected && <TechDialog item={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
