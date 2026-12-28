import type { TechUsageItem } from "../../hooks/useTechUsage";

// Molde hundido en forma de la tecnología: se genera del MISMO svgPath que
// la medalla — ningún clip escrito a mano por tecnología, así que añadir un
// icono nuevo genera su molde solo. El trazo grueso (3.6) engorda los brazos
// finos antes del filtro; el filtro compartido #mold (una sola definición,
// ver MoldFilter.tsx) funde los subpaths (dilate+erode → umbral alfa), pinta
// el labio biselado y hunde la cavidad: sombra oscura arriba, luz lila abajo.
export default function TechMold({ item }: { item: Pick<TechUsageItem, "svgPath"> }) {
  return (
    <svg className="medal-mold" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d={item.svgPath}
        fill="#000"
        stroke="#000"
        strokeWidth="3.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        filter="url(#mold)"
      />
    </svg>
  );
}
