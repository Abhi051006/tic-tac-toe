"use client";

import { Award, LockKeyhole, Sparkles } from "lucide-react";
import { useAppData } from "@/components/providers/app-data-provider";
import { achievements } from "@/lib/game-data";
import { PageHeader } from "./shared";

export function AchievementsPanel() {
  const { games, stats } = useAppData();
  const unlocked = achievements.filter((achievement) => achievement.getProgress(games, stats) >= achievement.target).length;
  return <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-10"><PageHeader eyebrow="Milestones" title="Achievements" description="Progress updates from your actual match history, online or offline." action={<div className="rounded-xl border border-[var(--line)] bg-[var(--panel)] px-4 py-3 text-sm font-bold"><span className="text-[var(--accent)]">{unlocked}</span> / {achievements.length} unlocked</div>} /><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{achievements.map((achievement) => { const progress = achievement.getProgress(games, stats); const done = progress >= achievement.target; return <article key={achievement.id} className={`relative overflow-hidden rounded-2xl border p-5 ${done ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--line)] bg-[var(--panel)]"}`}><div className="flex items-start justify-between"><div className={`grid h-11 w-11 place-items-center rounded-xl ${done ? "bg-[var(--accent)] text-white" : "bg-[var(--canvas-soft)] text-[var(--muted)]"}`}>{done ? <Award size={21} /> : <LockKeyhole size={19} />}</div>{done && <span className="flex items-center gap-1 text-xs font-extrabold uppercase tracking-[.12em] text-[var(--accent)]"><Sparkles size={13} /> Unlocked</span>}</div><h2 className="mt-5 font-display text-2xl font-black">{achievement.name}</h2><p className="mt-1 min-h-12 text-sm leading-6 text-[var(--muted)]">{achievement.description}</p><div className="mt-5"><div className="mb-2 flex justify-between text-xs font-bold"><span>{Math.min(progress, achievement.target)} / {achievement.target}</span><span>{Math.min(100, Math.round((progress / achievement.target) * 100))}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[var(--canvas-soft)]"><div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${Math.min(100, (progress / achievement.target) * 100)}%` }} /></div></div></article>; })}</div></section>;
}
