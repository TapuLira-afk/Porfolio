import gifUrl from "../../assets/chico-tecleando.webp";
import { profile } from "../../data/profile";
import DialogBox from "../ui/DialogBox";
import PixelIcon from "../ui/PixelIcon";
import PixelHand from "../ui/PixelHand";
import { useLanguage } from "../../i18n/LanguageContext";

export default function Contact() {
  const { t } = useLanguage();
  return (
    <section id="contacto" className="scene">
      <div className="shell">
        <h2 className="scene-title">{`{ ${t.contact.title} }`}</h2>
        <DialogBox label={profile.short}>
          <img
            className="contact-gif"
            src={gifUrl}
            alt=""
            aria-hidden="true"
            width={434}
            height={389}
            decoding="async"
          />
          <div className="contact-body">
            <p className="dialog-text">{t.contact.text}</p>
            <ul className="menu-list">
              <li>
                <a href={`mailto:${profile.email}`}>
                  <PixelHand />
                  <PixelIcon name="mail" />
                  {profile.email}
                </a>
              </li>
              <li>
                <a href={profile.github} target="_blank" rel="noreferrer">
                  <PixelHand />
                  <PixelIcon name="github" />
                  GitHub
                </a>
              </li>
              <li>
                <a href={profile.gitlab} target="_blank" rel="noreferrer">
                  <PixelHand />
                  <PixelIcon name="gitlab" />
                  GitLab
                </a>
              </li>
            </ul>
          </div>
        </DialogBox>
      </div>
    </section>
  );
}
