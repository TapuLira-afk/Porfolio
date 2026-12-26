import { useLanguage } from "../../i18n/LanguageContext";
import ApiTechIcon from "../ui/ApiTechIcon";
import type { Project } from "../../types/projects";

/**
 * Bloque de tecnologías del proyecto: chips con icono (o lenguajes como
 * fallback). Con `num` se pinta como sección numerada de la ficha
 * (01·Tecnologías); sin él, conserva el encabezado localizado anterior.
 */
export default function TechSection({ project, num }: { project: Project; num?: string }) {
  const { t } = useLanguage();

  return (
    <div className="project-tech">
      <h2>
        {num ? (
          <>
            <span className="case-study__num">{num}</span>
            Tecnologías
          </>
        ) : (
          `{ ${t.detail.tech} }`
        )}
      </h2>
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
    </div>
  );
}
