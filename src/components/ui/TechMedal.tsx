import type { CSSProperties } from "react";
import MedalArt from "./MedalArt";
import type { TechUsageItem } from "../../hooks/useTechUsage";

// Una medalla del medallero: botón accesible (teclado incluido) que abre el
// diálogo con el detalle de la tecnología. onOpen recibe el botón pulsado
// para devolverle el foco al cerrar el diálogo.
export default function TechMedal({
  item,
  onOpen,
}: {
  item: TechUsageItem;
  onOpen: (trigger: HTMLButtonElement) => void;
}) {
  return (
    <button
      type="button"
      className="medal"
      style={{ "--tech": `#${item.hex}` } as CSSProperties}
      onClick={(e) => onOpen(e.currentTarget)}
    >
      <MedalArt item={item} />
      <span className="medal-name">{item.name}</span>
    </button>
  );
}
