import { type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";
import type { Graph } from "isoplan";
import type { Project, Tecnologia } from "../../types/projects";
import { useLanguage } from "../../i18n/LanguageContext";

import DemoLinks from "../project/DemoLinks";
import TechChips from "../project/TechChips";
import Isoplan from "./Isoplan";
import {
  extractDiagram,
  extractMermaid,
  parseEndpointSection,
  splitAvisos,
  splitSections,
  type CaseStudySection,
  type EndpointEntry,
} from "./parseCaseStudy";

/** Alias de sección: origen ES, salida EN de DeepL y nombres canónicos nuevos. */
const RX_RETO = /^(Reto y rol|Challenge and Role|Retos t[eé]cnicos|Technical challenges)$/i;
const RX_STACK = /^Stack$/i;
const RX_ARQUITECTURA = /^(Arquitectura|Architecture|C[oó]mo funciona|How it works)$/i;
const RX_ENDPOINTS = /^(Endpoints|APIs y endpoints|Servicios y endpoints|Services and endpoints)$/i;
/** Sección que se descarta entera: la info de despliegue vive en la demo. */
const RX_DESCARTADA = /^(Despliegue|Deployment)$/i;
const RX_RESULTADOS = /^(Resultados|Results)$/i;
const RX_LIMITACIONES =
  /^(Limitaciones y siguientes pasos|Limitaciones and Next Steps|Limitaciones)$/i;

/** El texto del encabezado "## Avisos" viaja como aria-label del aside. */
const RX_AVISOS_HEADING = /^##\s+(Avisos|Notices|Warnings|Notes)\s*$/im;

/** Fence isoplan: se parte la sección en prosa-antes / grafo / prosa-después. */
const RX_ISO_FENCE = /```isoplan[^\n]*\n([\s\S]*?)```/;

/** Viñetas previas al diagrama: alimentan el ol.flow del demo. */
const RX_BULLET = /^\s*[-*]\s+/;

/**
 * Etiqueta «Otros» del «## Stack»: absorbe los chips restantes. Cubre el EN
 * plural («Others») y el singular («Other», la forma que DeepL traduce de
 * «Otros»), para que la fila sea única y no se duplique con la automática.
 */
const RX_OTROS_LABEL = /^(otros|others|other)$/i;

/**
 * Párrafo introductorio entre el h1 y el primer `##`: el contenido real de la
 * ficha. Se prefiere al `description` del proyecto porque ese campo puede
 * llegar concatenado desde el generador de datos (p. ej. Project-2026).
 */
function introLead(markdown: string): string | null {
  const m = /^#\s+[^\n]*\n([\s\S]*?)(?=\n##\s)/.exec(markdown);
  if (!m) return null;
  const first =
    m[1]
      .trim()
      .split(/\n\s*\n/)[0]
      ?.trim() ?? "";
  return first || null;
}

/** Viñeta «- **Etiqueta:** valor» del «## Stack» (ambos idiomas). */
const RX_STACK_GROUP = /^\s*[-*]\s+\*\*([^*]+?):\*\*\s*(.*)$/;

/**
 * Las viñetas etiquetadas del «## Stack» (`- **Frontend:** Angular 21…`) se
 * convierten en los pares <dt>/<dd> de la lista por categorías del demo. Las
 * viñetas sin etiqueta no forman parte del <dl> (se descartan, como antes).
 */
function stackGroups(body: string): { label: string; value: string }[] {
  const groups: { label: string; value: string }[] = [];
  for (const line of body.split("\n")) {
    const m = RX_STACK_GROUP.exec(line);
    if (!m) continue;
    const label = (m[1] ?? "").trim();
    const value = (m[2] ?? "").trim();
    if (label && value) groups.push({ label, value });
  }
  return groups;
}

/**
 * Chips del proyecto mencionados en el texto de una viñeta del «## Stack»:
 * «Angular 21, Spring Boot 4.2.1…» casa con los chips Angular y Spring Boot
 * (la versión acompaña al nombre). La frontera es estricta —lo que sigue
 * debe ser un separador, el final de la frase o prosa en minúscula— para que
 * «Angular» no case con «Angular CDK» ni «Vite» con «Vitest». Los chips se
 * ordenan por primera mención y no se repiten. El texto restante NO se
 * pinta: el Stack muestra solo tecnologías.
 */
function matchChips(value: string, techs: Tecnologia[]): Tecnologia[] {
  // Los nombres más largos primero: «Docker Compose» antes que «Docker».
  const ordered = [...techs].sort((a, b) => b.nombre.length - a.nombre.length);
  const hits: { tech: Tecnologia; pos: number }[] = [];
  let text = value;
  for (const tech of ordered) {
    const nombre = tech.nombre.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rx = new RegExp(`(^|[\\s("(])${nombre}(\\s+\\d+(?:\\.\\d+)*)?`, "gi");
    text = text.replace(rx, (match, pre, _ver, offset, whole) => {
      const rest = (whole as string).slice((offset as number) + match.length);
      const next = rest.replace(/^\s+/, "");
      const ok = rest === "" || /^[,;+.)]/.test(next) || (/^\s/.test(rest) && /^[a-z(]/.test(next));
      if (!ok) return match;
      hits.push({ tech, pos: (offset as number) + (pre as string).length });
      return (pre as string) ?? "";
    });
  }
  const chips: Tecnologia[] = [];
  for (const hit of hits.sort((a, b) => a.pos - b.pos)) {
    if (!chips.some((c) => c.nombre === hit.tech.nombre)) chips.push(hit.tech);
  }
  return chips;
}

/** Las tablas se envuelven en .tw (scroll horizontal); `node` se descarta. */
const mdComponents: Components = {
  table: ({ node: _node, ...rest }) => (
    <div className="tw">
      <table {...rest} />
    </div>
  ),
};

function md(text: string): ReactNode {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
      {text}
    </ReactMarkdown>
  );
}

