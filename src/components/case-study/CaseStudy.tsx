import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";
import type { Graph } from "isoplan";
import type { Project } from "../../types/projects";
import DemoFrame from "../project/DemoFrame";
import DemoLinks from "../project/DemoLinks";
import TechSection from "../project/TechSection";
import Isoplan from "./Isoplan";
import {
  extractDiagram,
  extractMermaid,
  parseEndpointSection,
  splitAvisos,
  splitSections,
  type CaseStudySection,
} from "./parseCaseStudy";

type Props = { markdown: string; project: Project };

/** Alias de sección: origen ES y salida EN de DeepL. */
const RX_RETO = /^(Reto y rol|Challenge and Role)$/i;
const RX_STACK = /^Stack$/i;
const RX_ARQUITECTURA = /^(Arquitectura|Architecture)$/i;
const RX_SERVICIOS = /^(Servicios|Services)$/i;
const RX_ENDPOINTS = /^(Endpoints|APIs y endpoints)$/i;
const RX_DESPLIEGUE = /^(Despliegue|Deployment)$/i;
const RX_RESULTADOS = /^(Resultados|Results)$/i;
const RX_LIMITACIONES =
  /^(Limitaciones y siguientes pasos|Limitaciones and Next Steps|Limitaciones)$/i;

/** El texto del encabezado "## Avisos" viaja como aria-label del aside. */
const RX_AVISOS_HEADING = /^##\s+(Avisos|Notices|Warnings|Notes)\s*$/im;

/** Fence isoplan: se parte la sección en prosa-antes / grafo / prosa-después. */
const RX_ISO_FENCE = /```isoplan[^\n]*\n([\s\S]*?)```/;

/** Las tablas se envuelven en .tw (scroll horizontal); `node` se descarta. */
const mdComponents: Components = {
  table: ({ node: _node, ...rest }) => (
    <div className="tw">
      <table {...rest} />
    </div>
  ),
};

function prose(body: string): ReactNode {
  // Mermaid e isoplan salen del flujo: sólo queda prosa GFM.
  const clean = extractDiagram(extractMermaid(body).rest).rest;
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
      {clean}
    </ReactMarkdown>
  );
}

function sectionNum(num: string, title: ReactNode, content: ReactNode): ReactNode {
  return (
    <section className="case-study__section">
      <h2>
        <span className="case-study__num">{num}</span>
        {title}
      </h2>
      {content}
    </section>
  );
}

function fold(num: string, title: ReactNode, content: ReactNode): ReactNode {
  return (
    <details className="fold">
      <summary>
        <span className="case-study__num">{num}</span>
        {title}
      </summary>
      <div>{content}</div>
    </details>
  );
}

/**
 * Caso de estudio dinámico: el markdown sigue siendo la fuente de verdad.
 * Orden canónico del demo — hero, enlaces, 01 tecnologías, 02 apis (pliegue),
 * 03 reto, 04 stack (pliegue), 05 arquitectura (con isograma isométrico),
 * 06 despliegue (pliegue), 07 resultados (wins) y 08 limitaciones. Si las
 * secciones no se pueden parsear, degradan a markdown normal.
 */
export default function CaseStudy({ markdown, project }: Props) {
  const { avisos, body } = splitAvisos(markdown);
  const avisosLabel = RX_AVISOS_HEADING.exec(markdown)?.[1].trim() ?? "";
  const sections = splitSections(body);

  let endpoints: CaseStudySection | null = null;
  let reto: CaseStudySection | null = null;
  let stack: CaseStudySection | null = null;
  let arquitectura: CaseStudySection | null = null;
  let despliegue: CaseStudySection | null = null;
  let resultados: CaseStudySection | null = null;
  let limitaciones: CaseStudySection | null = null;
  const servicios: CaseStudySection[] = [];
  const otras: CaseStudySection[] = [];

  for (const sec of sections) {
    if (RX_ENDPOINTS.test(sec.heading)) endpoints = sec;
    else if (RX_RETO.test(sec.heading)) reto = sec;
    else if (RX_STACK.test(sec.heading)) stack = sec;
    else if (RX_ARQUITECTURA.test(sec.heading)) arquitectura = sec;
    else if (RX_SERVICIOS.test(sec.heading)) servicios.push(sec);
    else if (RX_DESPLIEGUE.test(sec.heading)) despliegue = sec;
    else if (RX_RESULTADOS.test(sec.heading)) resultados = sec;
    else if (RX_LIMITACIONES.test(sec.heading)) limitaciones = sec;
    else otras.push(sec);
  }

  // Sin despliegue (datos antiguos: desplegado ausente → true) no hay hero.
  const desplegado = project.desplegado !== false;

  // APIs: pliegue sólo si hay tabla (agrupada o suelta); la cola va dentro.
  const api = endpoints ? parseEndpointSection(endpoints.body) : null;
  const showApis = api !== null && (api.groups.length > 0 || api.plain.length > 0);

  // Arquitectura: corte consciente de la posición alrededor del primer fence
  // isoplan; si el JSON no se puede parsear, degrada a prosa.
  const renderArquitectura = (): ReactNode => {
    const serviciosProse = servicios.map((sec, i) => <div key={i}>{prose(sec.body)}</div>);
    if (!arquitectura) {
      if (!serviciosProse.length) return null;
      return <section className="case-study__section">{serviciosProse}</section>;
    }
    const sinMermaid = extractMermaid(arquitectura.body).rest;
    const m = RX_ISO_FENCE.exec(sinMermaid);
    let graph: Graph | null = null;
    if (m) {
      try {
        graph = JSON.parse(m[1].trim()) as Graph;
      } catch {
        graph = null;
      }
    }
    const head = (
      <h2>
        <span className="case-study__num">05</span>
        {arquitectura.heading}
      </h2>
    );
    if (!m || !graph) {
      return (
        <section className="case-study__section">
          {head}
          {prose(sinMermaid)}
          {serviciosProse}
        </section>
      );
    }
    const before = sinMermaid.slice(0, m.index);
    const after = sinMermaid.slice(m.index + m[0].length);
    return (
      <section className="case-study__section">
        {head}
        {before.trim() && prose(before)}
        <Isoplan graph={graph} />
        {after.trim() && prose(after)}
        {serviciosProse}
      </section>
    );
  };

  return (
    <>
      {avisos && (
        <aside className="case-study__avisos" aria-label={avisosLabel}>
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
            {avisos}
          </ReactMarkdown>
        </aside>
      )}
      <div className="case-study">
        <DemoFrame
          key={project.slug}
          prettyName={project.prettyName}
          enlacePage={project.enlacePage}
          desplegado={desplegado}
        />

        <DemoLinks project={project} />

        <TechSection project={project} num="01" />

        {showApis && endpoints && fold("02", "APIs y endpoints", prose(endpoints.body))}

        {reto && sectionNum("03", reto.heading, prose(reto.body))}

        {stack && fold("04", stack.heading, prose(stack.body))}

        {renderArquitectura()}

        {despliegue && fold("06", despliegue.heading, prose(despliegue.body))}

        {resultados && (
          <section className="case-study__section wins">
            <h2>
              <span className="case-study__num">07</span>
              {resultados.heading}
            </h2>
            {prose(resultados.body)}
          </section>
        )}

        {limitaciones && sectionNum("08", limitaciones.heading, prose(limitaciones.body))}

        {otras.map((sec, i) => (
          <section className="case-study__section" key={`${sec.heading}-${i}`}>
            {prose(sec.body)}
          </section>
        ))}
      </div>
    </>
  );
}
