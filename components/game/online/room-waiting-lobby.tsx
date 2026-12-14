"use client";

import { useState } from "react";
import { Check, Copy, Share2, Users, ArrowRight, ShieldCheck, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { OnlinePlayer, OnlineRoomData } from "@/types/app";
import { formatRoomCode } from "@/lib/realtime/online-service";
import { cn } from "@/lib/utils";

interface RoomWaitingLobbyProps {
  room: OnlineRoomData;
  currentPlayer: OnlinePlayer;
  isHost: boolean;
  countdown: number | null;
  onLeaveRoom: () => void;
  onStartMatch?: () => void;
}

export function RoomWaitingLobby({
  room,
  currentPlayer,
  isHost,
  countdown,
  onLeaveRoom,
  onStartMatch,
}: RoomWaitingLobbyProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const formattedCode = formatRoomCode(room.code);
  const inviteUrl = typeof window !== "undefined" ? `${window.location.origin}/play?room=${room.code}` : "";

  function copyCode() {
    navigator.clipboard.writeText(room.code);
    setCopiedCode(true);
    toast.success(`Room code ${formattedCode} copied!`);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  function copyLink() {
    if (!inviteUrl) return;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    toast.success("Invite link copied to clipboard!");
    setTimeout(() => setCopiedLink(false), 2000);
  }

  async function shareInvite() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "Join my Tic-Tac-Toe Game Room!",
          text: `Play Tic-Tac-Toe with me! Room Code: ${formattedCode}`,
          url: inviteUrl,
        });
      } catch {}
    } else {
      copyLink();
    }
  }

  const bothConnected = Boolean(room.host && room.guest);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--panel)] p-6 sm:p-10 shadow-2xl">
      <div className="mx-auto max-w-xl text-center">
        <span className="eyebrow flex items-center justify-center gap-2">
          <Users size={16} className="text-[var(--accent)]" /> 2-Player Friend Room
        </span>
        <h2 className="mt-2 font-display text-3xl font-black sm:text-4xl">
          {bothConnected ? "Friend Connected!" : "Waiting for Friend"}
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {bothConnected
            ? "Both players are ready. The match will begin shortly."
            : "Share your room code or invite link with your friend to play together."}
        </p>

        {/* Room Code Display Card */}
        <div className="my-7 rounded-2xl border-2 border-dashed border-[var(--accent)]/40 bg-[var(--canvas-soft)] p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
            Room Code
          </p>
          <div className="my-2 select-all font-mono text-3xl font-black tracking-widest text-[var(--accent)] sm:text-4xl">
            {formattedCode}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={copyCode}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-4 py-2 text-xs font-bold text-[var(--ink)] transition hover:border-[var(--accent)] shadow-sm"
            >
              {copiedCode ? <Check size={15} className="text-emerald-500" /> : <Copy size={15} />}
              {copiedCode ? "Copied" : "Copy Code"}
            </button>
            <button
              onClick={copyLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-4 py-2 text-xs font-bold text-[var(--ink)] transition hover:border-[var(--accent)] shadow-sm"
            >
              {copiedLink ? <Check size={15} className="text-emerald-500" /> : <Share2 size={15} />}
              {copiedLink ? "Link Copied" : "Copy Invite Link"}
            </button>
            {typeof navigator !== "undefined" && "share" in navigator && (
              <button
                onClick={shareInvite}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white transition hover:brightness-95 shadow-sm"
              >
                <Share2 size={15} /> Share
              </button>
            )}
          </div>
        </div>

        {/* Player Slots */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Host Slot */}
          <PlayerSlotCard player={room.host} roleLabel="Host" isCurrent={currentPlayer.id === room.host.id} />

          {/* Guest Slot */}
          {room.guest ? (
            <PlayerSlotCard
              player={room.guest}
              roleLabel="Guest"
              isCurrent={currentPlayer.id === room.guest.id}
            />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--line)] bg-[var(--canvas-soft)]/60 p-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--line)] bg-[var(--panel)] text-[var(--muted)] animate-pulse">
                <Users size={24} />
              </div>
              <p className="mt-3 font-display text-base font-black text-[var(--ink)]">
                Waiting for player...
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">Send the code to your friend!</p>
            </div>
          )}
        </div>

        {/* Match Launch Countdown */}
        {countdown !== null && (
          <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
            <p className="font-display text-2xl font-black text-emerald-600 dark:text-emerald-400">
              Match starting in {countdown}...
            </p>
          </div>
        )}

        {/* Action Controls */}
        <div className="mt-8 flex items-center justify-between border-t border-[var(--line)] pt-5">
          <button onClick={onLeaveRoom} className="secondary-button text-xs py-2">
            Leave Room
          </button>
          {bothConnected && isHost && countdown === null && onStartMatch && (
            <button onClick={onStartMatch} className="primary-button text-xs py-2">
              Start Match Now <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PlayerSlotCard({
  player,
  roleLabel,
  isCurrent,
}: {
  player: OnlinePlayer;
  roleLabel: string;
  isCurrent: boolean;
}) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border p-5 text-left transition shadow-sm",
        isCurrent
          ? "border-[var(--accent)] bg-[var(--accent-soft)]/40"
          : "border-[var(--line)] bg-[var(--panel)]"
      )}
    >
      <div className="flex items-center justify-between">
        <span className="rounded-md bg-[var(--panel)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[var(--muted)] border border-[var(--line)]">
          {roleLabel} {isCurrent && "(You)"}
        </span>
        <span
          className={cn(
            "font-display text-xl font-black",
            player.symbol === "X" ? "symbol-x" : "symbol-o"
          )}
        >
          {player.symbol}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--accent)] text-lg font-black text-white shadow-md shadow-sky-950/15">
          {player.avatar.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-black text-[var(--ink)]">
            {player.displayName}
          </p>
          <p className="truncate text-xs font-semibold text-[var(--muted)]">@{player.username}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
        <UserCheck size={14} /> Ready to play
      </div>
    </div>
  );
}
