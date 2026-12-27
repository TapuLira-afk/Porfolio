// Color legible para un icono según la luminancia de su hex:
// blanco en oscuros, mezcla en medios, el propio hex en claros.
// Excepción: colores de marca icónicos que se conservan tal cual
// aunque su luminancia obligaría a pintarlos de blanco.
const MARCA_CONSERVADA = new Set(["DD0031"]); // Angular

export function techColor(hex: string): string {
  if (MARCA_CONSERVADA.has(hex.toUpperCase())) return `#${hex}`;
  const n = parseInt(hex, 16);
  const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l < 0.3 ? "#ffffff" : l < 0.55 ? `color-mix(in srgb, #${hex} 55%, #fff)` : `#${hex}`;
}
