import { Board, PlayerSymbol, createBoard, otherPlayer, placeSymbol } from "./board";
import { GameOutcome, getBoardResult } from "./rules";

export interface GameState {
  board: Board;
  currentPlayer: PlayerSymbol;
  outcome: GameOutcome;
  winningLine: readonly number[] | null;
  moveCount: number;
}

export function createGameState(startingPlayer: PlayerSymbol = "X"): GameState {
  return {
    board: createBoard(),
    currentPlayer: startingPlayer,
    outcome: null,
    winningLine: null,
    moveCount: 0,
  };
}

export function playMove(state: GameState, position: number): GameState {
  if (state.outcome) {
    throw new Error("The game has already finished.");
  }

  const board = placeSymbol(state.board, position, state.currentPlayer);
  const result = getBoardResult(board);

  return {
    board,
    currentPlayer: result.outcome ? state.currentPlayer : otherPlayer(state.currentPlayer),
    outcome: result.outcome,
    winningLine: result.winningLine,
    moveCount: state.moveCount + 1,
  };
}
