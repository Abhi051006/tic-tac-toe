import { Board, PlayerSymbol, getAvailableMoves, otherPlayer, placeSymbol } from "../engine/board";
import { getBoardResult } from "../engine/rules";

interface SearchResult {
  score: number;
  move: number | null;
}

function terminalScore(board: Board, maximizer: PlayerSymbol, depth: number): number | null {
  const outcome = getBoardResult(board).outcome;
  if (outcome === null) return null;
  if (outcome === "draw") return 0;
  return outcome === maximizer ? 10 - depth : depth - 10;
}

function search(
  board: Board,
  currentPlayer: PlayerSymbol,
  maximizer: PlayerSymbol,
  depth: number,
  alpha: number,
  beta: number,
): SearchResult {
  const terminal = terminalScore(board, maximizer, depth);
  if (terminal !== null) return { score: terminal, move: null };

  const maximizing = currentPlayer === maximizer;
  let best = { score: maximizing ? -Infinity : Infinity, move: null as number | null };

  for (const move of getAvailableMoves(board)) {
    const candidate = search(placeSymbol(board, move, currentPlayer), otherPlayer(currentPlayer), maximizer, depth + 1, alpha, beta);
    if ((maximizing && candidate.score > best.score) || (!maximizing && candidate.score < best.score)) {
      best = { score: candidate.score, move };
    }

    if (maximizing) alpha = Math.max(alpha, best.score);
    else beta = Math.min(beta, best.score);
    if (beta <= alpha) break;
  }

  return best;
}

export function findOptimalMove(board: Board, player: PlayerSymbol): number | null {
  return search(board, player, player, 0, -Infinity, Infinity).move;
}
