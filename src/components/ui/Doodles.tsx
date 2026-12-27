/* Fondo pixel-art: los objetos tech (Tux, GitHub, VS Code, Arch, «ASCII» y el
   logo) son sprites PNG monocromos en lavanda con fondo transparente, tomadas
   de docs/style-reference/objetos/ y esparcidas por los bordes de la pantalla;
   las estrellas pixel parpadean entre medias. Los sprites se escalan con
   image-rendering: pixelated para conservar sus bordes duros. */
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
