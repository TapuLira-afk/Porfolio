import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext";
import { useTechUsage, type TechUsageItem } from "../../hooks/useTechUsage";
import TechMedal from "../ui/TechMedal";
import TechDialog from "../ui/TechDialog";
import PixelHand from "../ui/PixelHand";

export default function Tech() {
  const { t } = useLanguage();
  const { status, groups, retry } = useTechUsage();
  const [groupId, setGroupId] = useState<string | null>(null);
  const [selected, setSelected] = useState<TechUsageItem | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  // Al cerrarse el diálogo, el foco vuelve a la medalla que lo abrió. El
  // efecto corre tras desmontar el diálogo (DOM ya actualizado).
  useEffect(() => {
    if (selected === null && triggerRef.current) triggerRef.current.focus();
  }, [selected]);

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

  // Grupo activo: el elegido por pestaña o, por defecto, el primero disponible.
  const group = groups.find((g) => g.id === groupId) ?? groups[0];

  return (
    <section id="tecnologias" className="scene">
      <div className="shell">
        <h2 className="scene-title">{`{ ${t.tech.title} }`}</h2>

        {group && (
          <div className="pocket">
            <div className="pocket-box pocket-tabs">
              {groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={g.id === group.id}
                  className={g.id === group.id ? "is-active" : ""}
                  onClick={() => setGroupId(g.id)}
                >
                  <PixelHand />
                  {t.tech.groups[g.id]}
                </button>
              ))}
            </div>

            <ul className="medal-grid">
              {group.items.map((item) => (
                <li className="medal-cell" key={item.name}>
                  <TechMedal
                    item={item}
                    onOpen={(trigger) => {
                      triggerRef.current = trigger;
                      setSelected(item);
                    }}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {selected && <TechDialog item={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
