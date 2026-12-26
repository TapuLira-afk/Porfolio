import { useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext";

type Props = {
  prettyName: string;
  enlacePage?: string | null;
  desplegado: boolean;
};

/**
 * Marco de la demo del proyecto: pantalla con carga bajo demanda (botón →
 * iframe). Sin despliegue no se pinta nada. El estado de carga vive aquí;
 * ProjectPage la remontará con `key={slug}` para que cada ficha arranque sin
 * cargar.
 */
export default function DemoFrame({ prettyName, enlacePage, desplegado }: Props) {
  const { t } = useLanguage();
  const [carga, setCarga] = useState(false);

  if (!desplegado) return null;

  return (
    <figure className="project-frame">
      <div className="project-screen" role="region" aria-label={t.detail.demoAria(prettyName)}>
        {enlacePage ? (
          carga ? (
            <iframe src={enlacePage} title={prettyName} />
          ) : (
            <div className="demo-shot">
              <button type="button" className="project-demo-load" onClick={() => setCarga(true)}>
                {t.detail.loadDemo}
              </button>
            </div>
          )
        ) : (
          <span>{t.detail.noDemo}</span>
        )}
      </div>
    </figure>
  );
}
