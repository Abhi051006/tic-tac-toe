"use client";

import { useState } from "react";
import { MessageSquare, Smile, X } from "lucide-react";
import { QuickReaction } from "@/types/app";

interface QuickChatBarProps {
  onSendReaction: (reaction: { emoji?: string; text?: string }) => void;
  disabled?: boolean;
}

const EMOJIS = ["👏", "🔥", "🤔", "😅", "👑", "⚔️", "❤️", "💀"];
const PHRASES = [
  "Good luck! 🍀",
  "Nice move! 🎯",
  "Well played! 👏",
  "Thinking... 🤔",
  "Oops! 😅",
  "Rematch? ⚔️",
];

export function QuickChatBar({ onSendReaction, disabled = false }: QuickChatBarProps) {
  const [open, setOpen] = useState(false);

  function handleEmoji(emoji: string) {
    if (disabled) return;
    onSendReaction({ emoji });
  }

  function handlePhrase(phrase: string) {
    if (disabled) return;
    onSendReaction({ text: phrase });
    setOpen(false);
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        {/* Quick Emoji Strip */}
        <div className="flex items-center gap-1 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-1 shadow-sm">
          {EMOJIS.slice(0, 5).map((emoji) => (
            <button
              key={emoji}
              type="button"
              disabled={disabled}
              onClick={() => handleEmoji(emoji)}
              className="grid h-9 w-9 place-items-center rounded-xl text-lg transition hover:scale-125 hover:bg-[var(--canvas-soft)] active:scale-95 disabled:opacity-50"
              title={`Send ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>

        {/* Phrases drawer toggle */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          className="flex h-11 items-center gap-1.5 rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-3 text-xs font-bold text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] shadow-sm disabled:opacity-50"
        >
          <MessageSquare size={15} />
          <span className="hidden sm:inline">Quick Chat</span>
        </button>
      </div>

      {/* Popover for more emojis & phrases */}
      {open && (
        <div className="absolute bottom-full left-0 z-30 mb-2 w-72 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-2 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
            <span className="flex items-center gap-1.5">
              <Smile size={14} /> Reactions & Chat
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <X size={14} />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-1">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  handleEmoji(emoji);
                  setOpen(false);
                }}
                className="grid h-10 place-items-center rounded-xl text-xl transition hover:bg-[var(--canvas-soft)] hover:scale-125"
              >
                {emoji}
              </button>
            ))}
          </div>

          <div className="mt-3 border-t border-[var(--line)] pt-3 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Quick Phrases
            </p>
            <div className="grid gap-1">
              {PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => handlePhrase(phrase)}
                  className="rounded-lg px-2.5 py-1.5 text-left text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                >
                  {phrase}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function FloatingReactionBubble({ reaction }: { reaction: QuickReaction | null }) {
  if (!reaction) return null;

  return (
    <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 z-20 animate-bounce">
      <div className="flex items-center gap-1.5 rounded-full border-2 border-[var(--accent)] bg-[var(--panel)] px-3 py-1 shadow-lg shadow-sky-950/15">
        {reaction.emoji && <span className="text-xl">{reaction.emoji}</span>}
        {reaction.text && (
          <span className="text-xs font-black text-[var(--ink)] whitespace-nowrap">
            {reaction.text}
          </span>
        )}
      </div>
    </div>
  );
}
