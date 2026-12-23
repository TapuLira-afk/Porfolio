import type { Project } from "../../types/projects";
import ApiTechIcon from "./ApiTechIcon";
import PadSymbol from "./PadSymbol";
import { useLanguage } from "../../i18n/LanguageContext";

export default function CharacterCard({ project }: { project: Project }) {
  const { t } = useLanguage();

  // Si no hay descripción en GitHub, usamos un texto por defecto
  const description = project.description ?? t.noDesc;

  return (
    <a className="char-card" href={`#/proyecto/${project.slug}`}>
      <div className="char-name">{project.prettyName}</div> {/* <-- Nombre automático */}
      <div className="char-lvl">
        <span>LVL. {project.level}</span>
        <span className="char-lvl-bar" />
      </div>
      <p className="char-desc">{description}</p>
      {project.tecnologias?.length ? (
        <div className="char-tech">
          {project.tecnologias.map((tech) => (
            <span key={tech.nombre}>
              <ApiTechIcon tech={tech} />
              {tech.nombre}
            </span>
          ))}
        </div>
      ) : (
        <div className="char-tags">
          {project.lenguajes.map((tag) => (
            <span key={tag}>{`{ ${tag} }`}</span>
          ))}
        </div>
      )}
      <div className="char-go">
        <span className="pad-btn pad-btn--go">
          <PadSymbol kind="x" />
        </span>
        {t.projects.go}
      </div>
    </a>
  );
}
