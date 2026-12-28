import { useId } from "react";
import type { TechUsageItem } from "../../hooks/useTechUsage";

// Arte de una medalla: la silueta del logo de la tecnología con acabado
// metálico. Todas las capas comparten el mismo <path> (el svgPath del JSON):
// relleno del color de la tecnología → velo diagonal de luz/sombra → borde
// exterior oscuro → borde interior con el degradado oro→crema→lila→espacio,
// este último siguiendo el contorno del logo. El destello (rect inclinado
// dentro de un clipPath) se anima por CSS al pasar el puntero.
export default function MedalArt({
  item,
  className = "",
}: {
  item: Pick<TechUsageItem, "svgPath" | "hex">;
  className?: string;
}) {
  // useId genera ids con ":"; se sanea porque se referencian en url(#…).
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const rimId = `rim${uid}`;
  const veilId = `veil${uid}`;
  const shineId = `shine${uid}`;
  const clipId = `clip${uid}`;

  return (
    <svg
      className={`medal-art ${className}`.trim()}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4c46a" />
          <stop offset="0.45" stopColor="#fff8e6" />
          <stop offset="0.75" stopColor="#c9a6ff" />
          <stop offset="1" stopColor="#3a14c8" />
        </linearGradient>
        <linearGradient id={veilId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id={shineId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          <path d={item.svgPath} />
        </clipPath>
      </defs>
      <path d={item.svgPath} fill={`#${item.hex}`} />
      <path d={item.svgPath} fill={`url(#${veilId})`} />
      <path
        d={item.svgPath}
        fill="none"
        stroke="#0a0a0a"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d={item.svgPath}
        fill="none"
        stroke={`url(#${rimId})`}
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      <g clipPath={`url(#${clipId})`}>
        <rect
          className="medal-shine"
          x="-18"
          y="-10"
          width="9"
          height="44"
          fill={`url(#${shineId})`}
        />
      </g>
    </svg>
  );
}
