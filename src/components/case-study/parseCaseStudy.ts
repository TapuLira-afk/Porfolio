export type CaseStudySplit = { avisos: string | null; body: string };

export function splitAvisos(md: string): CaseStudySplit {
  // "Notes" cubre la traducción EN que produce DeepL de "## Avisos".
  const re = /^##\s+(Avisos|Notices|Warnings|Notes)\s*$/im;
  const m = re.exec(md);
  if (!m || m.index === undefined) return { avisos: null, body: md };
  const rest = md.slice(m.index + m[0].length);
  const next = rest.search(/^##\s/m);
  const avisos = (next === -1 ? rest : rest.slice(0, next)).trim();
  const body = (md.slice(0, m.index) + (next === -1 ? "" : rest.slice(next))).trim();
  return { avisos: avisos || null, body };
}

export type CaseStudySection = { heading: string; body: string };

const FENCE_RE = /^\s*(```|~~~)/;

/** Parte el markdown por encabezados `## ` fuera de fences de código. */
export function splitSections(md: string): CaseStudySection[] {
  const sections: { heading: string; bodyLines: string[] }[] = [];
  let current: { heading: string; bodyLines: string[] } | null = null;
  let inFence = false;
  for (const line of md.split("\n")) {
    if (FENCE_RE.test(line)) inFence = !inFence;
    const m = !inFence && /^##\s+(.+?)\s*$/.exec(line);
    if (m) {
      current = { heading: m[1], bodyLines: [] };
      sections.push(current);
    } else if (current) {
      current.bodyLines.push(line);
    }
  }
  return sections.map((s) => ({ heading: s.heading, body: s.bodyLines.join("\n").trim() }));
}

export type GfmTable = { headers: string[]; rows: string[][] };

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

function isSeparatorRow(line: string): boolean {
  const cells = splitRow(line);
  return cells.length > 0 && cells.every((c) => /^:?-+:?$/.test(c));
}

/** Primera tabla GFM del texto (encabezado + separador + filas). */
export function parseTable(md: string): GfmTable | null {
  const lines = md.split("\n");
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (FENCE_RE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence || !/^\s*\|/.test(line)) continue;
    if (i + 1 >= lines.length || !isSeparatorRow(lines[i + 1])) continue;
    const headers = splitRow(line);
    const rows: string[][] = [];
    let j = i + 2;
    while (j < lines.length && /^\s*\|/.test(lines[j]) && !isSeparatorRow(lines[j])) {
      rows.push(splitRow(lines[j]));
      j++;
    }
    return { headers, rows };
  }
  return null;
}

export type EndpointEntry = {
  methods: string[];
  route: string;
  desc: string | null;
  group: string | null;
};

const METHOD_RE = /^(m[eé]todo|method)$/i;
const ROUTE_RE = /^(ruta|route|path|endpoint)$/i;
const RESOURCE_RE = /^(recurso|resource)$/i;
const ENDPOINTS_RE = /^endpoints?$/i;

/** Quita backticks y negritas de una celda. */
function normalize(cell: string): string {
  return cell.replace(/`/g, "").replace(/\*\*/g, "").trim();
}

function splitMethods(cell: string): string[] {
  return normalize(cell)
    .split("/")
    .map((m) => m.trim().toUpperCase())
    .filter(Boolean);
}

/** Fragmentos `METODO RUTA` de una celda Endpoints (shape B). */
function splitEndpointsCell(cell: string): string[] {
  const quoted = cell.match(/`[^`]+`/g);
  if (quoted) return quoted.map((q) => q.slice(1, -1));
  return cell
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
}

function parseFragment(frag: string): { methods: string[]; route: string } | null {
  const m = /^([A-Z]+(?:\/[A-Z]+)*)\s+(\S+)$/.exec(frag.trim());
  if (!m) return null;
  return { methods: m[1].split("/"), route: m[2] };
}

/**
 * Convierte una tabla de endpoints en entradas.
 * Shape A: Método|Ruta|Descripción (tdsgt). Shape B: Recurso|Endpoints (Project-2026).
 * Encabezados desconocidos → null.
 */
export function parseEndpointEntries(table: GfmTable): EndpointEntry[] | null {
  const h = table.headers.map((x) => x.trim());
  const shapeA = METHOD_RE.test(h[0] ?? "") && ROUTE_RE.test(h[1] ?? "");
  const shapeB = RESOURCE_RE.test(h[0] ?? "") && ENDPOINTS_RE.test(h[1] ?? "");
  if (!shapeA && !shapeB) return null;
  const entries: EndpointEntry[] = [];
  for (const row of table.rows) {
    if (shapeA) {
      const methods = splitMethods(row[0] ?? "");
      const route = normalize(row[1] ?? "");
      if (!methods.length || !route) continue;
      entries.push({ methods, route, desc: (row[2] ?? "").trim() || null, group: null });
    } else {
      const group = normalize(row[0] ?? "") || null;
      for (const frag of splitEndpointsCell(row[1] ?? "")) {
        const parsed = parseFragment(frag);
        if (!parsed) continue;
        entries.push({ ...parsed, desc: null, group });
      }
    }
  }
  return entries;
}

export type EndpointGroup = { name: string; intro: string; entries: EndpointEntry[] };

/**
 * Sección Endpoints: grupos etiquetados con párrafos en negrita (tdsgt),
 * tabla suelta sin grupos (Project-2026 → plain) y párrafo final (tail).
 */
export function parseEndpointSection(md: string): {
  groups: EndpointGroup[];
  tail: string;
  plain: EndpointEntry[];
} {
  const groups: EndpointGroup[] = [];
  const plain: EndpointEntry[] = [];
  const tailLines: string[] = [];
  const lines = md.split("\n");
  let pendingBold: string | null = null;
  let introLines: string[] = [];
  let seenTable = false;
  let inFence = false;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (FENCE_RE.test(line)) inFence = !inFence;
    if (inFence) {
      i++;
      continue;
    }
    // ¿Cabecera de tabla?
    if (/^\s*\|/.test(line) && i + 1 < lines.length && isSeparatorRow(lines[i + 1])) {
      const table = parseTable(lines.slice(i).join("\n"));
      const entries = table ? (parseEndpointEntries(table) ?? []) : [];
      if (pendingBold !== null) {
        const backticked = /`([^`]+)`/.exec(pendingBold);
        const name = (backticked ? backticked[1] : (pendingBold.split(/\s+/)[0] ?? "")).trim();
        groups.push({ name, intro: introLines.join(" ").trim(), entries });
      } else if (entries.length) {
        plain.push(...entries);
      }
      pendingBold = null;
      introLines = [];
      seenTable = true;
      while (i < lines.length && /^\s*\|/.test(lines[i])) i++;
      continue;
    }
    const bold = /^\*\*(.+?)\*\*\s*$/.exec(line.trim());
    if (bold) {
      pendingBold = bold[1];
      introLines = [];
      i++;
      continue;
    }
    if (pendingBold !== null && line.trim() !== "") {
      introLines.push(line.trim());
      i++;
      continue;
    }
    if (seenTable && line.trim() !== "") tailLines.push(line);
    i++;
  }
  return { groups, tail: tailLines.join("\n").trim(), plain };
}

export type ApiCardData = {
  name: string;
  badges: string[];
  rol: string | null;
  entries: EndpointEntry[];
  groups: string[];
};
export type SupportService = { name: string; badges: string[]; rol: string | null };

/**
 * Cruza la tabla de Servicios con la sección de Endpoints:
 * - cada grupo casado con una fila → una card (badges = celdas salvo rol);
 * - entradas huérfanas (tabla sin grupos) → se anexan a la primera card;
 * - filas sin casar → support;
 * - sin tabla de servicios → null (el llamante degrada a tablas normales).
 */
export function buildApiSections(
  servicesBody: string,
  endpointsBody: string,
): { cards: ApiCardData[]; support: SupportService[]; tail: string } | null {
  const services = parseTable(servicesBody);
  if (!services) return null;
  const headers = services.headers.map((h) => h.trim());
  const rolIdx = headers.findIndex((h) => /^(rol|role|description|descripci[oó]n)$/i.test(h));
  const rows = services.rows.map((row) => ({
    name: normalize(row[0] ?? ""),
    badges: row.filter((_, i) => i !== 0 && i !== rolIdx).map((c) => c.trim()),
    rol: rolIdx >= 0 ? (row[rolIdx] ?? "").trim() || null : null,
  }));

  const { groups, tail, plain } = parseEndpointSection(endpointsBody);
  const used = new Set<number>();
  const cards: ApiCardData[] = [];
  let orphan = plain;

  const findService = (name: string) =>
    rows.findIndex((s) => s.name.toLowerCase() === name.toLowerCase());

  for (const g of groups) {
    const idx = findService(g.name);
    if (idx >= 0 && !used.has(idx)) {
      used.add(idx);
      cards.push({
        name: rows[idx].name,
        badges: rows[idx].badges,
        rol: rows[idx].rol,
        entries: g.entries,
        groups: [],
      });
    } else {
      orphan = orphan.concat(g.entries);
    }
  }

  if (orphan.length) {
    const uniqueGroups: string[] = [];
    for (const e of orphan)
      if (e.group && !uniqueGroups.includes(e.group)) uniqueGroups.push(e.group);
    if (rows.length) {
      if (!cards.length) {
        cards.push({
          name: rows[0].name,
          badges: rows[0].badges,
          rol: rows[0].rol,
          entries: [],
          groups: [],
        });
        used.add(0);
      }
      cards[0].entries = cards[0].entries.concat(orphan);
      cards[0].groups = uniqueGroups;
    } else {
      cards.push({
        name: uniqueGroups[0] ?? "API",
        badges: [],
        rol: null,
        entries: orphan,
        groups: uniqueGroups,
      });
    }
  }

  const support: SupportService[] = rows
    .filter((_, i) => !used.has(i))
    .map((s) => ({ name: s.name, badges: s.badges, rol: s.rol }));

  return { cards, support, tail };
}

/** Extrae el primer fence ```mermaid de una sección; rest = body sin ese fence. */
export function extractMermaid(sectionBody: string): { code: string | null; rest: string } {
  const m = /```mermaid[^\n]*\n([\s\S]*?)```/.exec(sectionBody);
  if (!m) return { code: null, rest: sectionBody };
  const code = m[1].trim();
  const rest = (sectionBody.slice(0, m.index) + sectionBody.slice(m.index + m[0].length)).trim();
  return { code, rest };
}

/** Extrae el primer fence ```isoplan de una sección; rest = body sin ese fence. */
export function extractDiagram(sectionBody: string): { code: string | null; rest: string } {
  const m = /```isoplan[^\n]*\n([\s\S]*?)```/.exec(sectionBody);
  if (!m) return { code: null, rest: sectionBody };
  const code = m[1].trim();
  const rest = (sectionBody.slice(0, m.index) + sectionBody.slice(m.index + m[0].length)).trim();
  return { code, rest };
}
