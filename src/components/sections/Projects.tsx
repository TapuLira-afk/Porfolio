// Proyectos reales: repos con el topic "proyecto" (los genera update-projects.yml).
// Se muestran como carrusel de consola (ver ProjectCarousel); CharacterCard
// sigue vivo para la sección de ejercicios.
import { useLanguage } from "../../i18n/LanguageContext";
import { useProjects } from "../../hooks/useProjects";
import ProjectCarousel from "../project/ProjectCarousel";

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
        {state.projects.length > 0 && <ProjectCarousel projects={state.projects} />}
      </div>
    </section>
  );
}
