"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Crown, LoaderCircle, Medal, Trophy } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { fetchLeaderboard, LeaderboardEntry } from "@/lib/supabase/game-service";
import { PageHeader } from "./shared";

type Category = "wins" | "win_rate" | "best_streak" | "total_games" | "hard_wins" | "impossible_draws";
const categories: Record<Category, string> = { wins: "Most wins", win_rate: "Highest win rate", best_streak: "Longest streak", total_games: "Most games", hard_wins: "Hard AI wins", impossible_draws: "Impossible draws" };

export function LeaderboardPanel() {
  const { configured, user } = useAuth();
  const [category, setCategory] = useState<Category>("wins");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (!user) { setLoading(false); return; } setLoading(true); fetchLeaderboard().then(setEntries).catch(() => setError("The leaderboard could not be loaded right now.")).finally(() => setLoading(false)); }, [user]);
  const sorted = [...entries].sort((first, second) => Number(second[category]) - Number(first[category]) || second.wins - first.wins);
  return <section className="mx-auto max-w-5xl px-5 py-8 sm:px-8 lg:py-10"><PageHeader eyebrow="Cloud rankings" title="Leaderboard" description="Rankings are calculated from validated, authenticated match data. Guest games never appear here." />{!configured ? <CloudState title="Set up Supabase to unlock rankings." copy="Add the public Supabase URL and anonymous key, then run the included migration." /> : !user ? <CloudState title="Sign in to view the leaderboard." copy="Cloud rankings are intentionally limited to authenticated players and verified game records." /> : loading ? <div className="game-surface grid min-h-72 place-items-center"><LoaderCircle className="animate-spin text-[var(--accent)]" /></div> : error ? <CloudState title="Leaderboard unavailable." copy={error} /> : entries.length === 0 ? <CloudState title="No verified games yet." copy="Complete a signed-in match to become the first player on the board." /> : <><div className="mb-5 flex flex-wrap gap-2">{(Object.keys(categories) as Category[]).map((item) => <button key={item} className={`rounded-full px-3 py-2 text-sm font-bold transition ${category === item ? "bg-[var(--accent)] text-white" : "border border-[var(--line)] bg-[var(--panel)] text-[var(--muted)]"}`} onClick={() => setCategory(item)}>{categories[item]}</button>)}</div><div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)]">{sorted.map((entry, index) => <article key={entry.username} className="grid grid-cols-[36px_1fr_auto] items-center gap-3 border-b border-[var(--line)] px-4 py-4 last:border-b-0 sm:px-6"><Rank rank={index + 1} /><div><p className="font-bold">{entry.display_name}</p><p className="text-sm text-[var(--muted)]">@{entry.username} · {entry.total_games} games</p></div><strong className="font-display text-xl">{category === "win_rate" ? `${entry[category]}%` : entry[category]}</strong></article>)}</div></>}</section>;
}
function CloudState({ title, copy }: { title: string; copy: string }) { return <div className="game-surface grid min-h-72 place-items-center p-8 text-center"><div><Trophy className="mx-auto text-[var(--accent)]" size={34} /><h2 className="mt-4 font-display text-2xl font-black">{title}</h2><p className="mt-2 max-w-md leading-7 text-[var(--muted)]">{copy}</p><Link href="/auth/login" className="primary-button mt-6">Sign in</Link></div></div>; }
function Rank({ rank }: { rank: number }) { return <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-black ${rank === 1 ? "bg-amber-100 text-amber-700" : rank === 2 ? "bg-slate-100 text-slate-600" : rank === 3 ? "bg-orange-100 text-orange-700" : "bg-[var(--canvas-soft)] text-[var(--muted)]"}`}>{rank === 1 ? <Crown size={17} /> : rank === 2 || rank === 3 ? <Medal size={17} /> : rank}</span>; }
