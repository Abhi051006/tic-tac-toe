"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bot, Clock3, Compass, Copy, Handshake, LogOut, Plus, RotateCcw, ShieldCheck, Sparkles, Trophy, Users } from "lucide-react";
import { toast } from "sonner";
import { useAppData } from "@/components/providers/app-data-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { PlayerSymbol, otherPlayer } from "@/game/engine/board";
import { GameState, createGameState, playMove } from "@/game/engine/game-state";
import { playSound } from "@/lib/sound";
import { cn, formatDuration } from "@/lib/utils";
import { OnlinePlayer, OnlineRoomData, QuickReaction, GameRecord } from "@/types/app";
import { MatchmakingRadar } from "./matchmaking-radar";
import { QuickChatBar, FloatingReactionBubble } from "./quick-chat-bar";
import { RoomWaitingLobby } from "./room-waiting-lobby";
import {
  MatchmakingService,
  OnlineRoomChannel,
  createOnlineRoom,
  formatRoomCode,
  joinOnlineRoom,
  normalizeRoomCode,
} from "@/lib/realtime/online-service";

interface OnlineMultiplayerProps {
  onFallbackToAi: (startingPlayer?: PlayerSymbol) => void;
  initialRoomCode?: string | null;
}

type OnlineView = "lobby" | "matchmaking" | "waiting" | "game";

const cellNames = [
  "Top-left", "Top-centre", "Top-right",
  "Middle-left", "Centre", "Middle-right",
  "Bottom-left", "Bottom-centre", "Bottom-right"
];

