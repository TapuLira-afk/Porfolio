import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext";
import { useTechUsage, type TechUsageItem } from "../../hooks/useTechUsage";
import TechMedal from "../ui/TechMedal";
import TechDialog from "../ui/TechDialog";
import MoldFilter from "../ui/MoldFilter";

// Valor sintético de la opción «Todas» del filtro: no es una categoría de
// datos, se pinta antes que las categorías y agrupa todas las medallas.
const ALL_ID = "all";

// Flecha pixel del switch (indicador del sitio): misma dirección que la
// flecha de las pestañas viejas; la del botón izquierdo se voltea con CSS
// (.flip) para que ambas señalen hacia fuera.
function PixelArrow() {
  const rects: [number, number, string][] = [
    [4, 0, "#fff"],
    [5, 0, "#fff"],
    [4, 1, "#fff"],
    [5, 1, "#ff2d3d"],
    [6, 1, "#fff"],
    [0, 2, "#fff"],
    [1, 2, "#fff"],
    [2, 2, "#fff"],
    [3, 2, "#fff"],
    [4, 2, "#fff"],
    [5, 2, "#ff2d3d"],
    [6, 2, "#ff2d3d"],
    [7, 2, "#fff"],
    [0, 3, "#fff"],
    [1, 3, "#ff2d3d"],
    [2, 3, "#ff2d3d"],
    [3, 3, "#ff2d3d"],
    [4, 3, "#ff2d3d"],
    [5, 3, "#ff2d3d"],
    [6, 3, "#ff2d3d"],
    [7, 3, "#ff2d3d"],
    [8, 3, "#fff"],
    [0, 4, "#fff"],
    [1, 4, "#ff2d3d"],
    [2, 4, "#ff2d3d"],
    [3, 4, "#ff2d3d"],
    [4, 4, "#ff2d3d"],
    [5, 4, "#ff2d3d"],
    [6, 4, "#ff2d3d"],
    [7, 4, "#ff2d3d"],
    [8, 4, "#ff2d3d"],
    [9, 4, "#fff"],
    [0, 5, "#fff"],
    [1, 5, "#ff2d3d"],
    [2, 5, "#ff2d3d"],
    [3, 5, "#ff2d3d"],
    [4, 5, "#ff2d3d"],
    [5, 5, "#ff2d3d"],
    [6, 5, "#ff2d3d"],
    [7, 5, "#ff2d3d"],
    [8, 5, "#fff"],
    [0, 6, "#fff"],
    [1, 6, "#fff"],
    [2, 6, "#fff"],
    [3, 6, "#fff"],
    [4, 6, "#fff"],
    [5, 6, "#ff2d3d"],
    [6, 6, "#ff2d3d"],
    [7, 6, "#fff"],
    [4, 7, "#fff"],
    [5, 7, "#ff2d3d"],
    [6, 7, "#fff"],
    [4, 8, "#fff"],
    [5, 8, "#fff"],
  ];
  return (
    <svg viewBox="0 0 10 9" width="30" height="27" shapeRendering="crispEdges" aria-hidden="true">
      {rects.map(([x, y, fill], i) => (
        <rect key={i} x={x} y={y} width="1" height="1" fill={fill} />
      ))}
    </svg>
  );
}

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

  // Las columnas las decide el CSS (6 → 4 → 3 → 2 según el ancho); aquí se
  // leen para completar la última fila. Se recalcula al cambiar de tamaño o
  // al aparecer la rejilla (cuando deja de haber «loading»).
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

  // Filtro tipo switch (prototipo: docs/style-reference/moldes-prototype.html):
  // «Todas» primero + una entrada por categoría con datos (las vacías no
  // llegan aquí: useTechUsage ya omite las categorías sin medallas). Los
  // nombres y los conteos salen de los datos reales; la flecha derecha avanza
  // y la izquierda retrocede, dando la vuelta al final.
  const cats = [
    { id: ALL_ID, label: t.tech.groups.all, count: allItems.length },
    ...groups.map((g) => ({ id: g.id, label: t.tech.groups[g.id], count: g.items.length })),
  ];
  const current = Math.max(
    0,
    cats.findIndex((c) => c.id === groupId),
  );
  const step = (d: number) => setGroupId(cats[(current + d + cats.length) % cats.length].id);

  return (
    <section id="tecnologias" className="scene">
      <div className="shell">
        <h2 className="scene-title">{`{ ${t.tech.title} }`}</h2>

        {groups.length > 0 && (
          <div className="pocket">
            {/* Filtro compartido #mold: una sola definición para los 26 moldes */}
            <MoldFilter />

            <div className="switch" role="group" aria-label={t.tech.filter}>
              <button type="button" aria-label={t.tech.prevCategory} onClick={() => step(-1)}>
                <span className="flip">
                  <PixelArrow />
                </span>
              </button>
              <div className="switch-screen" aria-live="polite">
                <strong>{cats[current].label}</strong>
                <span>{t.tech.medalCount(cats[current].count)}</span>
                <div className="dots" aria-hidden="true">
                  {cats.map((c, k) => (
                    <i key={c.id} className={k === current ? "on" : undefined} />
                  ))}
                </div>
              </div>
              <button type="button" aria-label={t.tech.nextCategory} onClick={() => step(1)}>
                <span>
                  <PixelArrow />
                </span>
              </button>
            </div>

            {/* Estuche de medallas: panel con marco pixel y rejilla donde cada
                medalla descansa sobre su molde hundido; la última fila se
                completa con moldes circulares decorativos (aria-hidden, sin
                foco). */}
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
                  <li className="medal-slot medal-slot--empty" key={`pad-${i}`} aria-hidden="true">
                    <span className="mold-circle" />
                  </li>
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
