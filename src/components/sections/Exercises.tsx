import { useLanguage } from "../../i18n/LanguageContext";
import { useProjects } from "../../hooks/useProjects";
import CharacterCard from "../ui/CharacterCard";

export default function Exercises() {
  const { t } = useLanguage();
  const all = useProjects();
  const real = useProjects("proyectos.json");

  if (all.status === "loading" || real.status === "loading")
    return (
      <section id="ejercicios" className="scene">
        <div className="shell">
          <p>{t.loading}</p>
        </div>
      </section>
    );
  if (all.status === "error" || real.status === "error")
    return (
      <section id="ejercicios" className="scene">
        <div className="shell">
          <p>{t.loadError}</p>
          <button
            type="button"
            className="retry-btn"
            onClick={() => {
              all.retry();
              real.retry();
            }}
          >
            {t.retry}
          </button>
        </div>
      </section>
    );

  // Excluimos los repos que ya salen en la sección de proyectos (mismo nombre de repo).
  const enProyectos = new Set(real.projects.map((p) => p.name));
  const exercises = all.projects.filter((p) => !enProyectos.has(p.name));

  return (
    <section id="ejercicios" className="scene">
      <div className="shell">
        <h2 className="scene-title">{`{ ${t.exercises.title} }`}</h2>
        <div className="cards">
          {exercises.map((p) => (
            <CharacterCard key={p.name} project={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
