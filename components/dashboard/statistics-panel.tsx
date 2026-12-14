"use client";

import { Activity, ChartNoAxesColumnIncreasing, Target, Trophy } from "lucide-react";
import Link from "next/link";
import { useAppData } from "@/components/providers/app-data-provider";
import { getDifficultyStats } from "@/lib/game-data";
import { PageHeader, StatCard } from "./shared";

export function StatisticsPanel() {
  const { games, stats } = useAppData();
  const difficultyStats = getDifficultyStats(games);
  const passAndPlay = games.filter((game) => game.mode === "pass_and_play");
  const p1Wins = passAndPlay.filter((game) => game.result === "win").length;
  const p2Wins = passAndPlay.filter((game) => game.result === "loss").length;

  return <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-10"><PageHeader eyebrow="Performance" title="Your statistics" description="Every number below is calculated from games saved on this device." />
    {games.length === 0 ? <EmptyStats /> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Games played" value={stats.totalGames} detail="Across every mode" /><StatCard label="Win rate" value={`${stats.winRate}%`} detail={`${stats.wins} wins, ${stats.losses} losses`} accent /><StatCard label="Current streak" value={stats.currentStreak} detail={`Best: ${stats.bestStreak} wins`} /><StatCard label="Draws" value={stats.draws} detail="A hard-earned result" /></div>
      <div className="mt-7 grid gap-7 lg:grid-cols-[1.2fr_.8fr]"><section className="game-surface p-6"><div className="flex items-center gap-3"><ChartNoAxesColumnIncreasing className="text-[var(--accent)]" /><div><h2 className="font-display text-2xl font-black">AI record</h2><p className="text-sm text-[var(--muted)]">Wins, losses, and draws by opponent level.</p></div></div><div className="mt-6 space-y-5">{difficultyStats.map(({ difficulty, stats: level }) => <div key={difficulty}><div className="mb-2 flex items-center justify-between text-sm"><span className="font-bold capitalize">{difficulty}</span><span className="font-bold text-[var(--muted)]">{level.totalGames} games · {level.winRate}% win rate</span></div><div className="h-3 overflow-hidden rounded-full bg-[var(--canvas-soft)]"><div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${level.totalGames ? (level.wins / level.totalGames) * 100 : 0}%` }} /></div><p className="mt-2 text-xs text-[var(--muted)]">{level.wins} wins · {level.losses} losses · {level.draws} draws</p></div>)}</div></section>
      <section className="game-surface p-6"><Target className="text-[var(--accent)]" /><h2 className="mt-4 font-display text-2xl font-black">Pass & Play</h2><p className="mt-1 text-sm leading-6 text-[var(--muted)]">Local matches are counted from Player 1&apos;s perspective.</p><div className="mt-6 grid grid-cols-3 gap-2 text-center"><MiniMetric value={passAndPlay.length} label="Games" /><MiniMetric value={p1Wins} label="P1 wins" /><MiniMetric value={p2Wins} label="P2 wins" /></div></section></div>
    </>}</section>;
}

function MiniMetric({ value, label }: { value: number; label: string }) { return <div className="rounded-xl bg-[var(--canvas-soft)] px-2 py-4"><strong className="block font-display text-2xl">{value}</strong><span className="text-xs text-[var(--muted)]">{label}</span></div>; }
function EmptyStats() { return <div className="game-surface grid min-h-72 place-items-center p-8 text-center"><div><Activity className="mx-auto h-9 w-9 text-[var(--accent)]" /><h2 className="mt-4 font-display text-2xl font-black">No games yet.</h2><p className="mt-2 max-w-sm text-[var(--muted)]">Play your first game to start building your statistics.</p><Link href="/play" className="primary-button mt-6"><Trophy size={17} /> Play now</Link></div></div>; }