/** Prosa GFM: mermaid e isoplan salen del flujo, sólo queda texto. */
function prose(body: string): ReactNode {
  const clean = extractDiagram(extractMermaid(body).rest).rest;
  return md(clean);
}

function section(title: ReactNode, content: ReactNode): ReactNode {
  return (
    <section className="case-study__section">
      <h2>{title}</h2>
      {content}
    </section>
  );
}

/**
 * Fila de endpoints al estilo del demo: un <li> por método, con la ruta en
 * <code> y la descripción en <span>. Los métodos múltiples se expanden en
 * filas separadas (GET/POST → dos filas).
 */
function epRows(entries: EndpointEntry[]): ReactNode {
  return (
    <ul className="ep">
      {entries.flatMap((entry, i) =>
        entry.methods.map((method, j) => (
          <li key={`${entry.route}-${i}-${j}`}>
            <b className={method}>{method}</b>
            <code>{entry.route}</code>
            {entry.desc ? <span>{entry.desc}</span> : null}
          </li>
        )),
      )}
    </ul>
  );
}

/**
 * Endpoints: un <details> por grupo. Los grupos etiquetados con párrafos en
 * negrita salen tal cual; la tabla suelta (shape B) se agrupa por su campo
 * `group` con el prefijo «backend · » del demo.
 */
function endpointsContent(api: NonNullable<ReturnType<typeof parseEndpointSection>>): ReactNode {
  const { groups, plain, tail } = api;
  const byGroup = new Map<string, EndpointEntry[]>();
  for (const entry of plain) {
    const key = entry.group ?? "";
    const bucket = byGroup.get(key);
    if (bucket) bucket.push(entry);
    else byGroup.set(key, [entry]);
  }
  return (
    <>
      {groups.map((group) => (
        <details key={group.name}>
          <summary>{group.name}</summary>
          {/* div, no p: md() renderiza ReactMarkdown que ya produce <p> anidados
              (HTML inválido: <p> no puede contener <p>). */}
          {group.intro ? <div className="case-study__group-intro">{md(group.intro)}</div> : null}
          {epRows(group.entries)}
        </details>
      ))}
      {[...byGroup].map(([name, entries]) => (
        <details key={name}>
          <summary>{name ? `backend · ${name}` : "API"}</summary>
          {epRows(entries)}
        </details>
      ))}
      {tail ? <div className="case-study__tail">{md(tail)}</div> : null}
    </>
  );
}

