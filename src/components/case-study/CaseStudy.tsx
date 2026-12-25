import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useLanguage } from "../../i18n/LanguageContext";
import type { Project } from "../../types/projects";
import DemoFrame from "../project/DemoFrame";
import TechSection from "../project/TechSection";
import ApiCard, { SupportList } from "./ApiCard";
import Mermaid from "./Mermaid";
import {
  buildApiSections,
  extractMermaid,
  splitAvisos,
  splitSections,
  type CaseStudySection,
} from "./parseCaseStudy";

type Props = { markdown: string; project: Project };

/** Alias de sección: origen ES y salida EN de DeepL. */
const RX_SERVICIOS = /^(Servicios|Services)$/i;
const RX_ENDPOINTS = /^Endpoints$/i;
const RX_ARQUITECTURA = /^(Arquitectura|Architecture)$/i;

/**
 * Caso de estudio dinámico: hero (demo o diagrama de arquitectura), avisos,
 * tecnologías, tarjetas por API y el resto numerado. El markdown sigue siendo
 * la fuente de verdad; si las secciones no se pueden parsear, degradan a
 * markdown normal dentro del resto.
 */
export default function CaseStudy({ markdown, project }: Props) {
  const { t } = useLanguage();
  // El H1 inicial lo pinta la propia ficha: fuera del caso de estudio.
  const sinH1 = markdown.replace(/^#\s+[^\n]*\n+/, "");
  const { avisos, body } = splitAvisos(sinH1);
  const sections = splitSections(body);

  const servicios = sections.find((s) => RX_SERVICIOS.test(s.heading));
  const endpoints = sections.find((s) => RX_ENDPOINTS.test(s.heading));
  const arquitectura = sections.find((s) => RX_ARQUITECTURA.test(s.heading));

  // El mermaid vive en el hero (si no hay demo); la sección solo queda fuera
  // del resto si se vació tras extraerlo. Su prosa sobrevive sin el fence.
  const diagrama = arquitectura ? extractMermaid(arquitectura.body) : null;
  const heroDemo = project.desplegado !== false && Boolean(project.enlacePage);
  const heroMermaid = !heroDemo && Boolean(diagrama?.code);

  // APIs: cards si hay tabla de servicios + endpoints; si no, degradación.
  const apis = servicios && endpoints ? buildApiSections(servicios.body, endpoints.body) : null;

  const consumidas = new Set<CaseStudySection>();
  if (apis) {
    if (servicios) consumidas.add(servicios);
    if (endpoints) consumidas.add(endpoints);
  }
  if (arquitectura && diagrama && diagrama.rest.trim() === "") consumidas.add(arquitectura);

  const resto = sections.filter((s) => !consumidas.has(s));

  return (
    <div className="case-study">
      {heroDemo ? (
        <DemoFrame
          key={project.slug}
          prettyName={project.prettyName}
          enlacePage={project.enlacePage}
          desplegado={project.desplegado !== false}
        />
      ) : heroMermaid ? (
        <figure className="case-study__hero" aria-label={t.detail.heroDiagram}>
          <Mermaid code={diagrama!.code!} />
        </figure>
      ) : null}

      {avisos && (
        <aside className="case-study__avisos">
          <h2>{t.detail.avisos}</h2>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{avisos}</ReactMarkdown>
        </aside>
      )}

      <TechSection project={project} />

      {apis && (
        <section className="case-study__apis">
          <h2>{t.detail.apis}</h2>
          {apis.cards.map((card, i) => (
            <ApiCard key={card.name} card={card} index={i} />
          ))}
          {apis.support.length > 0 && <SupportList support={apis.support} />}
          {apis.tail && (
            <div className="case-study__apis-tail">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{apis.tail}</ReactMarkdown>
            </div>
          )}
        </section>
      )}

      {resto.map((s, i) => (
        <section key={s.heading + i} className="case-study__section">
          <h2>
            <span className="case-study__num">{String(i + 1).padStart(2, "0")}</span>
            {s.heading}
          </h2>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {s === arquitectura && diagrama ? diagrama.rest : s.body}
          </ReactMarkdown>
        </section>
      ))}
    </div>
  );
}
