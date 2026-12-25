import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext";

type Props = { code: string };

/** Lee un token CSS del documento con fallback hex (los tokens viven en tokens.css). */
function token(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export default function Mermaid({ code }: Props) {
  const { t } = useLanguage();
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const idRef = useRef(`mermaid-${Math.random().toString(36).slice(2)}`);

  useEffect(() => {
    let cancelled = false;
    setSvg(null);
    setFailed(false);

    void (async () => {
      try {
        // import dinámico: mermaid solo se descarga si de verdad hay un bloque mermaid
        const { default: mermaid } = await import("mermaid");
        mermaid.initialize({
          startOnLoad: false,
          theme: "base",
          themeVariables: {
            primaryColor: token("--void", "#0a0a0a"), // fondo de nodo
            primaryBorderColor: token("--space", "#5a2bff"), // borde
            primaryTextColor: token("--ink", "#ffffff"), // texto
            lineColor: token("--lilac", "#c9a6ff"), // aristas
            fontFamily: token("--font-hand", token("--font-pixel", "monospace")),
          },
        });
        const { svg: rendered } = await mermaid.render(idRef.current, code);
        if (!cancelled) setSvg(rendered);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code]);

  if (failed) {
    // Degrada sin error: el código fuente queda legible en un bloque de código.
    return <pre className="case-study__code">{code}</pre>;
  }

  if (svg === null) {
    return <p className="case-study__diagram-loading">{t.detail.diagramLoading}</p>;
  }

  return <div className="case-study__diagram" dangerouslySetInnerHTML={{ __html: svg }} />;
}
