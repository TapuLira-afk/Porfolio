import { useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext";
import { useTechUsage } from "../../hooks/useTechUsage";
import ApiTechIcon from "../ui/ApiTechIcon";
import PixelHand from "../ui/PixelHand";

export default function Tech() {
  const { t } = useLanguage();
  const { status, groups, retry } = useTechUsage();
  const [groupId, setGroupId] = useState<string | null>(null);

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

            <ul className="tech-box">
              {group.items.map((item) => (
                <li className="tech-row" key={item.name}>
                  <span className="tech-item">
                    <ApiTechIcon
                      tech={{ nombre: item.name, svgPath: item.svgPath, hex: item.hex }}
                    />
                    <span className="tech-name">{item.name}</span>
                  </span>
                  <span className="tech-count">x{item.count}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
