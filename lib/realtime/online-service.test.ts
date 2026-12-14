import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  generateRoomCode,
  formatRoomCode,
  normalizeRoomCode,
  createOnlineRoom,
  joinOnlineRoom,
  MatchmakingService,
} from "./online-service";
import { OnlinePlayer } from "@/types/app";

describe("Online Service", () => {
  beforeEach(() => {
    if (typeof window !== "undefined") {
      window.localStorage.clear();
    }
  });

  describe("Room Code utilities", () => {
    it("generates a 6-character uppercase alphanumeric code", () => {
      const code = generateRoomCode();
      expect(code).toHaveLength(6);
      expect(code).toMatch(/^[A-Z0-9]{6}$/);
    });

    it("formats room code with hyphen for readable display", () => {
      expect(formatRoomCode("ABC123")).toBe("ABC-123");
      expect(formatRoomCode("ab-c 123")).toBe("ABC-123");
    });

    it("normalizes room code by removing hyphens and spaces", () => {
      expect(normalizeRoomCode("abc-123")).toBe("ABC123");
      expect(normalizeRoomCode(" A B C - 1 2 3 ")).toBe("ABC123");
    });
  });

  describe("Room Creation & Joining", () => {
    const host: OnlinePlayer = {
      id: "player_1",
      username: "alice",
      displayName: "Alice",
      avatar: "A",
      symbol: "X",
      isHost: true,
    };

    const guest: OnlinePlayer = {
      id: "player_2",
      username: "bob",
      displayName: "Bob",
      avatar: "B",
      symbol: "O",
      isHost: false,
    };

    it("creates a room with host details", () => {
      const room = createOnlineRoom(host, "X");
      expect(room.code).toBeDefined();
      expect(room.host.id).toBe(host.id);
      expect(room.guest).toBeNull();
      expect(room.status).toBe("waiting");
    });

    it("allows a guest to join an existing room and assigns opposite symbol", () => {
      const room = createOnlineRoom(host, "X");
      const result = joinOnlineRoom(room.code, guest);

      expect(result.error).toBeUndefined();
      expect(result.room).toBeDefined();
      expect(result.room?.guest?.id).toBe(guest.id);
      expect(result.room?.guest?.symbol).toBe("O");
      expect(result.room?.status).toBe("starting");
    });

    it("prevents a 3rd player from joining a full room", () => {
      const room = createOnlineRoom(host, "X");
      joinOnlineRoom(room.code, guest);

      const intruder: OnlinePlayer = {
        id: "player_3",
        username: "charlie",
        displayName: "Charlie",
        avatar: "C",
        symbol: "O",
        isHost: false,
      };

      const result = joinOnlineRoom(room.code, intruder);
      expect(result.error).toBe("This room is already full.");
      expect(result.room).toBeNull();
    });
  });

  describe("Matchmaking & AI Fallback", () => {
    it("falls back to AI engine when no opponent matches within timeout", () => {
      vi.useFakeTimers();

      const player: OnlinePlayer = {
        id: "solo_player",
        username: "solo",
        displayName: "Solo",
        avatar: "S",
        symbol: "X",
        isHost: true,
      };

      const onMatched = vi.fn();
      const onAiFallback = vi.fn();

      MatchmakingService.findMatch(player, onMatched, onAiFallback, 5);

      expect(onMatched).not.toHaveBeenCalled();
      expect(onAiFallback).not.toHaveBeenCalled();

      // Fast-forward 5 seconds
      vi.advanceTimersByTime(5100);

      expect(onAiFallback).toHaveBeenCalledTimes(1);
      expect(onMatched).not.toHaveBeenCalled();

      vi.useRealTimers();
    });
  });
});
