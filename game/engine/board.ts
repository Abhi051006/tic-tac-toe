export type PlayerSymbol = "X" | "O";
export type BoardCell = PlayerSymbol | null;
export type Board = BoardCell[];

export const BOARD_SIZE = 9;

export const WINNING_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export function createBoard(): Board {
  return Array<BoardCell>(BOARD_SIZE).fill(null);
}

export function getAvailableMoves(board: Board): number[] {
  return board.flatMap((cell, index) => (cell === null ? [index] : []));
}

export function isLegalMove(board: Board, position: number): boolean {
  return Number.isInteger(position) && position >= 0 && position < BOARD_SIZE && board[position] === null;
}

export function placeSymbol(board: Board, position: number, player: PlayerSymbol): Board {
  if (!isLegalMove(board, position)) {
    throw new Error("This move is not legal.");
  }

  const nextBoard = [...board];
  nextBoard[position] = player;
  return nextBoard;
}

export function otherPlayer(player: PlayerSymbol): PlayerSymbol {
  return player === "X" ? "O" : "X";
}
