import { Fragment, type CSSProperties } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ApiCardData, EndpointEntry, SupportService } from "./parseCaseStudy";

/** Color por API: la paleta del sitio ciclando por índice de tarjeta. */
export const API_COLORS = ["#ffd6f6", "#1fb5ad", "#f4c46a", "#c9a6ff", "#ff2d3d"];

const METHOD_CLASS: Record<string, string> = {
  GET: "api-method--get",
  POST: "api-method--post",
  PUT: "api-method--put",
  DELETE: "api-method--delete",
};

function MethodChip({ method }: { method: string }) {
  return (
    <span className={`api-method ${METHOD_CLASS[method] ?? "api-method--other"}`}>
      {method}
    </span>
  );
}

function Endpoint({ entry }: { entry: EndpointEntry }) {
  return (
    <div className="api-endpoint">
      {entry.methods.map((m) => (
        <MethodChip key={m} method={m} />
      ))}
      <code>{entry.route}</code>
      {entry.desc && <span className="api-endpoint__desc">{entry.desc}</span>}
    </div>
  );
}

/**
 * Tarjeta de una API: cabecera (nombre + badges de la fila de servicio) y dos
 * columnas — rol a la izquierda, endpoints a la derecha. El color de la API
 * viaja en `--api-color` para que el CSS lo consuma.
 */
export default function ApiCard({ card, index }: { card: ApiCardData; index: number }) {
  const color = API_COLORS[index % API_COLORS.length];
  return (
    <article
      className="api-card"
      data-api={card.name}
      style={{ "--api-color": color } as CSSProperties}
    >
      <header className="api-card__head">
        <h3>{card.name}</h3>
        {card.badges.length > 0 && (
          <ul className="api-card__badges">
            {card.badges.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        )}
      </header>
      <div className="api-card__cols">
        {card.rol && (
          <div className="api-card__rol">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{card.rol}</ReactMarkdown>
          </div>
        )}
        <div className="api-card__endpoints">
          {card.groups.length
            ? card.groups.map((g) => (
                <Fragment key={g}>
                  <h4 className="api-card__resource">{g}</h4>
                  {card.entries
                    .filter((e) => e.group === g)
                    .map((e, i) => (
                      <Endpoint key={i} entry={e} />
                    ))}
                </Fragment>
              ))
            : card.entries.map((e, i) => <Endpoint key={i} entry={e} />)}
        </div>
      </div>
    </article>
  );
}

/** Servicios de apoyo (frontend, kafka, laya…): chips compactos con su color. */
export function SupportList({ support }: { support: SupportService[] }) {
  return (
    <ul className="api-support">
      {support.map((s, i) => (
        <li key={s.name}>
          <span
            className="api-dot"
            style={{ "--api-dot": API_COLORS[i % API_COLORS.length] } as CSSProperties}
          />
          <span className="api-support__name">{s.name}</span>
          {s.badges.length > 0 && <span className="api-support__meta">{s.badges.join(" · ")}</span>}
        </li>
      ))}
    </ul>
  );
}