export function OnlineMultiplayer({ onFallbackToAi, initialRoomCode }: OnlineMultiplayerProps) {
  const { profile, settings, stats, addGame } = useAppData();
  const { user } = useAuth();

  const [view, setView] = useState<OnlineView>("lobby");
  const [joinCodeInput, setJoinCodeInput] = useState(initialRoomCode ? formatRoomCode(initialRoomCode) : "");
  const [currentRoom, setCurrentRoom] = useState<OnlineRoomData | null>(null);
  const [channel, setChannel] = useState<OnlineRoomChannel | null>(null);

  const [countdown, setCountdown] = useState<number | null>(null);
  const [game, setGame] = useState<GameState>(() => createGameState("X"));
  const [seconds, setSeconds] = useState(0);

  // Rematch state
  const [rematchRequestedBy, setRematchRequestedBy] = useState<string | null>(null);

  // Quick Chat Reactions
  const [localReaction, setLocalReaction] = useState<QuickReaction | null>(null);
  const [opponentReaction, setOpponentReaction] = useState<QuickReaction | null>(null);

  const movesRef = useRef<{ player: PlayerSymbol; position: number; moveNumber: number }[]>([]);

  // Construct current player profile
  const localPlayer: OnlinePlayer = {
    id: user?.id ?? `guest_${profile.username}`,
    username: user ? (user.user_metadata?.username ?? profile.username) : profile.username,
    displayName: user ? (user.user_metadata?.display_name ?? profile.displayName) : profile.displayName,
    avatar: profile.avatar || "P",
    symbol: "X",
    isHost: true,
    streak: stats.currentStreak,
  };

  const autoJoinedRef = useRef(false);
  const handleJoinRoomRef = useRef<(code: string) => void>(() => {});

  // Turn duration timer
  useEffect(() => {
    if (view !== "game" || game.outcome) return;
    const timer = window.setInterval(() => setSeconds((v) => v + 1), 1000);
    return () => window.clearInterval(timer);
  }, [view, game.outcome]);

  // Handle direct join code from URL param
  useEffect(() => {
    if (initialRoomCode && !autoJoinedRef.current) {
      autoJoinedRef.current = true;
      handleJoinRoomRef.current(initialRoomCode);
    }
  }, [initialRoomCode]);

  // Clean up channel on unmount
  useEffect(() => {
    return () => {
      channel?.close();
    };
  }, [channel]);

  // Subscribe to channel events
  function setupChannelSubscription(roomChan: OnlineRoomChannel, player: OnlinePlayer) {
    roomChan.subscribe((event) => {
      switch (event.type) {
        case "player_joined": {
          setCurrentRoom((prev) => {
            if (!prev) return prev;
            const updated = { ...prev, guest: event.player, status: "starting" as const };
            return updated;
          });
          toast.info(`${event.player.displayName} joined the room!`);
          startCountdown(roomChan);
          break;
        }

        case "move": {
          setGame((current) => {
            if (current.outcome || current.board[event.position]) return current;
            const next = playMove(current, event.position);
            movesRef.current.push({
              player: event.player,
              position: event.position,
              moveNumber: movesRef.current.length + 1,
            });
            playSound("move", settings.soundEnabled, settings.soundVolume);
            return next;
          });
          break;
        }

        case "reaction": {
          setOpponentReaction(event.reaction);
          playSound("move", settings.soundEnabled, settings.soundVolume);
          setTimeout(() => setOpponentReaction(null), 3500);
          break;
        }

        case "rematch_request": {
          setRematchRequestedBy(event.fromPlayerId);
          toast.info("Opponent requested a rematch!");
          break;
        }

        case "rematch_accept": {
          setRematchRequestedBy(null);
          toast.success("Rematch accepted! Starting new game.");
          resetForNewGame(event.startingPlayer);
          break;
        }

        case "player_left": {
          toast.error("Opponent left the room.");
          break;
        }
      }
    });
  }

  function startCountdown(roomChan: OnlineRoomChannel) {
    let count = 3;
    setCountdown(count);
    const interval = window.setInterval(() => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
      } else {
        window.clearInterval(interval);
        setCountdown(null);
        setView("game");
        setGame(createGameState("X"));
        movesRef.current = [];
        setSeconds(0);
      }
    }, 1000);
  }

  function resetForNewGame(startingPlayer: PlayerSymbol) {
    setGame(createGameState(startingPlayer));
    movesRef.current = [];
    setSeconds(0);
    setRematchRequestedBy(null);
  }

  // --- ACTIONS ---

  function handleCreateRoom(preferredSymbol: PlayerSymbol = "X") {
    const host = { ...localPlayer, symbol: preferredSymbol, isHost: true };
    const room = createOnlineRoom(host, "X");
    const roomChan = new OnlineRoomChannel(room.code);

    setChannel(roomChan);
    setCurrentRoom(room);
    setupChannelSubscription(roomChan, host);
    setView("waiting");
    toast.success(`Room created! Share code: ${formatRoomCode(room.code)}`);
  }

  function handleJoinRoom(codeToJoin: string) {
    const normalized = normalizeRoomCode(codeToJoin);
    if (!normalized || normalized.length < 3) {
      toast.error("Please enter a valid room code.");
      return;
    }

    const guest = { ...localPlayer, symbol: "O" as PlayerSymbol, isHost: false };
    const result = joinOnlineRoom(normalized, guest);

    if (result.error || !result.room) {
      toast.error(result.error ?? "Could not find room.");
      return;
    }

    const roomChan = new OnlineRoomChannel(normalized);
    setChannel(roomChan);
    setCurrentRoom(result.room);
    setupChannelSubscription(roomChan, guest);

    // Broadcast join to host
    roomChan.broadcast({ type: "player_joined", player: guest });

    setView("waiting");
    toast.success("Joined room! Connecting with host...");
    startCountdown(roomChan);
  }
  handleJoinRoomRef.current = handleJoinRoom;

  function handleStartMatchmaking() {
    setView("matchmaking");
    const cleanup = MatchmakingService.findMatch(
      localPlayer,
      (matchedRoom, opponent) => {
        toast.success(`Found opponent: ${opponent.displayName}!`);
        const roomChan = new OnlineRoomChannel(matchedRoom.code);
        setChannel(roomChan);
        setCurrentRoom(matchedRoom);
        setupChannelSubscription(roomChan, localPlayer);
        startCountdown(roomChan);
      },
      () => {
        toast.info("No online players found right now. Connecting you to AI Engine...");
        onFallbackToAi(localPlayer.symbol);
      },
      8 // 8 seconds search threshold
    );

    // Store cancel cleanup in ref if needed
  }

  function handleCellClick(position: number) {
    if (!currentRoom || view !== "game" || game.outcome || game.board[position]) return;

    // Determine current player's assigned symbol
    const mySymbol = currentRoom.host.id === localPlayer.id ? currentRoom.host.symbol : currentRoom.guest?.symbol;

    if (game.currentPlayer !== mySymbol) {
      toast.error("It's not your turn!");
      return;
    }

    // Play move locally
    const nextGame = playMove(game, position);
    setGame(nextGame);
    movesRef.current.push({
      player: mySymbol,
      position,
      moveNumber: movesRef.current.length + 1,
    });
    playSound("move", settings.soundEnabled, settings.soundVolume);

    // Broadcast move to remote player
    channel?.broadcast({
      type: "move",
      position,
      player: mySymbol,
    });

    // Handle end of game
    if (nextGame.outcome) {
      const isWinner = nextGame.outcome === mySymbol;
      playSound(isWinner ? "win" : nextGame.outcome === "draw" ? "draw" : "loss", settings.soundEnabled, settings.soundVolume);

      const opponentName = currentRoom.host.id === localPlayer.id
        ? (currentRoom.guest?.displayName ?? "Opponent")
        : currentRoom.host.displayName;

      const record: GameRecord = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        mode: "online",
        opponent: opponentName,
        difficulty: null,
        result: nextGame.outcome === "draw" ? "draw" : isWinner ? "win" : "loss",
        winner: nextGame.outcome === "draw" ? null : nextGame.outcome,
        startingPlayer: "X",
        playerSymbol: mySymbol,
        duration: seconds,
        moveCount: nextGame.moveCount,
        moves: movesRef.current,
      };

      addGame(record);
    }
  }

  function handleSendReaction(reaction: { emoji?: string; text?: string }) {
    const quickReaction: QuickReaction = {
      id: crypto.randomUUID(),
      senderId: localPlayer.id,
      emoji: reaction.emoji,
      text: reaction.text,
      timestamp: Date.now(),
    };

    setLocalReaction(quickReaction);
    setTimeout(() => setLocalReaction(null), 3500);

    channel?.broadcast({
      type: "reaction",
      reaction: quickReaction,
    });
  }

  function handleRequestRematch() {
    if (!channel || !currentRoom) return;
    toast.info("Rematch request sent!");
    channel.broadcast({
      type: "rematch_request",
      fromPlayerId: localPlayer.id,
    });
  }

  function handleAcceptRematch() {
    if (!channel || !currentRoom) return;
    // Swap starting player
    const nextStart = otherPlayer(game.currentPlayer);
    channel.broadcast({
      type: "rematch_accept",
      startingPlayer: nextStart,
    });
    resetForNewGame(nextStart);
    toast.success("Rematch starting!");
  }

  function handleLeave() {
    channel?.broadcast({ type: "player_left", playerId: localPlayer.id });
    channel?.close();
    setChannel(null);
    setCurrentRoom(null);
    setView("lobby");
    setCountdown(null);
    setRematchRequestedBy(null);
  }

  // --- SUBVIEWS ---

  if (view === "matchmaking") {
    return (
      <MatchmakingRadar
        player={localPlayer}
        onCancel={() => setView("lobby")}
        onPlayAiNow={() => {
          toast.info("Connecting to AI engine...");
          onFallbackToAi(localPlayer.symbol);
        }}
      />
    );
  }

  if (view === "waiting" && currentRoom) {
    return (
      <RoomWaitingLobby
        room={currentRoom}
        currentPlayer={localPlayer}
        isHost={currentRoom.host.id === localPlayer.id}
        countdown={countdown}
        onLeaveRoom={handleLeave}
        onStartMatch={() => setView("game")}
      />
    );
  }

  if (view === "game" && currentRoom) {
    const mySymbol = currentRoom.host.id === localPlayer.id ? currentRoom.host.symbol : currentRoom.guest?.symbol;
    const opponent = currentRoom.host.id === localPlayer.id ? currentRoom.guest : currentRoom.host;
    const isMyTurn = game.currentPlayer === mySymbol;

    const resultText =
      game.outcome === "draw"
        ? "DRAW GAME"
        : game.outcome === mySymbol
        ? "YOU WIN! 🎉"
        : `${opponent?.displayName ?? "OPPONENT"} WINS!`;

    return (
      <section className="game-surface relative overflow-hidden p-4 sm:p-7 shadow-2xl">
        {/* Top Room Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Live Room: {formatRoomCode(currentRoom.code)}
            </span>
            <span className="hidden sm:inline text-xs font-semibold text-[var(--muted)]">
              {isMyTurn ? "Your turn to move" : `Waiting for ${opponent?.displayName ?? "Opponent"}...`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--canvas-soft)] px-3 py-1.5 text-xs font-bold">
              <Clock3 size={14} /> {formatDuration(seconds)}
            </div>
            <button
              onClick={handleLeave}
              className="icon-button h-8 w-8"
              title="Leave Room"
              aria-label="Leave Room"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>

        {/* Players Duel Header with Reaction Bubbles */}
        <div className="mx-auto grid max-w-[620px] grid-cols-2 gap-3 pb-5 text-center">
          {/* My Card */}
          <div className="relative">
            <FloatingReactionBubble reaction={localReaction} />
            <div
              className={cn(
                "rounded-2xl border px-3 py-3 transition shadow-sm",
                game.currentPlayer === mySymbol
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]/50 ring-2 ring-[var(--accent)]"
                  : "border-[var(--line)] bg-[var(--panel)] opacity-80"
              )}
            >
              <div className="flex items-center justify-center gap-2 text-xs font-bold">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--accent)] text-[10px] text-white">
                  {localPlayer.avatar.slice(0, 1)}
                </span>
                <span className="truncate max-w-[90px] sm:max-w-[120px]">{localPlayer.displayName} (You)</span>
              </div>
              <span className={cn("mt-1 block font-display text-2xl font-black", mySymbol === "X" ? "symbol-x" : "symbol-o")}>
                {mySymbol}
              </span>
            </div>
          </div>

          {/* Opponent Card */}
          <div className="relative">
            <FloatingReactionBubble reaction={opponentReaction} />
            <div
              className={cn(
                "rounded-2xl border px-3 py-3 transition shadow-sm",
                opponent && game.currentPlayer === opponent.symbol
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]/50 ring-2 ring-[var(--accent)]"
                  : "border-[var(--line)] bg-[var(--panel)] opacity-80"
              )}
            >
              <div className="flex items-center justify-center gap-2 text-xs font-bold">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--muted)] text-[10px] text-white">
                  {opponent?.avatar.slice(0, 1) ?? "?"}
                </span>
                <span className="truncate max-w-[90px] sm:max-w-[120px]">{opponent?.displayName ?? "Opponent"}</span>
              </div>
              <span className={cn("mt-1 block font-display text-2xl font-black", opponent?.symbol === "X" ? "symbol-x" : "symbol-o")}>
                {opponent?.symbol ?? otherPlayer(mySymbol ?? "X")}
              </span>
            </div>
          </div>
        </div>

        {/* The Game Board */}
        <div className={cn("board-frame mx-auto max-w-[620px]", `board-${settings.boardTheme}`)}>
          <div className="game-board" role="grid" aria-label="Tic tac toe board">
            {game.board.map((cell, position) => {
              const winning = game.winningLine?.includes(position);
              return (
                <button
                  key={position}
                  type="button"
                  role="gridcell"
                  aria-label={`${cellNames[position]} cell, ${cell ? `occupied by ${cell}` : "empty"}`}
                  disabled={Boolean(cell) || !isMyTurn || Boolean(game.outcome)}
                  onClick={() => handleCellClick(position)}
                  className={cn(
                    "board-cell",
                    winning && "board-cell-winning",
                    !isMyTurn && !cell && "cursor-not-allowed hover:bg-inherit hover:transform-none"
                  )}
                >
                  {cell && (
                    <span
                      className={cn(
                        "game-symbol",
                        `symbol-${settings.symbolStyle}`,
                        settings.animations && "animate-place",
                        cell === "X" ? "symbol-x" : "symbol-o"
                      )}
                    >
                      {cell}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Turn Status Message & Quick Chat Bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
          <QuickChatBar onSendReaction={handleSendReaction} disabled={Boolean(game.outcome)} />
          <span className="text-xs font-bold text-[var(--muted)]">
            {game.moveCount} {game.moveCount === 1 ? "move" : "moves"} played
          </span>
        </div>

        {/* Rematch Notification Banner */}
        {rematchRequestedBy && rematchRequestedBy !== localPlayer.id && !game.outcome && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
              {opponent?.displayName ?? "Opponent"} requested a rematch!
            </span>
            <button
              onClick={handleAcceptRematch}
              className="primary-button text-xs py-1.5 px-3 bg-amber-600"
            >
              Accept Rematch
            </button>
          </div>
        )}

        {/* Game Complete Modal */}
        {game.outcome && (
          <div
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-5 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <section className="result-card w-full max-w-md p-7 text-center sm:p-9 shadow-2xl">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Trophy size={28} />
              </div>
              <p className="eyebrow mt-5">Match Complete</p>
              <h2 className="mt-2 font-display text-4xl font-black tracking-tight">{resultText}</h2>

              <div className="mt-6 grid grid-cols-3 divide-x divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--canvas-soft)] py-3 text-sm">
                <div>
                  <span className="block text-xs text-[var(--muted)]">Opponent</span>
                  <strong className="truncate block px-1">{opponent?.displayName ?? "Friend"}</strong>
                </div>
                <div>
                  <span className="block text-xs text-[var(--muted)]">Time</span>
                  <strong>{formatDuration(seconds)}</strong>
                </div>
                <div>
                  <span className="block text-xs text-[var(--muted)]">Moves</span>
                  <strong>{game.moveCount}</strong>
                </div>
              </div>

              {/* Rematch Actions */}
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {rematchRequestedBy && rematchRequestedBy !== localPlayer.id ? (
                  <button
                    className="primary-button justify-center"
                    onClick={handleAcceptRematch}
                  >
                    Accept Rematch
                  </button>
                ) : (
                  <button
                    className="primary-button justify-center"
                    onClick={handleRequestRematch}
                  >
                    <RotateCcw size={16} /> Rematch
                  </button>
                )}
                <button className="secondary-button justify-center" onClick={handleLeave}>
                  Leave Room
                </button>
              </div>
            </section>
          </div>
        )}
      </section>
    );
  }

  // --- LOBBY VIEW (Default) ---
  return (
    <div className="space-y-7">
      {/* Account / Player Card Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--line)] bg-[var(--panel)] p-5 sm:p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[var(--accent)] to-teal-700 text-2xl font-black text-white shadow-md shadow-sky-950/15">
            {localPlayer.avatar.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-xl font-black">{localPlayer.displayName}</h3>
              {user ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[var(--accent)]">
                  <ShieldCheck size={12} /> Account Verified
                </span>
              ) : (
                <span className="rounded-full bg-[var(--canvas-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--muted)]">
                  Guest Profile
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--muted)]">
              @{localPlayer.username} • {stats.wins} wins • {stats.currentStreak} streak
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--muted)]">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
          Realtime Multiplayer Active
        </div>
      </div>

      {/* Main Ludo-Style Multiplayer Cards */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Card 1: Random Matchmaking */}
        <div className="group relative overflow-hidden rounded-3xl border border-[var(--line)] bg-gradient-to-br from-[var(--panel)] to-[var(--canvas-soft)] p-6 sm:p-8 transition hover:border-[var(--accent)] shadow-sm">
          <div className="flex items-center justify-between">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Compass size={24} />
            </div>
            <span className="rounded-full bg-[var(--panel)] border border-[var(--line)] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent)]">
              Quick Match
            </span>
          </div>

          <h3 className="mt-5 font-display text-2xl font-black">Random Search</h3>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Search for an online friend or challenger immediately. If no player is found within seconds, seamlessly duel our AI engine!
          </p>

          <button
            onClick={handleStartMatchmaking}
            className="primary-button mt-6 w-full justify-center py-3"
          >
            <Compass size={18} /> Find Match Now
          </button>
        </div>

        {/* Card 2: Create a Private Room */}
        <div className="group relative overflow-hidden rounded-3xl border border-[var(--line)] bg-gradient-to-br from-[var(--panel)] to-[var(--canvas-soft)] p-6 sm:p-8 transition hover:border-[var(--accent)] shadow-sm">
          <div className="flex items-center justify-between">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Users size={24} />
            </div>
            <span className="rounded-full bg-[var(--panel)] border border-[var(--line)] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-amber-600 dark:text-amber-400">
              Play with Friend
            </span>
          </div>

          <h3 className="mt-5 font-display text-2xl font-black">Create Room</h3>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Generate a unique room code or invite link. Send it to your friend on WhatsApp, Discord, or SMS and start playing!
          </p>

          <div className="mt-6 flex gap-2">
            <button
              onClick={() => handleCreateRoom("X")}
              className="secondary-button flex-1 justify-center py-3"
            >
              Play as X
            </button>
            <button
              onClick={() => handleCreateRoom("O")}
              className="secondary-button flex-1 justify-center py-3"
            >
              Play as O
            </button>
          </div>
        </div>
      </div>

      {/* Join Room Form */}
      <div className="rounded-3xl border border-[var(--line)] bg-[var(--panel)] p-6 sm:p-8 shadow-sm">
        <h3 className="font-display text-xl font-black">Join Existing Room</h3>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Got a room code from your friend? Enter the 6-character code below to jump right into the game.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleJoinRoom(joinCodeInput);
          }}
          className="mt-5 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            placeholder="Enter Room Code (e.g. TIC-89F)"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(formatRoomCode(e.target.value))}
            maxLength={7}
            className="text-input flex-1 uppercase font-mono tracking-widest text-lg font-black placeholder:font-normal placeholder:tracking-normal"
          />
          <button type="submit" className="primary-button justify-center sm:w-auto">
            Join Room <ArrowRight size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
