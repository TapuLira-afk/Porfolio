import { useEffect, useState } from "react"
import { useLanguage } from "../../i18n/LanguageContext"
import {
  scoreBand,
  type LighthouseScoreKey,
  type LighthouseScoresData,
} from "../../utils/lighthouse"

export default function LighthouseScores() {
  const { t } = useLanguage()
  const [data, setData] = useState<LighthouseScoresData | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await fetch(
          `${import.meta.env.BASE_URL}lighthouse-scores.json`,
        )
        if (!res.ok) return
        const json = (await res.json()) as LighthouseScoresData
        if (!cancelled) setData(json)
      } catch {
        // sin puntuaciones: el footer queda intacto
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  if (!data) return null

  const categories: { key: LighthouseScoreKey; label: string }[] = [
    { key: "performance", label: t.lighthouse.performance },
    { key: "accessibility", label: t.lighthouse.accessibility },
    { key: "bestPractices", label: t.lighthouse.bestPractices },
    { key: "seo", label: t.lighthouse.seo },
  ]

  return (
    <section className="lighthouse" aria-label={t.lighthouse.title}>
      <p className="lighthouse-title">{t.lighthouse.title}</p>
      <ul className="lighthouse-rings">
        {categories.map(({ key, label }) => {
          const score = data.scores[key]
          const value = Math.round(score * 100)
          const band = scoreBand(score)
          const ring = (
            <>
              <svg
                className="lh-ring-svg"
                viewBox="0 0 40 40"
                aria-hidden="true"
              >
                <circle
                  className="lh-ring-track"
                  cx="20"
                  cy="20"
                  r="16"
                  pathLength={100}
                />
                <circle
                  className="lh-ring-arc"
                  cx="20"
                  cy="20"
                  r="16"
                  pathLength={100}
                  strokeDasharray={`${value} 100`}
                />
              </svg>
              <span className="lh-ring-number">{value}</span>
            </>
          )
          const ariaLabel = `${label}: ${value}/100`
          return (
            <li key={key} className={`lighthouse-item lh-ring--${band}`}>
              {data.reportUrl ? (
                <a
                  className="lh-ring"
                  href={data.reportUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${ariaLabel} — informe completo`}
                >
                  {ring}
                </a>
              ) : (
                <span className="lh-ring" role="img" aria-label={ariaLabel}>
                  {ring}
                </span>
              )}
              <span className="lh-ring-label">{label}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
