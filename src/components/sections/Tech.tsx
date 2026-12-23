import { useState } from "react";
import { techGroups } from "../../data/technologies";
import TechLogo from "../ui/TechLogo";
import PixelHand from "../ui/PixelHand";
import { useLanguage } from "../../i18n/LanguageContext";

export default function Tech() {
  const { t } = useLanguage();
  const [groupId, setGroupId] = useState(techGroups[0].id);
  const [index, setIndex] = useState<number | null>(null);

  const group = techGroups.find((g) => g.id === groupId) ?? techGroups[0];
  const current = index === null ? undefined : group.items[index];

  const pickGroup = (id: string) => {
    setGroupId(id);
    setIndex(null);
  };

  return (
    <section id="tecnologias" className="scene">
      <div className="shell">
        <h2 className="scene-title">{`{ ${t.tech.title} }`}</h2>

        <div className="pocket">
          <div className="pocket-box pocket-tabs">
            {techGroups.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={g.id === groupId}
                className={g.id === groupId ? "is-active" : ""}
                onClick={() => pickGroup(g.id)}
              >
                <PixelHand />
                {t.tech.groups[g.id]}
              </button>
            ))}
          </div>

          <div className="pocket-body">
            <div className="pocket-box pocket-desc">
              {current ? (
                <>
                  <h3>
                    <TechLogo name={current.name} className="tech-logo-lg" />
                    {current.name}
                  </h3>
                  <span className={`level level-${current.level}`}>
                    {t.tech.levels[current.level]}
                  </span>
                  <p>{t.tech.desc[current.name]}</p>
                </>
              ) : (
                <p>{t.tech.hint}</p>
              )}
            </div>

            <ul className="pocket-box pocket-list">
              {group.items.map((item, i) => (
                <li key={item.name}>
                  <button
                    type="button"
                    aria-pressed={i === index}
                    className={i === index ? "is-active" : ""}
                    onClick={() => setIndex(i)}
                  >
                    <PixelHand />
                    <TechLogo name={item.name} />
                    <span>{item.name}</span>
                    <span className={`level level-${item.level}`}>{t.tech.levels[item.level]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
