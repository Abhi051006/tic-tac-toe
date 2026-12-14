import { GameRecord } from "@/types/app";
import { getSupabaseBrowserClient } from "./client";

const CLOUD_RECORDS_KEY = "noughts-cloud-records-v1";

function getSavedRecordIds(userId: string): string[] {
  try {
    const records = JSON.parse(window.localStorage.getItem(CLOUD_RECORDS_KEY) ?? "{}") as Record<string, string[]>;
    return records[userId] ?? [];
  } catch { return []; }
}

function markRecordSaved(userId: string, recordId: string) {
  const saved = new Set(getSavedRecordIds(userId));
  saved.add(recordId);
  try {
    const records = JSON.parse(window.localStorage.getItem(CLOUD_RECORDS_KEY) ?? "{}") as Record<string, string[]>;
    records[userId] = [...saved];
    window.localStorage.setItem(CLOUD_RECORDS_KEY, JSON.stringify(records));
  } catch { /* Local cache failure must not prevent a cloud save. */ }
}

export async function saveCompletedGame(record: GameRecord, userId: string): Promise<void> {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error("Supabase is not configured.");
  const { error } = await client.rpc("save_completed_game", {
    p_game: {
      mode: record.mode,
      opponent: record.opponent,
      difficulty: record.difficulty,
      result: record.result,
      starting_player: record.startingPlayer,
      player_symbol: record.playerSymbol,
      duration: record.duration,
      move_count: record.moveCount,
    },
    p_moves: record.moves.map(({ player, position }) => ({ player, position })),
  });
  if (error) throw error;
  markRecordSaved(userId, record.id);
}

export async function importGuestProgress(records: GameRecord[], userId: string): Promise<number> {
  const saved = new Set(getSavedRecordIds(userId));
  const pending = records.filter((record) => !saved.has(record.id));
  for (const record of pending) await saveCompletedGame(record, userId);
  return pending.length;
}

export interface LeaderboardEntry {
  username: string;
  display_name: string;
  wins: number;
  win_rate: number;
  best_streak: number;
  total_games: number;
  hard_wins: number;
  impossible_draws: number;
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const client = getSupabaseBrowserClient();
  if (!client) return [];
  const { data, error } = await client.rpc("leaderboard", { p_limit: 50 });
  if (error) throw error;
  return (data ?? []) as LeaderboardEntry[];
}
