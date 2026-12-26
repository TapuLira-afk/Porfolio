import { useEffect, useState } from "react";
import type { ComponentType } from "react";

import type { Graph, IsoPlanProps } from "isoplan";
import "isoplan/styles.css";

import { useLanguage } from "../../i18n/LanguageContext";

type IsoModule = {
  IsoPlan: ComponentType<IsoPlanProps>;
  DEFAULT_LABELS: NonNullable<IsoPlanProps["labels"]>;
};

type Props = { graph: Graph };

/**
 * Isograma isométrico (isoplan): el componente vive en un chunk diferido —
 * `import("isoplan")` sólo dentro del efecto, sin imports de runtime desde el
 * paquete — así el diagrama no pesa en la ficha hasta que se monta.
 */
export default function Isoplan({ graph }: Props) {
  const { t } = useLanguage();
  const [mod, setMod] = useState<IsoModule | null>(null);

  useEffect(() => {
    let alive = true;
    void import("isoplan").then((loaded) => {
      if (alive) setMod(loaded as unknown as IsoModule);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!mod) {
    return <p className="case-study__diagram-status">{t.detail.diagramLoading}</p>;
  }

  const { IsoPlan, DEFAULT_LABELS } = mod;
  // Nombres de las áreas implícitas (nodos sin zona): traducidos, no el
  // inglés de DEFAULT_LABELS ("external services" se colaba en la ficha ES).
  const labels = {
    ...DEFAULT_LABELS,
    user: t.detail.isoAreaUser,
    external: t.detail.isoAreaExternal,
    repo: t.detail.isoAreaRepo,
  };
  const copy = {
    hint: t.detail.isoHint,
    out: t.detail.isoOut,
    in: t.detail.isoIn,
    number: t.detail.isoNumber,
    pieces: t.detail.isoPieces,
    links: t.detail.isoLinks,
    areas: t.detail.isoAreas,
    expand: t.detail.isoExpand,
    close: t.detail.isoClose,
  };

  return (
    <IsoPlan
      graph={graph}
      theme="neon"
      labels={labels}
      copy={copy}
      className="case-study__isoplan"
      title={t.detail.isoTitle}
    />
  );
}
