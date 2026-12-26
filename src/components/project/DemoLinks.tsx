import { useLanguage } from "../../i18n/LanguageContext";
import PadSymbol from "../ui/PadSymbol";
import type { Project } from "../../types/projects";

/**
 * Enlaces del proyecto («ver demo» / «ver código») como banda propia bajo la
 * descripción: cada uno con su botón de mando —△ para la demo, □ para el
 * código—. El enlace de demo sólo aparece si hay despliegue; el de código,
 * no.
 */
export default function DemoLinks({ project }: { project: Project }) {
  const { t } = useLanguage();
  // Sin el campo (datos antiguos) se asume desplegado para no romper nada.
  const desplegado = project.desplegado !== false;

  const demo =
    desplegado && project.enlacePage ? (
      <a className="project-code" href={project.enlacePage} target="_blank" rel="noreferrer">
        <span className="pad-btn pad-btn--demo">
          <PadSymbol kind="triangle" />
        </span>
        {t.detail.demo}
      </a>
    ) : null;

  const code = project.enlaceDemo ? (
    <a className="project-code" href={project.enlaceDemo} target="_blank" rel="noreferrer">
      <span className="pad-btn pad-btn--code">
        <PadSymbol kind="square" />
      </span>
      {t.detail.code}
    </a>
  ) : null;

  if (!demo && !code) return null;

  return (
    <p className="demo-links">
      {demo}
      {code}
    </p>
  );
}
