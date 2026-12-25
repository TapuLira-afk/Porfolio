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
