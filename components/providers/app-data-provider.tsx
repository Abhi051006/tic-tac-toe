"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { calculateStats } from "@/lib/game-data";
import { AppSettings, GameRecord, LocalProfile, PlayerStats } from "@/types/app";

const STORAGE_KEY = "noughts-guest-progress-v1";

const defaultSettings: AppSettings = {
  theme: "system",
  boardTheme: "classic",
  symbolStyle: "classic",
  animations: true,
  soundEnabled: false,
  soundVolume: 65,
  preferredDifficulty: "medium",
  preferredSymbol: "X",
  startingPlayer: "X",
  privacyScreen: true,
  aiThinkingDelay: 450,
};

const defaultProfile: LocalProfile = {
  displayName: "Guest Player",
  username: "guest",
  bio: "Playing locally on this device.",
  avatar: "G",
};

interface StoredData {
  settings: AppSettings;
  profile: LocalProfile;
  games: GameRecord[];
}

interface AppDataContextValue {
  games: GameRecord[];
  stats: PlayerStats;
  settings: AppSettings;
  profile: LocalProfile;
  hydrated: boolean;
  addGame: (game: GameRecord) => void;
  clearHistory: () => void;
  updateSettings: (changes: Partial<AppSettings>) => void;
  updateProfile: (changes: Partial<LocalProfile>) => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<StoredData>({ settings: defaultSettings, profile: defaultProfile, games: [] });
  const [hydrated, setHydrated] = useState(false);
  const hasHydrated = useRef(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<StoredData>;
        setData({
          settings: { ...defaultSettings, ...parsed.settings },
          profile: { ...defaultProfile, ...parsed.profile },
          games: Array.isArray(parsed.games) ? parsed.games : [],
        });
      }
    } catch {
      // Corrupt guest data should never stop the game from loading.
    } finally {
      hasHydrated.current = true;
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hasHydrated.current) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const stats = calculateStats(data.games);
  const value: AppDataContextValue = {
    games: data.games,
    stats,
    settings: data.settings,
    profile: data.profile,
    hydrated,
    addGame: (game) => setData((current) => ({ ...current, games: [game, ...current.games] })),
    clearHistory: () => setData((current) => ({ ...current, games: [] })),
    updateSettings: (changes) => setData((current) => ({ ...current, settings: { ...current.settings, ...changes } })),
    updateProfile: (changes) => setData((current) => ({ ...current, profile: { ...current.profile, ...changes } })),
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (!context) throw new Error("useAppData must be used inside AppDataProvider.");
  return context;
}
