import { Board, PlayerSymbol, getAvailableMoves, otherPlayer, placeSymbol } from "../engine/board";
import { getBoardResult } from "../engine/rules";
import { AIDifficulty } from "./difficulty";
import { findOptimalMove } from "./minimax";

type Random = () => number;

const PREFERRED_MOVES = [4, 0, 2, 6, 8, 1, 3, 5, 7];
const CORNERS = [0, 2, 6, 8];

function chooseRandom(moves: number[], random: Random): number | null {
  return moves.length ? moves[Math.floor(random() * moves.length)] : null;
}

function firstAvailable(board: Board, candidates: number[]): number | null {
  return candidates.find((position) => board[position] === null) ?? null;
}

function immediateMove(board: Board, player: PlayerSymbol): number | null {
  return getAvailableMoves(board).find((move) => getBoardResult(placeSymbol(board, move, player)).outcome === player) ?? null;
}

function strategicMove(board: Board, player: PlayerSymbol): number | null {
  const winning = immediateMove(board, player);
  if (winning !== null) return winning;

  const blocking = immediateMove(board, otherPlayer(player));
  if (blocking !== null) return blocking;

  return firstAvailable(board, PREFERRED_MOVES);
}

function findFork(board: Board, player: PlayerSymbol): number | null {
  for (const move of getAvailableMoves(board)) {
    const afterMove = placeSymbol(board, move, player);
    const winningReplies = getAvailableMoves(afterMove).filter(
      (reply) => getBoardResult(placeSymbol(afterMove, reply, player)).outcome === player,
    );
    if (winningReplies.length >= 2) return move;
  }
  return null;
}

function hardMove(board: Board, player: PlayerSymbol, random: Random): number | null {
  const winning = immediateMove(board, player);
  if (winning !== null) return winning;

  const blocking = immediateMove(board, otherPlayer(player));
  if (blocking !== null) return blocking;

  const fork = findFork(board, player);
  if (fork !== null) return fork;

  const preventFork = findFork(board, otherPlayer(player));
  if (preventFork !== null) return preventFork;

  // A rare variation keeps Hard distinct from an unbeatable opponent.
  if (random() < 0.14) return firstAvailable(board, CORNERS) ?? firstAvailable(board, PREFERRED_MOVES);
  return findOptimalMove(board, player);
}

export function getAIMove(
  board: Board,
  difficulty: AIDifficulty,
  player: PlayerSymbol,
  random: Random = Math.random,
): number | null {
  const available = getAvailableMoves(board);
  if (!available.length || getBoardResult(board).outcome) return null;

  if (difficulty === "easy") {
    if (random() < 0.3) return strategicMove(board, player);
    return chooseRandom(available, random);
  }

  if (difficulty === "medium") {
    if (random() < 0.16) return chooseRandom(available, random);
    return strategicMove(board, player);
  }

  if (difficulty === "hard") return hardMove(board, player, random);
  return findOptimalMove(board, player);
}
