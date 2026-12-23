import type { Tecnologia } from "../../types/projects";
import { techColor } from "../../utils/techColor";

// Icono de una tecnología devuelta por la API (svgPath + hex ya resueltos).
export default function ApiTechIcon({
  tech,
  className = "",
}: {
  tech: Tecnologia;
  className?: string;
}) {
  return (
    <svg className={`tech-logo ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={tech.svgPath} fill={techColor(tech.hex)} />
    </svg>
  );
}
