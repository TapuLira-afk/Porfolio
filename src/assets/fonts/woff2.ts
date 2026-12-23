// Parser mínimo de WOFF2 para los tests: extrae las tablas del contenedor
// (cabecera de 48 bytes + entradas de tabla + un único stream Brotli) y,
// de la tabla cmap, el conjunto de codepoints con glifo.
// Basado en el spec W3C WOFF File Format 2.0. Sin dependencias externas.
import { brotliDecompressSync } from "node:zlib";

// Etiquetas de tabla conocidas (el spec las indexa 0..62; 63 = etiqueta arbitraria)
const KNOWN_TAGS = [
  "cmap",
  "head",
  "hhea",
  "hmtx",
  "maxp",
  "name",
  "OS/2",
  "post",
  "cvt ",
  "fpgm",
  "glyf",
  "loca",
  "prep",
  "CFF ",
  "VORG",
  "EBDT",
  "EBLC",
  "gasp",
  "hdmx",
  "kern",
  "LTSH",
  "PCLT",
  "VDMX",
  "vhea",
  "vmtx",
  "BASE",
  "GDEF",
  "GPOS",
  "GSUB",
  "EBSC",
  "JSTF",
  "MATH",
  "CBDT",
  "CBLC",
  "COLR",
  "CPAL",
  "SVG ",
  "sbix",
  "acnt",
  "avar",
  "bdat",
  "bloc",
  "bsln",
  "cvar",
  "fdsc",
  "feat",
  "fmtx",
  "fvar",
  "gvar",
  "hsty",
  "just",
  "lcar",
  "mort",
  "morx",
  "opbd",
  "prop",
  "trak",
  "Zapf",
  "Silf",
  "Glat",
  "Gloc",
  "Feat",
  "Sill",
];

function readBase128(buf: Buffer, off: number): [number, number] {
  let value = 0;
  for (let i = 0; i < 5; i++) {
    const b = buf[off++];
    value = (value << 7) | (b & 0x7f);
    if ((b & 0x80) === 0) return [value, off];
  }
  throw new Error("base128 inválido");
}

/** Descomprime el WOFF2 y devuelve sus tablas por etiqueta. */
export function woff2Tables(buf: Buffer): Map<string, Buffer> {
  if (buf.readUInt32BE(0) !== 0x774f4632) throw new Error("no es un archivo WOFF2");
  const numTables = buf.readUInt16BE(12);
  const totalCompressedSize = buf.readUInt32BE(20);
  let off = 48;
  const entries: {
    tag: string;
    origLength: number;
    transformLength: number;
    transformed: boolean;
  }[] = [];
  for (let i = 0; i < numTables; i++) {
    const flags = buf[off++];
    const tagIndex = flags & 0x3f;
    let tag: string;
    if (tagIndex === 63) {
      tag = buf.subarray(off, off + 4).toString("ascii");
      off += 4;
    } else {
      tag = KNOWN_TAGS[tagIndex];
    }
    // transformLength solo existe si la tabla está transformada: para glyf/loca
    // la transformación nula es la versión 3, y para el resto la versión 0
    const transformVersion = flags >> 6;
    const transformed =
      tag === "glyf" || tag === "loca" ? transformVersion !== 3 : transformVersion !== 0;
    const [origLength, o1] = readBase128(buf, off);
    let transformLength = 0;
    let o2 = o1;
    if (transformed) {
      const r = readBase128(buf, o1);
      transformLength = r[0];
      o2 = r[1];
    }
    off = o2;
    entries.push({ tag, origLength, transformLength, transformed });
  }
  const data = brotliDecompressSync(buf.subarray(off, off + totalCompressedSize));
  const out = new Map<string, Buffer>();
  let dOff = 0;
  for (const e of entries) {
    // En el stream, cada tabla ocupa transformLength bytes si está transformada
    // y origLength bytes si usa la transformación nula
    const streamLen = e.transformed ? e.transformLength : e.origLength;
    out.set(e.tag, data.subarray(dOff, dOff + streamLen));
    dOff += streamLen;
  }
  return out;
}

/** Codepoints con glifo definido en la tabla cmap (formatos 4 y 12). */
export function cmapCodepoints(t: Buffer): Set<number> {
  const out = new Set<number>();
  const numRecords = t.readUInt16BE(2);
  for (let i = 0; i < numRecords; i++) {
    // Cada registro ocupa 8 bytes tras la cabecera (version + numRecords):
    // platformID(2) + encodingID(2) + offset(4); el offset absoluto es 8 + i*8
    const subOff = t.readUInt32BE(8 + i * 8);
    const format = t.readUInt16BE(subOff);
    if (format === 4) {
      const segX2 = t.readUInt16BE(subOff + 6);
      const segCount = segX2 / 2;
      const endCodes = subOff + 14;
      const startCodes = endCodes + segX2 + 2;
      const idDeltas = startCodes + segX2;
      const idRangeOffsets = idDeltas + segX2;
      for (let s = 0; s < segCount; s++) {
        const start = t.readUInt16BE(startCodes + s * 2);
        const end = t.readUInt16BE(endCodes + s * 2);
        if (start === 0xffff || end < start) continue;
        const delta = t.readInt16BE(idDeltas + s * 2);
        const ro = t.readUInt16BE(idRangeOffsets + s * 2);
        for (let c = start; c <= end; c++) {
          let glyph: number;
          if (ro === 0) {
            glyph = (c + delta) & 0xffff;
          } else {
            const addr = idRangeOffsets + s * 2 + ro + (c - start) * 2;
            glyph = t.readUInt16BE(addr);
          }
          if (glyph !== 0) out.add(c);
        }
      }
    } else if (format === 12) {
      const numGroups = t.readUInt32BE(subOff + 12);
      for (let g = 0; g < numGroups; g++) {
        const go = subOff + 16 + g * 12;
        const start = t.readUInt32BE(go);
        const end = t.readUInt32BE(go + 4);
        const startGlyph = t.readUInt32BE(go + 8);
        if (startGlyph === 0) continue;
        for (let c = start; c <= end; c++) out.add(c);
      }
    }
  }
  return out;
}
