import { profile } from "../../data/profile";
import { useLanguage } from "../../i18n/LanguageContext";
import { GithubIcon, GitlabIcon, MailIcon } from "../ui/Icons";
import PixelIcon from "../ui/PixelIcon";
import LighthouseScores from "./LighthouseScores";

const socials = [
  { label: "Email", href: `mailto:${profile.email}`, Icon: MailIcon },
  { label: "GitHub", href: profile.github, Icon: GithubIcon },
  { label: "GitLab", href: profile.gitlab, Icon: GitlabIcon },
];

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="footer">
      <div className="shell footer-box">
        <div className="footer-signature">
          <PixelIcon name="heart" />
          <div>
            <strong>{profile.name}</strong>
            <p>
              © {new Date().getFullYear()} · {t.footer}
            </p>
          </div>
        </div>
        <ul className="footer-links">
          {socials.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                aria-label={s.label}
                target={s.href.startsWith("mailto") ? undefined : "_blank"}
                rel="noreferrer"
              >
                <s.Icon />
                <span>{s.label}</span>
              </a>
            </li>
          ))}
        </ul>
        <LighthouseScores />
      </div>
    </footer>
  );
}
