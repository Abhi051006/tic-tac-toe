import { AchievementDefinition, GameRecord, PlayerStats } from "@/types/app";

export function calculateStats(games: GameRecord[]): PlayerStats {
  const newestFirst = [...games].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const wins = games.filter((game) => game.result === "win").length;
  const losses = games.filter((game) => game.result === "loss").length;
  const draws = games.filter((game) => game.result === "draw").length;
  let currentStreak = 0;
  for (const game of newestFirst) {
    if (game.result !== "win") break;
    currentStreak += 1;
  }

  let bestStreak = 0;
  let runningStreak = 0;
  for (const game of [...games].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())) {
    runningStreak = game.result === "win" ? runningStreak + 1 : 0;
    bestStreak = Math.max(bestStreak, runningStreak);
  }

  return {
    totalGames: games.length,
    wins,
    losses,
    draws,
    winRate: games.length ? Math.round((wins / games.length) * 100) : 0,
    currentStreak,
    bestStreak,
  };
}

export const achievements: AchievementDefinition[] = [
  { id: "first-game", name: "First Move", description: "Play your first game.", icon: "Flag", target: 1, getProgress: (games) => games.length },
  { id: "first-win", name: "First Victory", description: "Win your first game.", icon: "Trophy", target: 1, getProgress: (_games, stats) => stats.wins },
  { id: "streak-5", name: "Winning Streak", description: "Win 5 games in a row.", icon: "Flame", target: 5, getProgress: (_games, stats) => stats.bestStreak },
  { id: "streak-10", name: "Dominator", description: "Win 10 games in a row.", icon: "Crown", target: 10, getProgress: (_games, stats) => stats.bestStreak },
  { id: "easy-10", name: "Beginner Crusher", description: "Win 10 Easy AI games.", icon: "Zap", target: 10, getProgress: (games) => games.filter((game) => game.mode === "ai" && game.difficulty === "easy" && game.result === "win").length },
  { id: "medium-10", name: "AI Challenger", description: "Win 10 Medium AI games.", icon: "Swords", target: 10, getProgress: (games) => games.filter((game) => game.mode === "ai" && game.difficulty === "medium" && game.result === "win").length },
  { id: "hard-10", name: "AI Slayer", description: "Win 10 Hard AI games.", icon: "ShieldCheck", target: 10, getProgress: (games) => games.filter((game) => game.mode === "ai" && game.difficulty === "hard" && game.result === "win").length },
  { id: "machine-draw-10", name: "Impossible Survivor", description: "Draw against Impossible AI 10 times.", icon: "Bot", target: 10, getProgress: (games) => games.filter((game) => game.mode === "ai" && game.difficulty === "impossible" && game.result === "draw").length },
  { id: "draw-10", name: "Draw Master", description: "Earn 10 draws.", icon: "Handshake", target: 10, getProgress: (_games, stats) => stats.draws },
  { id: "pass-25", name: "Multiplayer Champion", description: "Win 25 Pass & Play games as Player 1.", icon: "Users", target: 25, getProgress: (games) => games.filter((game) => game.mode === "pass_and_play" && game.result === "win").length },
];

export function getDifficultyStats(games: GameRecord[]) {
  return (["easy", "medium", "hard", "impossible"] as const)
    .map((difficulty) => ({ difficulty, stats: calculateStats(games.filter((game) => game.difficulty === difficulty)) }));
}
