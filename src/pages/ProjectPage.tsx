import { useEffect } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { useProjects } from "../hooks/useProjects";
import PixelHand from "../components/ui/PixelHand";
import PadSymbol from "../components/ui/PadSymbol";
import ApiTechIcon from "../components/ui/ApiTechIcon";

export default function ProjectPage({ slug }: { slug: string }) {
  const { t } = useLanguage();
  const state = useProjects();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slug]);

  const project =
    state.status === "success" ? state.projects.find((p) => p.slug === slug) : undefined;

  useEffect(() => {
    if (project) document.title = t.detail.titleOf(project.prettyName);
  }, [project, t]);

  if (state.status === "loading") return <p>{t.loading}</p>;

  if (state.status === "error")
    return (
      <section className="scene project-page">
        <div className="shell project-shell">
          <a className="project-back" href="#proyectos">
            <PixelHand /> {t.detail.back}
          </a>
          <h1 className="project-title">{t.loadError}</h1>
          <button type="button" className="retry-btn" onClick={state.retry}>
            {t.retry}
          </button>
        </div>
      </section>
    );

  if (!project) {
    return (
      <section className="scene project-page">
        <div className="shell project-shell">
          <a className="project-back" href="#proyectos">
            <PixelHand /> {t.detail.back}
          </a>
          <h1 className="project-title">{t.detail.notFound}</h1>
        </div>
      </section>
    );
  }

  const description = project.description ?? t.noDesc;
  // Sin el campo (datos antiguos) se asume desplegado para no romper nada.
  const desplegado = project.desplegado !== false;

  return (
    <section className="scene project-page">
      <div className="shell project-shell">
        <a className="project-back" href="#proyectos">
          <PixelHand /> {t.detail.back}
        </a>

        <h1 className="project-title">{project.prettyName}</h1>
        <p className="project-desc">{description}</p>

        {desplegado && (
          <figure className="project-frame">
            <div
              className="project-screen"
              role="region"
              aria-label={t.detail.demoAria(project.prettyName)}
            >
              {project.enlacePage ? (
                <iframe src={project.enlacePage} title={project.prettyName} />
              ) : (
                <span>{t.detail.noDemo}</span>
              )}
            </div>
          </figure>
        )}

        <div className="project-tech">
          <h2>{`{ ${t.detail.tech} }`}</h2>
          <ul>
            {project.tecnologias?.length
              ? project.tecnologias.map((tech) => (
                  <li key={tech.nombre}>
                    <ApiTechIcon tech={tech} />
                    {tech.nombre}
                  </li>
                ))
              : project.lenguajes.map((tag) => <li key={tag}>{tag}</li>)}
          </ul>
          {desplegado && project.enlacePage && (
            <a className="project-code" href={project.enlacePage} target="_blank" rel="noreferrer">
              <span className="pad-btn pad-btn--demo">
                <PadSymbol kind="triangle" />
              </span>
              {t.detail.demo}
            </a>
          )}
          {project.enlaceDemo && (
            <a className="project-code" href={project.enlaceDemo} target="_blank" rel="noreferrer">
              <span className="pad-btn pad-btn--code">
                <PadSymbol kind="square" />
              </span>
              {t.detail.code}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
