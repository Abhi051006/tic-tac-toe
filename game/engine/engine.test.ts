import { describe, expect, it } from "vitest";
import { getAIMove } from "../ai/ai";
import { findOptimalMove } from "../ai/minimax";
import { Board, createBoard, getAvailableMoves, otherPlayer, placeSymbol } from "./board";
import { createGameState, playMove } from "./game-state";
import { getBoardResult } from "./rules";

describe("game rules", () => {
  it("detects horizontal, vertical, and diagonal wins", () => {
    expect(getBoardResult(["X", "X", "X", null, null, null, null, null, null]).outcome).toBe("X");
    expect(getBoardResult(["O", null, null, "O", null, null, "O", null, null]).outcome).toBe("O");
    expect(getBoardResult(["X", null, null, null, "X", null, null, null, "X"]).winningLine).toEqual([0, 4, 8]);
  });

  it("recognizes draws and rejects occupied cells", () => {
    const draw: Board = ["X", "O", "X", "X", "O", "O", "O", "X", "X"];
    expect(getBoardResult(draw).outcome).toBe("draw");
    expect(() => placeSymbol(draw, 0, "X")).toThrow("not legal");
  });

  it("transitions state and rejects moves after completion", () => {
    let state = createGameState();
    for (const move of [0, 3, 1, 4, 2]) state = playMove(state, move);
    expect(state.outcome).toBe("X");
    expect(() => playMove(state, 5)).toThrow("already finished");
  });
});

describe("AI", () => {
  it("wins and blocks immediate threats", () => {
    expect(getAIMove(["O", "O", null, "X", "X", null, null, null, null], "medium", "O", () => 0.9)).toBe(2);
    expect(getAIMove(["X", "X", null, null, "O", null, null, null, null], "hard", "O", () => 0.9)).toBe(2);
  });

  it("chooses a legal move at every difficulty", () => {
    const board: Board = ["X", null, "O", null, "X", null, null, null, "O"];
    for (const difficulty of ["easy", "medium", "hard", "impossible"] as const) {
      const move = getAIMove(board, difficulty, "X", () => 0.9);
      expect(getAvailableMoves(board)).toContain(move);
    }
  });

  it("uses minimax to take an optimal move", () => {
    expect(findOptimalMove(["X", "X", null, "O", "O", null, null, null, null], "O")).toBe(5);
  });

  it("proves Impossible never loses against every legal human sequence", () => {
    function explore(board: Board, current: "X" | "O"): boolean {
      const outcome = getBoardResult(board).outcome;
      if (outcome) return outcome !== "X";

      if (current === "X") {
        return getAvailableMoves(board).every((move) => explore(placeSymbol(board, move, "X"), "O"));
      }

      const move = getAIMove(board, "impossible", "O");
      return move !== null && explore(placeSymbol(board, move, "O"), otherPlayer("O"));
    }

    expect(explore(createBoard(), "X")).toBe(true);
  });
});