/**
 * Arquitectura → «Cómo funciona»: prosa, isograma dentro de .scheme, viñetas
 * previas como ol.flow numerado y prosa final (orden del demo).
 */
function arquitecturaContent(body: string, title: ReactNode): ReactNode {
  const sinMermaid = extractMermaid(body).rest;
  const m = RX_ISO_FENCE.exec(sinMermaid);
  let graph: Graph | null = null;
  if (m) {
    try {
      graph = JSON.parse(m[1].trim()) as Graph;
    } catch {
      graph = null;
    }
  }
  if (!m || !graph) {
    return section(title, prose(sinMermaid));
  }
  const before = sinMermaid.slice(0, m.index);
  const after = sinMermaid.slice(m.index + m[0].length);
  const bullets: string[] = [];
  const prosaAntes = before
    .split("\n")
    .filter((line) => {
      if (!RX_BULLET.test(line)) return true;
      bullets.push(line.replace(RX_BULLET, ""));
      return false;
    })
    .join("\n");
  return (
    <section className="case-study__section">
      <h2>{title}</h2>
      {prosaAntes.trim() && prose(prosaAntes)}
      <div className="scheme">
        <Isoplan graph={graph} />
      </div>
      {bullets.length > 0 && (
        <ol className="flow">
          {bullets.map((bullet) => (
            <li key={bullet}>{md(bullet)}</li>
          ))}
        </ol>
      )}
      {after.trim() && prose(after)}
    </section>
  );
}

/**
 * Ficha de proyecto en el layout de la referencia
 * (docs/style-reference/demo-fichas-proyectos.html): una única caja con h1 +
 * lead, avisos como nota, enlaces a la demo, y las secciones del demo —Cómo
 * funciona, Retos técnicos, Servicios y endpoints, Stack— seguidas de las del
 * markdown original (Resultados, Limitaciones…) y el resto al final. En el
 * «Stack» solo se pintan tecnologías: cada categoría del <dl> muestra sus
 * chips y las categorías sin chips no aparecen. El «Despliegue» no se
 * pinta: esa información vive en la demo y sus enlaces. El diagrama de
 * arquitectura es el isoplan del proyecto.
 */
