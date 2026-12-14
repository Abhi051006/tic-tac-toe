"use client";

import { useEffect, useState } from "react";
import { Bot, Compass, ShieldAlert, Sparkles, X } from "lucide-react";
import { OnlinePlayer } from "@/types/app";

interface MatchmakingRadarProps {
  player: OnlinePlayer;
  onCancel: () => void;
  onPlayAiNow: () => void;
  timeoutSeconds?: number;
}

export function MatchmakingRadar({
  player,
  onCancel,
  onPlayAiNow,
  timeoutSeconds = 8,
}: MatchmakingRadarProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const progressPercent = Math.min(100, Math.round((elapsed / timeoutSeconds) * 100));
  const remaining = Math.max(0, timeoutSeconds - elapsed);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--panel)] p-6 text-center sm:p-10 shadow-2xl">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-[var(--accent)]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />

      {/* Cancel button in top right */}
      <button
        onClick={onCancel}
        className="icon-button absolute right-4 top-4 z-10"
        title="Cancel matchmaking"
        aria-label="Cancel matchmaking"
      >
        <X size={18} />
      </button>

      <div className="relative mx-auto max-w-md">
        <span className="eyebrow flex items-center justify-center gap-2">
          <Compass className="animate-spin text-[var(--accent)]" size={16} /> Live Matchmaking
        </span>
        <h2 className="mt-2 font-display text-3xl font-black sm:text-4xl">
          Searching for Opponent
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Finding an online player for a quick duel...
        </p>

        {/* Radar Graphic */}
        <div className="relative mx-auto my-8 flex h-60 w-60 items-center justify-center">
          {/* Outer Pulsing Rings */}
          <div className="absolute inset-0 animate-ping rounded-full border border-[var(--accent)]/30 duration-1000" />
          <div className="absolute inset-4 rounded-full border-2 border-dashed border-[var(--accent)]/40" />
          <div className="absolute inset-12 rounded-full border border-[var(--line)] bg-[var(--canvas-soft)]/50" />
          <div className="absolute inset-20 rounded-full border border-[var(--accent)]/50 bg-[var(--panel)] shadow-inner" />

          {/* Rotating Radar Sweep */}
          <div className="pointer-events-none absolute inset-0 animate-[spin_3s_linear_infinite]">
            <div className="h-1/2 w-1/2 rounded-tl-full bg-gradient-to-br from-[var(--accent)]/35 to-transparent" />
          </div>

          {/* Center Player Avatar */}
          <div className="relative z-10 flex flex-col items-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[var(--accent)] text-2xl font-black text-white shadow-lg shadow-sky-950/20">
              {player.avatar.slice(0, 1).toUpperCase()}
            </div>
            <span className="mt-1 max-w-[100px] truncate text-xs font-black text-[var(--ink)]">
              {player.displayName}
            </span>
          </div>

          {/* Random Radar Blips */}
          <div className="absolute left-8 top-12 h-2.5 w-2.5 animate-pulse rounded-full bg-amber-400 shadow-sm" />
          <div className="absolute bottom-10 right-10 h-2 w-2 animate-ping rounded-full bg-[var(--accent)]" />
        </div>

        {/* Search Timer & AI Fallback Progress */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--canvas-soft)] p-4">
          <div className="flex items-center justify-between text-xs font-bold text-[var(--muted)]">
            <span>Searching time: 00:{elapsed < 10 ? `0${elapsed}` : elapsed}</span>
            <span>AI engine fallback in: {remaining}s</span>
          </div>

          {/* Progress Bar */}
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--panel)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-amber-400 transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <p className="mt-3 text-xs text-[var(--muted)]">
            If no online players are available, you will automatically be paired with our Minimax AI engine.
          </p>
        </div>

        {/* Instant AI Fallback Button */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={onPlayAiNow}
            className="primary-button justify-center bg-gradient-to-r from-[var(--accent)] to-teal-700 py-3"
          >
            <Bot size={18} /> Play with AI Now
          </button>
          <button onClick={onCancel} className="secondary-button justify-center py-3">
            Cancel Search
          </button>
        </div>
      </div>
    </div>
  );
}
