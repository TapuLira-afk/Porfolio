import { useLanguage } from "../../i18n/LanguageContext";
import ApiTechIcon from "../ui/ApiTechIcon";
import type { Project } from "../../types/projects";

/**
 * Bloque de tecnologías del proyecto: chips con icono (o lenguajes como
 * fallback) bajo el encabezado localizado «{ tecnologías }» o numerado
 * (01·Tecnologías). Lo usa el fallback de proyecto sin ficha; la ficha con
 * caseStudy pinta sus chips repartidos por categorías dentro del «Stack»
 * (TechChips).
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
