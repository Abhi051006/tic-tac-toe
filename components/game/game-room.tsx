"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bot, BrainCircuit, ChevronDown, Clock3, Globe, Handshake, RotateCcw, Sparkles, Trophy, Users } from "lucide-react";
import { toast } from "sonner";
import { useAppData } from "@/components/providers/app-data-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { getAIMove } from "@/game/ai/ai";
import { AI_DIFFICULTIES, AIDifficulty, difficultyDetails } from "@/game/ai/difficulty";
import { PlayerSymbol, otherPlayer } from "@/game/engine/board";
import { GameState, createGameState, playMove } from "@/game/engine/game-state";
import { getBoardResult } from "@/game/engine/rules";
import { playSound } from "@/lib/sound";
import { cn, formatDuration } from "@/lib/utils";
import { GameMode, GameRecord, MoveRecord } from "@/types/app";
import { saveCompletedGame } from "@/lib/supabase/game-service";
import { OnlineMultiplayer } from "./online/online-multiplayer";

const cellNames = ["Top-left", "Top-centre", "Top-right", "Middle-left", "Centre", "Middle-right", "Bottom-left", "Bottom-centre", "Bottom-right"];

function randomSymbol(): PlayerSymbol {
  return Math.random() > 0.5 ? "X" : "O";
}

function makeInitialGame(startingPlayer: PlayerSymbol | "random"): GameState {
  return createGameState(startingPlayer === "random" ? randomSymbol() : startingPlayer);
}

