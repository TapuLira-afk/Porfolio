export type LighthouseBand = "good" | "warn" | "bad";

export type LighthouseScoreKey = "performance" | "accessibility" | "bestPractices" | "seo";

export interface LighthouseScoresData {
  url: string;
  generatedAt: string;
  reportUrl: string | null;
  scores: Record<LighthouseScoreKey, number>;
}

export function scoreBand(score: number): LighthouseBand {
  if (score >= 0.9) return "good";
  if (score >= 0.5) return "warn";
  return "bad";
}
