"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Filter, Play, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useAppData } from "@/components/providers/app-data-provider";
import { Board, createBoard, placeSymbol } from "@/game/engine/board";
import { formatDate, formatDuration } from "@/lib/utils";
import { GameRecord } from "@/types/app";
import { PageHeader } from "./shared";

type ResultFilter = "all" | "win" | "loss" | "draw";
type ModeFilter = "all" | "ai" | "pass_and_play";

export function HistoryPanel() {
  const { games, clearHistory } = useAppData();
  const [mode, setMode] = useState<ModeFilter>("all");
  const [result, setResult] = useState<ResultFilter>("all");
  const [selected, setSelected] = useState<GameRecord | null>(null);
  const filtered = games.filter((game) => (mode === "all" || game.mode === mode) && (result === "all" || game.result === result));
  function wipeHistory() { if (window.confirm("Clear every locally saved game? This cannot be undone.")) { clearHistory(); toast.success("Local history cleared"); } }
  return <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-10"><PageHeader eyebrow="Match archive" title="Game history" description="Review results and replay any game stored on this device." action={games.length ? <button className="secondary-button text-rose-600" onClick={wipeHistory}><Trash2 size={16} /> Clear history</button> : undefined} /><div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3"><Filter size={17} className="ml-1 text-[var(--muted)]" /><FilterSelect label="Mode" value={mode} onChange={(value) => setMode(value as ModeFilter)} options={[["all", "All modes"], ["ai", "Versus AI"], ["pass_and_play", "Pass & Play"]]} /><FilterSelect label="Result" value={result} onChange={(value) => setResult(value as ResultFilter)} options={[["all", "All results"], ["win", "Wins"], ["loss", "Losses"], ["draw", "Draws"]]} /></div>{filtered.length ? <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)]"><div className="hidden grid-cols-[1.2fr_1fr_.8fr_.8fr_110px] gap-4 border-b border-[var(--line)] px-5 py-3 text-xs font-extrabold uppercase tracking-[.12em] text-[var(--muted)] md:grid"><span>Match</span><span>When</span><span>Result</span><span>Details</span><span /></div>{filtered.map((game) => <article key={game.id} className="grid gap-3 border-b border-[var(--line)] px-5 py-4 last:border-b-0 md:grid-cols-[1.2fr_1fr_.8fr_.8fr_110px] md:items-center md:gap-4"><div><p className="font-bold">{game.mode === "ai" ? `${game.difficulty} AI` : "Pass & Play"}</p><p className="mt-1 text-sm text-[var(--muted)]">vs {game.opponent}</p></div><p className="text-sm text-[var(--muted)]">{formatDate(game.createdAt)}</p><ResultBadge result={game.result} /><p className="text-sm text-[var(--muted)]">{formatDuration(game.duration)} · {game.moveCount} moves</p><button className="secondary-button min-h-9 justify-center px-3 py-1.5" onClick={() => setSelected(game)}><Play size={15} /> Replay</button></article>)}</div> : <div className="game-surface grid min-h-64 place-items-center p-7 text-center"><div><h2 className="font-display text-2xl font-black">No games found.</h2><p className="mt-2 text-[var(--muted)]">Try changing your filters, or start your first game.</p></div></div>}{selected && <ReplayDialog game={selected} close={() => setSelected(null)} />}</section>;
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) { return <label className="flex items-center gap-2 text-sm font-bold text-[var(--muted)]"><span className="sr-only">{label}</span><select className="rounded-lg border border-[var(--line)] bg-[var(--canvas-soft)] px-3 py-2 text-[var(--ink)] outline-none" value={value} onChange={(event) => onChange(event.target.value)}>{options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}</select></label>; }
function ResultBadge({ result }: { result: GameRecord["result"] }) { const styles = { win: "bg-emerald-100 text-emerald-700", loss: "bg-rose-100 text-rose-700", draw: "bg-amber-100 text-amber-700" }; return <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide ${styles[result]}`}>{result}</span>; }

function ReplayDialog({ game, close }: { game: GameRecord; close: () => void }) {
  const [moveIndex, setMoveIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { if (!playing || moveIndex >= game.moves.length) return; const timer = window.setTimeout(() => setMoveIndex((value) => value + 1), 650); return () => window.clearTimeout(timer); }, [game.moves.length, moveIndex, playing]);
  useEffect(() => { if (moveIndex >= game.moves.length) setPlaying(false); }, [game.moves.length, moveIndex]);
  let board: Board = createBoard();
  game.moves.slice(0, moveIndex).forEach((move) => { board = placeSymbol(board, move.position, move.player); });
  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Game replay"><section className="result-card w-full max-w-md p-6"><div className="flex items-start justify-between"><div><p className="eyebrow">Move replay</p><h2 className="mt-1 font-display text-3xl font-black">{game.mode === "ai" ? `${game.difficulty} AI` : "Pass & Play"}</h2></div><button className="icon-button" onClick={close} aria-label="Close replay"><X size={18} /></button></div><div className="board-frame mt-6"><div className="game-board">{board.map((cell, index) => <div key={index} className="board-cell"><span className={`game-symbol ${cell === "X" ? "symbol-x" : "symbol-o"}`}>{cell}</span></div>)}</div></div><div className="mt-6 flex items-center justify-between"><button className="icon-button" onClick={() => setMoveIndex((value) => Math.max(0, value - 1))} disabled={moveIndex === 0} aria-label="Previous move"><ChevronLeft /></button><button className="primary-button" onClick={() => setPlaying((value) => !value)}>{playing ? "Pause" : "Play"}</button><button className="icon-button" onClick={() => setMoveIndex((value) => Math.min(game.moves.length, value + 1))} disabled={moveIndex === game.moves.length} aria-label="Next move"><ChevronRight /></button></div><p className="mt-4 text-center text-sm font-bold text-[var(--muted)]">Move {moveIndex} of {game.moves.length}</p></section></div>;
}