export function GameRoom() {
  const searchParams = useSearchParams();
  const roomParam = searchParams.get("room");
  const modeParam = searchParams.get("mode");

  const { settings, addGame } = useAppData();
  const { user } = useAuth();
  const [mode, setMode] = useState<GameMode>(() => (roomParam || modeParam === "online" ? "online" : modeParam === "pass_and_play" ? "pass_and_play" : "ai"));
  const [difficulty, setDifficulty] = useState<AIDifficulty>(settings.preferredDifficulty);
  const [playerSymbol, setPlayerSymbol] = useState<PlayerSymbol>(settings.preferredSymbol === "random" ? randomSymbol() : settings.preferredSymbol);
  const [game, setGame] = useState<GameState>(() => makeInitialGame(settings.startingPlayer));
  const [moves, setMoves] = useState<MoveRecord[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const savedGame = useRef<string | null>(null);

  useEffect(() => {
    if (roomParam || modeParam === "online") {
      setMode("online");
    }
  }, [roomParam, modeParam]);

  const aiSymbol = otherPlayer(playerSymbol);
  const activePlayerName = mode === "ai" ? (game.currentPlayer === playerSymbol ? "You" : difficultyDetails[difficulty].personality) : (game.currentPlayer === "X" ? "Player 1" : "Player 2");
  const isHumanTurn = mode === "pass_and_play" || game.currentPlayer === playerSymbol;

  useEffect(() => {
    if (game.outcome) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [game.outcome]);

  useEffect(() => {
    if (mode !== "ai" || game.outcome || game.currentPlayer !== aiSymbol) return;
    setThinking(true);
    const timer = window.setTimeout(() => {
      const position = getAIMove(game.board, difficulty, aiSymbol);
      if (position === null) return;
      setGame((current) => playMove(current, position));
      setMoves((current) => [...current, { player: aiSymbol, position, moveNumber: current.length + 1 }]);
      playSound("ai", settings.soundEnabled, settings.soundVolume);
      setThinking(false);
    }, settings.aiThinkingDelay);
    return () => window.clearTimeout(timer);
  }, [aiSymbol, difficulty, game, mode, settings.aiThinkingDelay, settings.soundEnabled, settings.soundVolume]);

  useEffect(() => {
    if (!game.outcome || savedGame.current) return;
    const result: GameRecord["result"] = game.outcome === "draw" ? "draw" : mode === "ai" ? (game.outcome === playerSymbol ? "win" : "loss") : (game.outcome === "X" ? "win" : "loss");
    const recordId = crypto.randomUUID();
    savedGame.current = recordId;
    const record = {
      id: recordId,
      createdAt: new Date().toISOString(),
      mode,
      opponent: mode === "ai" ? difficultyDetails[difficulty].personality : "Pass & Play",
      difficulty: mode === "ai" ? difficulty : null,
      result,
      winner: game.outcome === "draw" ? null : game.outcome,
      startingPlayer: moves[0]?.player ?? game.currentPlayer,
      playerSymbol,
      duration: seconds,
      moveCount: game.moveCount,
      moves,
    };
    addGame(record);
    if (user) {
      saveCompletedGame(record, user.id).then(() => toast.success("Game saved to cloud")).catch(() => toast.error("Game saved locally. Cloud sync failed."));
    }
    playSound(result === "win" ? "win" : result === "loss" ? "loss" : "draw", settings.soundEnabled, settings.soundVolume);
  }, [addGame, difficulty, game, mode, moves, playerSymbol, seconds, settings.soundEnabled, settings.soundVolume, user]);

  function restart(nextMode = mode, nextDifficulty = settings.preferredDifficulty, nextSymbol?: PlayerSymbol) {
    const resolvedSymbol = nextSymbol ?? (nextMode === "ai" && settings.preferredSymbol === "random" ? randomSymbol() : nextMode === "ai" ? (settings.preferredSymbol as PlayerSymbol) : "X");
    setMode(nextMode);
    setDifficulty(nextDifficulty);
    setPlayerSymbol(resolvedSymbol);
    setGame(makeInitialGame(settings.startingPlayer));
    setMoves([]);
    setSeconds(0);
    setThinking(false);
    setHandoff(false);
    savedGame.current = null;
  }

  function selectMode(nextMode: GameMode) {
    restart(nextMode);
  }

  function handleCell(position: number) {
    if (!isHumanTurn || thinking || handoff || game.outcome || game.board[position]) return;
    setGame((current) => playMove(current, position));
    setMoves((current) => [...current, { player: game.currentPlayer, position, moveNumber: current.length + 1 }]);
    playSound("move", settings.soundEnabled, settings.soundVolume);
    if (mode === "pass_and_play" && settings.privacyScreen) {
      const nextBoard = [...game.board];
      nextBoard[position] = game.currentPlayer;
      setHandoff(getBoardResult(nextBoard).outcome === null);
    }
  }

  const resultText = game.outcome === "draw" ? "DRAW GAME" : mode === "ai" ? (game.outcome === playerSymbol ? "YOU WIN" : "COMPUTER WINS") : (game.outcome === "X" ? "PLAYER 1 WINS" : "PLAYER 2 WINS");

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:py-10">
      <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">Game room</p>
          <h1 className="mt-2 font-display text-4xl font-black tracking-tight sm:text-5xl">Make your move.</h1>
          <p className="mt-2 max-w-xl text-[var(--muted)]">Every local game is saved to your device. Sign in later to bring your progress to the cloud.</p>
        </div>
        <div className="segmented-control w-full md:w-auto" role="group" aria-label="Select game mode">
          <button className={cn(mode === "ai" && "is-active")} onClick={() => selectMode("ai")}><Bot size={17} /> Versus AI</button>
          <button className={cn(mode === "pass_and_play" && "is-active")} onClick={() => selectMode("pass_and_play")}><Users size={17} /> Pass & Play</button>
          <button className={cn(mode === "online" && "is-active")} onClick={() => selectMode("online")}><Globe size={17} /> Online Rooms</button>
        </div>
      </div>

      {mode === "online" ? (
        <OnlineMultiplayer
          onFallbackToAi={(startingSymbol) => {
            restart("ai", settings.preferredDifficulty, startingSymbol);
            toast.info("Connected to Minimax AI Engine!");
          }}
          initialRoomCode={roomParam}
        />
      ) : (
        <>
          <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_330px]">
            <section className="game-surface relative overflow-hidden p-4 sm:p-7">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <span className="eyebrow">{mode === "ai" ? difficultyDetails[difficulty].personality : "Local duel"}</span>
                  <p className="mt-1 text-sm font-semibold text-[var(--muted)]">{thinking ? "The AI is reading the board..." : `${activePlayerName}'s turn`}</p>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm font-bold"><Clock3 size={15} /> {formatDuration(seconds)}</div>
              </div>

              <div className="mx-auto grid max-w-[620px] grid-cols-2 gap-3 pb-5 text-center">
                <PlayerBadge label={mode === "ai" ? "You" : "Player 1"} symbol={mode === "ai" ? playerSymbol : "X"} active={game.currentPlayer === (mode === "ai" ? playerSymbol : "X")} />
                <PlayerBadge label={mode === "ai" ? difficultyDetails[difficulty].personality : "Player 2"} symbol={mode === "ai" ? aiSymbol : "O"} active={game.currentPlayer === (mode === "ai" ? aiSymbol : "O")} ai={mode === "ai"} />
              </div>

              <div className={cn("board-frame mx-auto max-w-[620px]", `board-${settings.boardTheme}`, handoff && "pointer-events-none blur-xl")}>
                <div className="game-board" role="grid" aria-label="Tic tac toe board">
                  {game.board.map((cell, position) => {
                    const winning = game.winningLine?.includes(position);
                    return (
                      <button
                        key={position}
                        type="button"
                        role="gridcell"
                        aria-label={`${cellNames[position]} cell, ${cell ? `occupied by ${cell}` : "empty"}`}
                        disabled={Boolean(cell) || !isHumanTurn || thinking || handoff || Boolean(game.outcome)}
                        onClick={() => handleCell(position)}
                        className={cn("board-cell", winning && "board-cell-winning")}
                      >
                        {cell && <span className={cn("game-symbol", `symbol-${settings.symbolStyle}`, settings.animations && "animate-place", cell === "X" ? "symbol-x" : "symbol-o")}>{cell}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
              {handoff && (
                <div className="absolute inset-0 z-10 grid place-items-center bg-[color:var(--canvas)/0.88] p-6 text-center backdrop-blur-md">
                  <div className="max-w-sm">
                    <Handshake className="mx-auto h-11 w-11 text-[var(--accent)]" />
                    <p className="mt-4 font-display text-3xl font-black">Pass the device</p>
                    <p className="mt-2 text-[var(--muted)]">Player {game.currentPlayer === "X" ? "1" : "2"}, your move is ready.</p>
                    <button className="primary-button mt-6" onClick={() => setHandoff(false)}>READY</button>
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
                <span className="text-sm font-semibold text-[var(--muted)]">{game.moveCount} {game.moveCount === 1 ? "move" : "moves"} played</span>
                <button onClick={() => restart()} className="secondary-button"><RotateCcw size={16} /> New game</button>
              </div>
            </section>

            <aside className="space-y-5">
              <section className="game-surface p-5">
                <div className="flex items-center gap-2"><BrainCircuit className="text-[var(--accent)]" size={20} /><h2 className="font-display text-xl font-black">Match setup</h2></div>
                {mode === "ai" ? <>
                  <label className="field-label mt-5" htmlFor="difficulty">AI difficulty</label>
                  <div className="select-wrap"><select id="difficulty" value={difficulty} onChange={(event) => restart("ai", event.target.value as AIDifficulty, playerSymbol)}><option value={difficulty}>{difficultyDetails[difficulty].name} - {difficultyDetails[difficulty].personality}</option>{AI_DIFFICULTIES.filter((item) => item !== difficulty).map((item) => <option key={item} value={item}>{difficultyDetails[item].name} - {difficultyDetails[item].personality}</option>)}</select><ChevronDown size={16} /></div>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{difficultyDetails[difficulty].description}</p>
                  <label className="field-label mt-5">Your symbol</label>
                  <div className="segmented-control"><button className={cn(playerSymbol === "X" && "is-active")} onClick={() => restart("ai", difficulty, "X")}>X</button><button className={cn(playerSymbol === "O" && "is-active")} onClick={() => restart("ai", difficulty, "O")}>O</button></div>
                </> : <>
                  <p className="mt-4 text-sm leading-6 text-[var(--muted)]">Two players, one device. Player 1 is X and Player 2 is O.</p>
                  <div className="mt-5 rounded-xl bg-[var(--canvas-soft)] p-4 text-sm text-[var(--muted)]">{settings.privacyScreen ? "Privacy handoff is enabled after each turn." : "Both players can see the board between turns."}</div>
                </>}
              </section>
              <section className="rounded-2xl bg-[var(--ink)] p-5 text-white">
                <Sparkles size={20} className="text-amber-300" />
                <p className="mt-3 font-display text-xl font-black">Play anywhere.</p>
                <p className="mt-1 text-sm leading-6 text-white/65">Guest games work offline and remain on this device until you choose to import them.</p>
                <Link href="/auth/signup" className="mt-4 inline-flex text-sm font-bold text-amber-200 hover:text-white">Create an account <span className="ml-1">→</span></Link>
              </section>
            </aside>
          </div>

          {game.outcome && !handoff && (
            <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="result-title">
              <section className="result-card w-full max-w-md p-7 text-center sm:p-9">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"><Trophy size={28} /></div>
                <p className="eyebrow mt-6">Game complete</p>
                <h2 id="result-title" className="mt-2 font-display text-4xl font-black tracking-tight">{resultText}</h2>
                <div className="mt-6 grid grid-cols-3 divide-x divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--canvas-soft)] py-3 text-sm"><div><span className="block text-xs text-[var(--muted)]">Opponent</span><strong>{mode === "ai" ? difficultyDetails[difficulty].personality : "Local"}</strong></div><div><span className="block text-xs text-[var(--muted)]">Time</span><strong>{formatDuration(seconds)}</strong></div><div><span className="block text-xs text-[var(--muted)]">Moves</span><strong>{game.moveCount}</strong></div></div>
                <div className="mt-7 grid gap-3 sm:grid-cols-2"><button className="primary-button justify-center" onClick={() => restart()}>Rematch</button><Link className="secondary-button justify-center" href="/">Home</Link></div>
                <button className="mt-5 text-sm font-bold text-[var(--muted)] hover:text-[var(--ink)]" onClick={() => restart()}>Start a new match</button>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function PlayerBadge({ label, symbol, active, ai = false }: { label: string; symbol: PlayerSymbol; active: boolean; ai?: boolean }) {
  return <div className={cn("rounded-2xl border px-3 py-3 transition", active ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm" : "border-[var(--line)] bg-[var(--panel)] opacity-60")}><div className="flex items-center justify-center gap-2 text-sm font-bold">{ai && <Bot size={15} />} {label}</div><span className={cn("mt-1 block font-display text-2xl font-black", symbol === "X" ? "symbol-x" : "symbol-o")}>{symbol}</span></div>;
}
