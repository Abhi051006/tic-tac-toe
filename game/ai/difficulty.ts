export const AI_DIFFICULTIES = ["easy", "medium", "hard", "impossible"] as const;

export type AIDifficulty = (typeof AI_DIFFICULTIES)[number];

export const difficultyDetails: Record<AIDifficulty, { name: string; personality: string; description: string }> = {
  easy: { name: "Easy", personality: "Rookie", description: "Relaxed and unpredictable." },
  medium: { name: "Medium", personality: "Strategist", description: "Sees the obvious tactical plays." },
  hard: { name: "Hard", personality: "Mastermind", description: "Strong positional play with rare imperfections." },
  impossible: { name: "Impossible", personality: "The Machine", description: "Optimal play. A draw is the best result." },
};
