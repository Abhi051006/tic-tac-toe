import { Board, PlayerSymbol, WINNING_LINES, getAvailableMoves } from "./board";

export type GameOutcome = PlayerSymbol | "draw" | null;

export interface BoardResult {
  outcome: GameOutcome;
  winningLine: readonly number[] | null;
}

export function getBoardResult(board: Board): BoardResult {
  for (const line of WINNING_LINES) {
    const [first, second, third] = line;
    if (board[first] && board[first] === board[second] && board[first] === board[third]) {
      return { outcome: board[first], winningLine: line };
    }
  }

  return {
    outcome: getAvailableMoves(board).length === 0 ? "draw" : null,
    winningLine: null,
  };
}

export function isGameComplete(board: Board): boolean {
  return getBoardResult(board).outcome !== null;
}
