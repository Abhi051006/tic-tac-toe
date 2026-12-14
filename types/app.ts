import { AIDifficulty } from "@/game/ai/difficulty";
import { PlayerSymbol } from "@/game/engine/board";

export type GameMode = "ai" | "pass_and_play" | "online";
export type GameResult = "win" | "loss" | "draw";
export type BoardTheme = "classic" | "neon" | "cyberpunk" | "glass" | "minimal" | "retro";
export type SymbolStyle = "classic" | "rounded" | "neon" | "hand_drawn";

export interface OnlinePlayer {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  symbol: PlayerSymbol;
  isHost: boolean;
  isReady?: boolean;
  isAi?: boolean;
  streak?: number;
}

export type RoomStatus = "waiting" | "starting" | "playing" | "finished" | "abandoned";

export interface OnlineRoomData {
  code: string;
  host: OnlinePlayer;
  guest: OnlinePlayer | null;
  status: RoomStatus;
  startingPlayer: PlayerSymbol;
  createdAt: number;
}

export interface QuickReaction {
  id: string;
  senderId: string;
  emoji?: string;
  text?: string;
  timestamp: number;
}

export interface MoveRecord {
  player: PlayerSymbol;
  position: number;
  moveNumber: number;
}

export interface GameRecord {
  id: string;
  createdAt: string;
  mode: GameMode;
  opponent: string;
  difficulty: AIDifficulty | null;
  result: GameResult;
  winner: PlayerSymbol | null;
  startingPlayer: PlayerSymbol;
  playerSymbol: PlayerSymbol;
  duration: number;
  moveCount: number;
  moves: MoveRecord[];
}

export interface AppSettings {
  theme: "light" | "dark" | "system";
  boardTheme: BoardTheme;
  symbolStyle: SymbolStyle;
  animations: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  preferredDifficulty: AIDifficulty;
  preferredSymbol: PlayerSymbol | "random";
  startingPlayer: PlayerSymbol | "random";
  privacyScreen: boolean;
  aiThinkingDelay: number;
}

export interface LocalProfile {
  displayName: string;
  username: string;
  bio: string;
  avatar: string;
}

export interface PlayerStats {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  currentStreak: number;
  bestStreak: number;
}

export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  target: number;
  getProgress: (games: GameRecord[], stats: PlayerStats) => number;
}
