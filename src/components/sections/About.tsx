import useTypewriter from "../../hooks/useTypewriter";
import { profile } from "../../data/profile";
import DialogBox from "../ui/DialogBox";
import HoloCard from "../ui/HoloCard";
import StatBar from "../ui/StatBar";
import PixelIcon from "../ui/PixelIcon";
import Portrait from "../ui/Portrait";
import { useLanguage } from "../../i18n/LanguageContext";

export default function About() {
  const { t } = useLanguage();
  const { shown, done } = useTypewriter(t.intro);
  return (
    <>
      <DialogBox label={profile.short} className="is-void">
        <p className="dialog-text about-intro">
          <span>{t.intro}</span>
          <span aria-hidden="true">
            {shown}
            {!done && <span className="caret" />}
          </span>
        </p>
        {t.about.lines.map((line) => (
          <p className="dialog-text" key={line}>
            {line}
          </p>
        ))}
      </DialogBox>

      {/* Holo Card con los ajustes del demo enlazado: sin cuerpo de foil
          (intensity=0), esquinas rectas (radius=0) como la tarjeta pixel,
          y el destello cálido al máximo (glare=1) en vez de confeti
          arcoíris. La sombra se mueve sola con el giro (HoloCard). */}
      <HoloCard className="party-card" intensity={0} glare={1} radius={0}>
        <div className="party-header">
          <span>LVL. DAW2</span>
          <span className="party-hearts" aria-hidden="true">
            <PixelIcon name="heart" />
            <PixelIcon name="heart" />
            <PixelIcon name="heart" />
          </span>
        </div>
        <Portrait label={t.about.portrait} />
        <div className="party-stats">
          <StatBar kind="hp" value={99} max={99} label={t.about.motivation} />
          <StatBar kind="juice" value={37} max={50} label={t.about.coffee} />
          <p className="party-legend">
            <span className="legend-item legend-hp">
              <PixelIcon name="heart" />
              {t.about.motivation}
            </span>
            <span className="legend-item legend-juice">
              <PixelIcon name="coffee" />
              {t.about.coffee}
            </span>
          </p>
        </div>
      </HoloCard>
    </>
  );
}
