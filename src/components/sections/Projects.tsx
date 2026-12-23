// Proyectos reales: repos con el topic "proyecto" (los genera update-projects.yml).
import { useLanguage } from "../../i18n/LanguageContext";
import { useProjects } from "../../hooks/useProjects";
import CharacterCard from "../ui/CharacterCard";

export default function Projects() {
  const { t } = useLanguage();
  const state = useProjects("proyectos.json");

  if (state.status === "loading")
    return (
      <section id="proyectos" className="scene">
        <div className="shell">
          <p>{t.loading}</p>
        </div>
      </section>
    );
  if (state.status === "error")
    return (
      <section id="proyectos" className="scene">
        <div className="shell">
          <p>{t.loadError}</p>
          <button type="button" className="retry-btn" onClick={state.retry}>
            {t.retry}
          </button>
        </div>
      </section>
    );

  return (
    <section id="proyectos" className="scene">
      <div className="shell">
        <h2 className="scene-title">{`{ ${t.projects.title} }`}</h2>
        <div className="cards">
          {state.projects.map((p) => (
            <CharacterCard key={p.name} project={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
