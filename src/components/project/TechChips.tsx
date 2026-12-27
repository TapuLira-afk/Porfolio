import ApiTechIcon from "../ui/ApiTechIcon";
import type { Tecnologia } from "../../types/projects";

/**
 * Chips (icono + nombre) de un subconjunto de tecnologías del proyecto. La
 * ficha los pinta dentro de cada categoría del «Stack» (un subconjunto por
 * categoría) en lugar de como bloque suelto; el fallback sin ficha usa
 * TechSection con la lista completa.
 */
export default function TechChips({ techs }: { techs: Tecnologia[] }) {
  return (
    <ul className="case-study__stack-chips">
      {techs.map((tech) => (
        <li key={tech.nombre}>
          <ApiTechIcon tech={tech} />
          {tech.nombre}
        </li>
      ))}
    </ul>
  );
}