export default function CaseStudy({ project }: { project: Project }) {
  const { t } = useLanguage();
  const markdown = project.caseStudy;
  if (!markdown) return null;

  const { avisos, body } = splitAvisos(markdown);
  const avisosLabel = RX_AVISOS_HEADING.exec(markdown)?.[1].trim() ?? "";
  const sections = splitSections(body);

  let endpoints: CaseStudySection | null = null;
  let reto: CaseStudySection | null = null;
  let arquitectura: CaseStudySection | null = null;
  let resultados: CaseStudySection | null = null;
  let limitaciones: CaseStudySection | null = null;
  let stackCats: { label: string; value: string }[] = [];
  const otras: CaseStudySection[] = [];

  for (const sec of sections) {
    // El «## Stack» forma UN bloque único como el demo: cada viñeta
    // etiquetada se convierte en una categoría del <dl> que muestra SOLO
    // sus chips de tecnologías (matchChips); la prosa de la ficha no se
    // pinta. El «Despliegue» del markdown se descarta: esa info ya vive en
    // la demo/enlaces del proyecto.
    if (RX_STACK.test(sec.heading)) {
      stackCats = stackGroups(sec.body);
      continue;
    }
    // «Despliegue»/«Deployment» no se pinta: se descarta explícitamente para
    // que no caiga en «otras» y reaparezca al final de la ficha.
    if (RX_DESCARTADA.test(sec.heading)) continue;
    if (RX_ENDPOINTS.test(sec.heading)) endpoints = sec;
    else if (RX_RETO.test(sec.heading)) reto = sec;
    else if (RX_ARQUITECTURA.test(sec.heading)) arquitectura = sec;
    else if (RX_RESULTADOS.test(sec.heading)) resultados = sec;
    else if (RX_LIMITACIONES.test(sec.heading)) limitaciones = sec;
    else otras.push(sec);
  }

  // El lead es el párrafo introductorio de la propia ficha; si no existe,
  // se usa la descripción del proyecto.
  const description = introLead(markdown) ?? project.description ?? t.noDesc;
  const api = endpoints ? parseEndpointSection(endpoints.body) : null;
  const showApis =
    api !== null && (api.groups.length > 0 || api.plain.length > 0 || Boolean(api.tail));
  const arquitecturaRender = arquitectura
    ? arquitecturaContent(arquitectura.body, t.detail.secHow)
    : null;

  // Cada categoría se lleva a casa los chips que menciona su viñeta
  // («Frontend: Angular 21…» → chip Angular). La categoría «Otros» explícita
  // del markdown absorbe los chips que ninguna categoría menciona: la fila
  // «Otros» es única (i18n), sin duplicar la automática. Las categorías sin
  // chips no se pintan: el Stack solo muestra tecnologías.
  const techs = project.tecnologias ?? [];
  const catsConChips = stackCats
    .map((g) => ({ label: g.label, chips: matchChips(g.value, techs) }))
    .filter((g) => g.chips.length > 0);
  const catsVisibles = catsConChips.filter((g) => !RX_OTROS_LABEL.test(g.label));
  const chipsOtrosExplicitos = catsConChips
    .filter((g) => RX_OTROS_LABEL.test(g.label))
    .flatMap((g) => g.chips);
  const mencionados = new Set(catsConChips.flatMap((c) => c.chips.map((tc) => tc.nombre)));
  const otrosChips = [
    ...chipsOtrosExplicitos,
    ...techs.filter((tc) => !mencionados.has(tc.nombre)),
  ];

  return (
    <article className="case-study">
      <h1>{project.prettyName}</h1>
      <div className="case-study__intro">
        <p className="case-study__lead">{description}</p>
        {avisos && (
          <aside className="case-study__note" aria-label={avisosLabel}>
            {md(avisos)}
          </aside>
        )}
        <DemoLinks project={project} />
      </div>
      {arquitecturaRender}
      {reto && section(t.detail.secChallenges, prose(reto.body))}
      {api && showApis && endpoints ? section(t.detail.secEndpoints, endpointsContent(api)) : null}
      {/* Stack: tabla de categorías — SOLO tecnologías: cada fila muestra la
          categoría (th scope=row) y sus chips (icono + nombre) en la celda, y
          la fila «Otros» (i18n) cierra la tabla con los chips que ninguna
          categoría menciona; sin prosa ni notas. */}
      {(catsVisibles.length > 0 || otrosChips.length > 0) && (
        <section className="case-study__section case-study__stack">
          <h2>{t.detail.stack}</h2>
          <table className="case-study__stack-table">
            <tbody>
              {catsVisibles.map((g, i) => (
                <tr key={`${g.label}-${i}`}>
                  <th scope="row">{g.label}</th>
                  <td>
                    <TechChips techs={g.chips} />
                  </td>
                </tr>
              ))}
              {otrosChips.length > 0 && (
                <tr key="stack-otros">
                  <th scope="row">{t.detail.stackOther}</th>
                  <td>
                    <TechChips techs={otrosChips} />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}
      {resultados && section(resultados.heading, prose(resultados.body))}
      {limitaciones && section(limitaciones.heading, prose(limitaciones.body))}
      {otras.map((sec, i) => (
        <section className="case-study__section" key={`${sec.heading}-${i}`}>
          <h2>{sec.heading}</h2>
          {prose(sec.body)}
        </section>
      ))}
    </article>
  );
}
