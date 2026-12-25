import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useLanguage } from "../../i18n/LanguageContext";
import { splitAvisos } from "./parseCaseStudy";
import Mermaid from "./Mermaid";

type Props = { markdown: string };

export default function CaseStudy({ markdown }: Props) {
  const { t } = useLanguage();
  // El H1 inicial lo pinta la propia ficha: fuera del caso de estudio.
  const sinH1 = markdown.replace(/^#\s+[^\n]*\n+/, "");
  const { avisos, body } = splitAvisos(sinH1);

  return (
    <article className="case-study">
      {avisos && (
        <aside className="case-study__avisos">
          <h2>{t.detail.avisos}</h2>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{avisos}</ReactMarkdown>
        </aside>
      )}
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children }) {
            const texto = Array.isArray(children) ? children.join("") : String(children ?? "");
            if (className?.includes("language-mermaid")) {
              return <Mermaid code={texto} />;
            }
            return <code>{children}</code>;
          },
        }}
      >
        {body}
      </ReactMarkdown>
    </article>
  );
}
