/* Fondo pixel-art: los objetos tech (Tux, GitHub, VS Code, Arch, «ASCII» y el
   logo) son sprites PNG monocromos en lavanda con fondo transparente, tomadas
   de docs/style-reference/objetos/ y esparcidas por los bordes de la pantalla;
   las estrellas pixel parpadean entre medias y seis copias pequeñas de los
   objetos derivan muy despacio por las bandas laterales. Los sprites se
   escalan con image-rendering: pixelated para conservar sus bordes duros. */
import arch from "../../assets/objetos/arch.png";
import ascii from "../../assets/objetos/ascii.png";
import github from "../../assets/objetos/github.png";
import logoMorado from "../../assets/objetos/logo_morado.png";
import tux from "../../assets/objetos/tux.png";
import vscode from "../../assets/objetos/vscode.png";

type Placement = {
  src: string;
  w: number;
  h: number;
  style: React.CSSProperties;
};

/* La capa es fixed, así que solo los márgenes del viewport quedan libres
   sobre el morado: los sprites van a las bandas laterales y a la franja
   inferior (la columna central la ocupan las cajas de contenido). Tux se
   repite en pequeño para equilibrar izquierda/derecha. */
const placements: Placement[] = [
  {
    src: tux,
    w: 332,
    h: 400,
    style: { left: "1.5%", top: "16%", width: 62, transform: "rotate(-7deg)" },
  },
  {
    src: github,
    w: 400,
    h: 400,
    style: { left: "1.5%", top: "52%", width: 68, transform: "rotate(-6deg)" },
  },
  {
    src: arch,
    w: 396,
    h: 396,
    style: { left: "13%", top: "82%", width: 52, transform: "rotate(-8deg)" },
  },
  {
    src: tux,
    w: 332,
    h: 400,
    style: { left: "42%", top: "87%", width: 38, transform: "rotate(6deg)" },
  },
  {
    src: vscode,
    w: 400,
    h: 400,
    style: { right: "1%", top: "36%", width: 66, transform: "rotate(9deg)" },
  },
  {
    src: logoMorado,
    w: 400,
    h: 396,
    style: { right: "1%", top: "58%", width: 72, transform: "rotate(-5deg)" },
  },
  {
    src: ascii,
    w: 400,
    h: 120,
    style: { right: "18%", top: "84%", width: 116, transform: "rotate(3deg)" },
  },
];

const stars = [
  [6, 12],
  [18, 40],
  [33, 8],
  [47, 27],
  [61, 14],
  [74, 45],
  [88, 20],
  [94, 62],
  [12, 70],
  [27, 88],
  [52, 80],
  [68, 92],
  [82, 76],
  [40, 55],
  [4, 50],
  [58, 4],
  [70, 58],
  [14, 26],
  [86, 88],
  [44, 68],
];

/* Objetos que se suman al cielo de estrellas: derivan muy despacio (34–44 s,
   ida y vuelta) en las bandas laterales y con opacidad baja, para no competir
   con el contenido. Mismos PNG que los anclajes de los bordes, más pequeños y
   transparentes; la animación vive en .drifter (base.css). */
type Drifter = {
  src: string;
  w: number;
  h: number;
  x: number;
  y: number;
  size: number;
  dur: number;
  delay: number;
  dx: number;
  dy: number;
  rot: number;
};

const drifters: Drifter[] = [
  { src: tux, w: 332, h: 400, x: 9, y: 58, size: 34, dur: 38, delay: -4, dx: 10, dy: -16, rot: -5 },
  { src: arch, w: 396, h: 396, x: 16, y: 12, size: 28, dur: 44, delay: -8, dx: 12, dy: 10, rot: 4 },
  {
    src: logoMorado,
    w: 400,
    h: 396,
    x: 24,
    y: 86,
    size: 30,
    dur: 34,
    delay: -24,
    dx: -10,
    dy: -12,
    rot: 7,
  },
  {
    src: ascii,
    w: 400,
    h: 120,
    x: 62,
    y: 88,
    size: 54,
    dur: 40,
    delay: -16,
    dx: 10,
    dy: -10,
    rot: -3,
  },
  {
    src: github,
    w: 400,
    h: 400,
    x: 78,
    y: 12,
    size: 30,
    dur: 42,
    delay: -12,
    dx: -12,
    dy: 14,
    rot: 6,
  },
  {
    src: vscode,
    w: 400,
    h: 400,
    x: 84,
    y: 76,
    size: 32,
    dur: 36,
    delay: -20,
    dx: -8,
    dy: -14,
    rot: -8,
  },
];

export default function Doodles() {
  return (
    <div className="doodles" aria-hidden="true">
      {stars.map(([x, y], i) => (
        <span
          key={`s${i}`}
          className="star"
          style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i % 5) * 0.6}s` }}
        />
      ))}

      {drifters.map(({ src, w, h, x, y, size, dur, delay, dx, dy, rot }, i) => (
        <img
          key={`dr${i}`}
          className="drifter"
          src={src}
          alt=""
          width={w}
          height={h}
          decoding="async"
          draggable={false}
          style={
            {
              left: `${x}%`,
              top: `${y}%`,
              width: size,
              "--dur": `${dur}s`,
              "--delay": `${delay}s`,
              "--dx": `${dx}px`,
              "--dy": `${dy}px`,
              "--rot": `${rot}deg`,
            } as React.CSSProperties
          }
        />
      ))}

      {placements.map(({ src, w, h, style }, i) => (
        <img
          key={`d${i}`}
          className="doodle"
          src={src}
          alt=""
          width={w}
          height={h}
          decoding="async"
          draggable={false}
          style={style}
        />
      ))}
    </div>
  );
}
