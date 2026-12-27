import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath, URL as NodeURL } from "node:url";
import path from "node:path";
import { cmapCodepoints, woff2Tables } from "./woff2";

// La fuente del cuerpo (--font-hand) se usa con font-synthesis: none, así que
// cualquier acento o signo español que no traiga el archivo no se dibuja nunca
// (el navegador cae a la fuente de respaldo). Este test exige que el archivo
// autoalojado traiga los codepoints del español.
const stylesDir = fileURLToPath(new NodeURL("../../styles/", import.meta.url));
const tokensCss = readFileSync(path.join(stylesDir, "tokens.css"), "utf8");
const fontsCss = readFileSync(path.join(stylesDir, "fonts.css"), "utf8");

const CODEPOINTS_ES = [
  ["á", 0xe1],
  ["é", 0xe9],
  ["í", 0xed],
  ["ó", 0xf3],
  ["ú", 0xfa],
  ["ü", 0xfc],
  ["ñ", 0xf1],
  ["¿", 0xbf],
  ["¡", 0xa1],
  ["Á", 0xc1],
  ["É", 0xc9],
  ["Ñ", 0xd1],
] as const;

const FAMILIA =
  tokensCss.match(/--font-hand:\s*([^;]+);/)?.[1]?.match(/["']([^"']+)["']/)?.[1] ?? "";

function bloquesFamilia(): string[] {
  return (fontsCss.match(/@font-face\s*{[^}]*}/g) ?? []).filter(
    (b) => b.includes(`"${FAMILIA}"`) || b.includes(`'${FAMILIA}'`),
  );
}

function urlDeBloque(bloque: string): string {
  const url = bloque.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/)?.[1];
  if (!url) throw new Error(`el bloque @font-face de '${FAMILIA}' no declara url`);
  // Las url de fonts.css son relativas a src/styles/
  return path.resolve(stylesDir, url);
}

/** url del woff2 autoalojado de Gaeñu para un peso dado (400 regular, 700 negrita). */
function archivoFuentePeso(peso: number): string {
  const bloque = bloquesFamilia().find((b) => new RegExp(`font-weight:\\s*${peso}\\b`).test(b));
  if (!bloque) throw new Error(`fonts.css no declara un peso ${peso} para '${FAMILIA}'`);
  return urlDeBloque(bloque);
}

function archivoFuente(): string {
  return archivoFuentePeso(400);
}

function archivoFuenteBold(): string {
  return archivoFuentePeso(700);
}

// Un solo parseo por ejecución de archivo
const cmapCache = new Map<string, Set<number>>();
function cmapDe(archivo: string): Set<number> {
  let cmap = cmapCache.get(archivo);
  if (!cmap) {
    cmap = cmapCodepoints(woff2Tables(readFileSync(archivo)).get("cmap")!);
    cmapCache.set(archivo, cmap);
  }
  return cmap;
}
function cmapDeArchivo(): Set<number> {
  return cmapDe(archivoFuente());
}

describe("fuente del cuerpo", () => {
  it("tokens.css define --font-hand con una familia", () => {
    expect(FAMILIA).not.toBe("");
  });

  it("no depende de Gaegu (sin glifos acentuados)", () => {
    expect(FAMILIA.toLowerCase()).not.toContain("gaegu");
  });

  it("fonts.css autoaloja la fuente del cuerpo en un woff2", () => {
    expect(() => archivoFuente()).not.toThrow();
  });

  it.each(CODEPOINTS_ES)("el woff2 incluye el carácter %s", (_ch, cp) => {
    expect(cmapDeArchivo().has(cp)).toBe(true);
  });
});

/** usWeightClass de la tabla OS/2 (offset 4 tras version + xAvgCharWidth). */
function pesoDeArchivo(archivo: string): number {
  const os2 = woff2Tables(readFileSync(archivo)).get("OS/2");
  if (!os2) throw new Error("el woff2 no trae la tabla OS/2");
  return os2.readUInt16BE(4);
}

// Gaeñu trae un solo peso (400) y el cuerpo usa font-synthesis: none, así que
// cualquier font-weight: 700 se rendería como regular. La negrita (avisos,
// <code> inline) exige un archivo 700 real: estos tests lo auditan.
describe("fuente del cuerpo — negrita real (peso 700)", () => {
  it("fonts.css autoaloja un peso 700 de Gaeñu en woff2", () => {
    expect(() => archivoFuenteBold()).not.toThrow();
  });

  it("el woff2 700 declara usWeightClass 700 (negrita real, no sintética)", () => {
    expect(pesoDeArchivo(archivoFuenteBold())).toBe(700);
  });

  it("el woff2 700 cubre los mismos codepoints que el 400", () => {
    expect(cmapDe(archivoFuenteBold())).toEqual(cmapDe(archivoFuente()));
  });

  it.each(CODEPOINTS_ES)("el woff2 700 incluye el carácter %s", (_ch, cp) => {
    expect(cmapDe(archivoFuenteBold()).has(cp)).toBe(true);
  });
});
