import { lazy, Suspense, useEffect } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { useProjects } from "../hooks/useProjects";
import PixelHand from "../components/ui/PixelHand";
import DemoFrame from "../components/project/DemoFrame";
import TechSection from "../components/project/TechSection";
import DemoLinks from "../components/project/DemoLinks";

// La ficha solo se descarga (chunk diferido) si el proyecto trae caseStudy.
const CaseStudy = lazy(() => import("../components/case-study/CaseStudy"));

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

        {project.caseStudy ? (
          // Con ficha, la demo y las tecnologías viven DENTRO de CaseStudy.
          <Suspense fallback={null}>
            <CaseStudy markdown={project.caseStudy} project={project} />
          </Suspense>
        ) : (
          <>
            {/* key por slug: al cambiar de ficha la demo arranca sin cargar. */}
            <DemoFrame
              key={slug}
              prettyName={project.prettyName}
              enlacePage={project.enlacePage}
              desplegado={desplegado}
            />

            <TechSection project={project} />

            <DemoLinks project={project} />
          </>
        )}
      </div>
    </section>
  );
}
