// Definición ÚNICA del filtro #mold que pintan todos los moldes de la
// sección (ver TechMold.tsx). Se monta una vez en Tech.tsx; los .medal-mold
// lo referencian con url(#mold). Cadena (del prototipo
// docs/style-reference/moldes-prototype.html):
//   1. dilate+erode 1.8 → cierre morfológico que puenta los subpaths
//      ( Angular=4, Kafka=6 …) en una silueta continua sin borrar trazos
//      finos; blur + umbral alfa dan el borde «goo».
//   2. labio biselado: dilate 0.7 + umbral → reborde #35246f con brillo
//      #a78bfa en el borde inferior (luz que entra por abajo).
//   3. cavidad: relleno #0e0823 + sombra #000 en la banda superior (dy 1.3)
//      + luz #7c5cff en la banda inferior (dy -0.35) → relieve hundido.
export default function MoldFilter() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <filter
        id="mold"
        x="-60%"
        y="-60%"
        width="220%"
        height="220%"
        colorInterpolationFilters="sRGB"
      >
        <feMorphology in="SourceAlpha" operator="dilate" radius="1.8" />
        <feMorphology operator="erode" radius="1.8" />
        <feGaussianBlur stdDeviation="0.55" />
        <feComponentTransfer result="m">
          <feFuncA type="linear" slope="9" intercept="-4" />
        </feComponentTransfer>
        {/* labio biselado */}
        <feMorphology in="m" operator="dilate" radius="0.7" />
        <feGaussianBlur stdDeviation="0.3" />
        <feComponentTransfer result="l">
          <feFuncA type="linear" slope="6" intercept="-2.5" />
        </feComponentTransfer>
        <feFlood floodColor="#35246f" />
        <feComposite in2="l" operator="in" result="lip" />
        <feOffset in="l" dy="0.35" result="t1" />
        <feComposite in="l" in2="t1" operator="out" result="e1" />
        <feFlood floodColor="#a78bfa" />
        <feComposite in2="e1" operator="in" result="hi" />
        {/* cavidad */}
        <feFlood floodColor="#0e0823" />
        <feComposite in2="m" operator="in" result="hole" />
        <feOffset in="m" dy="1.3" />
        <feGaussianBlur stdDeviation="0.8" result="o" />
        <feComposite in="m" in2="o" operator="out" result="e2" />
        <feFlood floodColor="#000" />
        <feComposite in2="e2" operator="in" result="sh" />
        <feOffset in="m" dy="-0.35" result="t2" />
        <feComposite in="m" in2="t2" operator="out" result="e3" />
        <feFlood floodColor="#7c5cff" floodOpacity="0.8" />
        <feComposite in2="e3" operator="in" result="rl" />
        <feMerge>
          <feMergeNode in="lip" />
          <feMergeNode in="hi" />
          <feMergeNode in="hole" />
          <feMergeNode in="sh" />
          <feMergeNode in="rl" />
        </feMerge>
      </filter>
    </svg>
  );
}
