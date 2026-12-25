import { useLanguage } from "../../i18n/LanguageContext";
import ApiTechIcon from "../ui/ApiTechIcon";
import PadSymbol from "../ui/PadSymbol";
import type { Project } from "../../types/projects";

/**
 * Bloque de tecnologías del proyecto: chips con icono (o lenguajes como
 * fallback) más los enlaces «ver demo» / «ver código».
 */
export default function TechSection({ project }: { project: Project }) {
  const { t } = useLanguage();
  // Sin el campo (datos antiguos) se asume desplegado para no romper nada.
  const desplegado = project.desplegado !== false;

  return (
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
  );
}
