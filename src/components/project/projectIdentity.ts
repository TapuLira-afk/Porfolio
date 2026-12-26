// Identidad visual determinista de un proyecto (mismo slug → mismo aspecto).
// Vive fuera de cartridge3d.ts a propósito: el panel de detalle (React)
// necesita coverAccent sin arrastrar three.js al bundle inicial.
// Origen: ProjectCover.tsx (portada DOM retirada al pasar al expositor 3D).

// Hash FNV-1a (32 bits) sobre el slug para patrones y paleta de reserva.
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// Paleta retro de reserva cuando el proyecto no trae hex de tecnología
// ni un lenguaje conocido.
const RETRO = ["#5a2bff", "#ff2d95", "#1fb5ad", "#f4c46a", "#7cff5a", "#ff7a3d"];

// Color de marca por lenguaje (paleta oficial de GitHub linguist).
const LANG_HEX: Record<string, string> = {
  html: "#e34c26",
  css: "#2965f1",
  javascript: "#f1e05a",
  typescript: "#3178c6",
  python: "#3572a5",
  rust: "#dea584",
  solidity: "#aa6746",
  go: "#00add8",
  java: "#b07219",
  "c#": "#178600",
  php: "#4f5d95",
  lua: "#000080",
  shell: "#89e051",
};

export function coverAccent(project: {
  tecnologias?: { hex: string }[];
  lenguajes?: string[];
  slug: string;
}): string {
  const tech = project.tecnologias?.[0]?.hex;
  if (tech && /^#[0-9a-f]{6}$/i.test(tech)) return tech.toLowerCase();
  const lang = project.lenguajes?.[0]?.toLowerCase();
  if (lang && LANG_HEX[lang]) return LANG_HEX[lang];
  return RETRO[hash32(project.slug) % RETRO.length];
}

// Monograma de hasta 2 letras: iniciales de las dos primeras palabras,
// o las dos primeras letras si el nombre es una sola palabra.
export function initials(name: string): string {
  const words = name
    .trim()
    .split(/[\s_-]+/)
    .filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] ?? "?").slice(0, 2).toUpperCase();
}
