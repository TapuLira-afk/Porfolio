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

function archivoFuente(): string {
  const bloque = (fontsCss.match(/@font-face\s*{[^}]*}/g) ?? []).find(
    (b) => b.includes(`"${FAMILIA}"`) || b.includes(`'${FAMILIA}'`),
  );
  const url = bloque?.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/)?.[1];
  if (!url) throw new Error(`fonts.css no declara un archivo para '${FAMILIA}'`);
  // Las url de fonts.css son relativas a src/styles/
  return path.resolve(stylesDir, url);
}

// Un solo parseo por ejecución de archivo
const cmapCache = new Map<string, Set<number>>();
function cmapDeArchivo(): Set<number> {
  const archivo = archivoFuente();
  let cmap = cmapCache.get(archivo);
  if (!cmap) {
    cmap = cmapCodepoints(woff2Tables(readFileSync(archivo)).get("cmap")!);
    cmapCache.set(archivo, cmap);
  }
  return cmap;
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
