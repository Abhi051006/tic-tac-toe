import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { OnlinePlayer, OnlineRoomData, QuickReaction, RoomStatus } from "@/types/app";
import { PlayerSymbol, otherPlayer } from "@/game/engine/board";

export type RealtimeEvent =
  | { type: "player_joined"; player: OnlinePlayer }
  | { type: "player_left"; playerId: string }
  | { type: "move"; position: number; player: PlayerSymbol }
  | { type: "reaction"; reaction: QuickReaction }
  | { type: "rematch_request"; fromPlayerId: string }
  | { type: "rematch_accept"; startingPlayer: PlayerSymbol }
  | { type: "room_status"; status: RoomStatus };

export type EventListener = (event: RealtimeEvent) => void;

const ROOMS_STORAGE_KEY = "noughts-rooms-registry-v1";
const MATCHMAKING_STORAGE_KEY = "noughts-matchmaking-pool-v1";

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function formatRoomCode(code: string): string {
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length > 3) {
    return `${clean.slice(0, 3)}-${clean.slice(3, 6)}`;
  }
  return clean;
}

export function normalizeRoomCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

// Local registry helpers for multi-tab offline support and in-memory test fallback
const memoryRooms: Record<string, OnlineRoomData> = {};
const memoryPool: Record<string, MatchmakingTicket> = {};

function getLocalRooms(): Record<string, OnlineRoomData> {
  if (typeof window === "undefined") return memoryRooms;
  try {
    return JSON.parse(window.localStorage.getItem(ROOMS_STORAGE_KEY) ?? "{}");
  } catch {
    return memoryRooms;
  }
}

function saveLocalRoom(room: OnlineRoomData) {
  memoryRooms[room.code] = room;
  if (typeof window === "undefined") return;
  try {
    const rooms = getLocalRooms();
    rooms[room.code] = room;
    window.localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(rooms));
  } catch {}
}

function removeLocalRoom(code: string) {
  delete memoryRooms[code];
  if (typeof window === "undefined") return;
  try {
    const rooms = getLocalRooms();
    delete rooms[code];
    window.localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(rooms));
  } catch {}
}

export function getLocalRoom(code: string): OnlineRoomData | null {
  const rooms = getLocalRooms();
  return rooms[normalizeRoomCode(code)] ?? memoryRooms[normalizeRoomCode(code)] ?? null;
}

export class OnlineRoomChannel {
  private channelName: string;
  private listeners: Set<EventListener> = new Set();
  private supabaseChannel: any = null;
  private broadcastChannel: BroadcastChannel | null = null;
  private isConnected = false;

  constructor(public readonly roomCode: string) {
    this.channelName = `noughts_room_${normalizeRoomCode(roomCode)}`;
    this.initChannel();
  }

  private initChannel() {
    // 1. If Supabase is configured, use Supabase Realtime Broadcast & Presence
    if (isSupabaseConfigured()) {
      const client = getSupabaseBrowserClient();
      if (client) {
        this.supabaseChannel = client.channel(this.channelName, {
          config: { broadcast: { self: false } },
        });

        this.supabaseChannel
          .on("broadcast", { event: "room_event" }, ({ payload }: { payload: RealtimeEvent }) => {
            this.notifyListeners(payload);
          })
          .subscribe((status: string) => {
            this.isConnected = status === "SUBSCRIBED";
          });
      }
    }

    // 2. Always maintain native BroadcastChannel for same-browser multi-tab / local testing
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      try {
        this.broadcastChannel = new BroadcastChannel(this.channelName);
        this.broadcastChannel.onmessage = (event: MessageEvent<RealtimeEvent>) => {
          this.notifyListeners(event.data);
        };
      } catch {
        // Fallback gracefully if BroadcastChannel is unavailable in certain security contexts
      }
    }
  }

  public subscribe(listener: EventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(event: RealtimeEvent) {
    this.listeners.forEach((listener) => {
      try {
        listener(event);
      } catch (err) {
        console.error("Error in realtime listener", err);
      }
    });
  }

  public broadcast(event: RealtimeEvent) {
    // Broadcast via Supabase if active
    if (this.supabaseChannel && isSupabaseConfigured()) {
      try {
        this.supabaseChannel.send({
          type: "broadcast",
          event: "room_event",
          payload: event,
        });
      } catch {}
    }

    // Broadcast via BroadcastChannel for multi-tab
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(event);
      } catch {}
    }
  }

  public close() {
    this.listeners.clear();

    if (this.supabaseChannel) {
      const client = getSupabaseBrowserClient();
      if (client) {
        client.removeChannel(this.supabaseChannel);
      }
      this.supabaseChannel = null;
    }

    if (this.broadcastChannel) {
      this.broadcastChannel.close();
      this.broadcastChannel = null;
    }
  }
}

// Room Management
export function createOnlineRoom(hostPlayer: OnlinePlayer, startingPlayer: PlayerSymbol = "X"): OnlineRoomData {
  const code = generateRoomCode();
  const room: OnlineRoomData = {
    code,
    host: hostPlayer,
    guest: null,
    status: "waiting",
    startingPlayer,
    createdAt: Date.now(),
  };

  saveLocalRoom(room);
  return room;
}

export function joinOnlineRoom(code: string, guestPlayer: OnlinePlayer): { room: OnlineRoomData | null; error?: string } {
  const normCode = normalizeRoomCode(code);
  const room = getLocalRoom(normCode);

  if (!room) {
    if (isSupabaseConfigured()) {
      return {
        room: {
          code: normCode,
          host: {
            id: "host_remote",
            username: "host",
            displayName: "Room Host",
            avatar: "H",
            symbol: otherPlayer(guestPlayer.symbol),
            isHost: true,
          },
          guest: guestPlayer,
          status: "starting",
          startingPlayer: "X",
          createdAt: Date.now(),
        },
      };
    }
    return { room: null, error: "Room not found." };
  }

  if (room.guest && room.guest.id !== guestPlayer.id) {
    return { room: null, error: "This room is already full." };
  }

  // Assign opposite symbol
  const updatedGuest: OnlinePlayer = {
    ...guestPlayer,
    symbol: otherPlayer(room.host.symbol),
    isHost: false,
  };

  const updatedRoom: OnlineRoomData = {
    ...room,
    guest: updatedGuest,
    status: "starting",
  };

  saveLocalRoom(updatedRoom);
  return { room: updatedRoom };
}

// Matchmaking System
export interface MatchmakingTicket {
  player: OnlinePlayer;
  joinedAt: number;
  assignedRoom?: string;
  assignedOpponent?: OnlinePlayer;
}

export class MatchmakingService {
  private static channel: BroadcastChannel | null = null;
  private static supabaseMatchChannel: any = null;

  public static init() {
    if (typeof window === "undefined") return;

    if (!this.channel && "BroadcastChannel" in window) {
      try {
        this.channel = new BroadcastChannel("noughts_matchmaking_lobby");
      } catch {}
    }

    if (isSupabaseConfigured() && !this.supabaseMatchChannel) {
      const client = getSupabaseBrowserClient();
      if (client) {
        this.supabaseMatchChannel = client.channel("noughts_matchmaking_lobby");
        this.supabaseMatchChannel.subscribe();
      }
    }
  }

  public static findMatch(
    player: OnlinePlayer,
    onMatched: (room: OnlineRoomData, opponent: OnlinePlayer) => void,
    onAiFallback: () => void,
    timeoutSeconds = 8
  ): () => void {
    this.init();

    let isCancelled = false;
    const ticketId = player.id;

    // Check matchmaking pool in localStorage for instant multi-tab match
    const pool = this.getPool();
    const existing = Object.values(pool).find(
      (t) => t.player.id !== player.id && Date.now() - t.joinedAt < 15000
    );

    if (existing) {
      // We found a waiting opponent!
      const roomCode = generateRoomCode();
      const hostPlayer: OnlinePlayer = {
        ...existing.player,
        symbol: "X",
        isHost: true,
      };
      const guestPlayer: OnlinePlayer = {
        ...player,
        symbol: "O",
        isHost: false,
      };

      const newRoom: OnlineRoomData = {
        code: roomCode,
        host: hostPlayer,
        guest: guestPlayer,
        status: "starting",
        startingPlayer: "X",
        createdAt: Date.now(),
      };

      saveLocalRoom(newRoom);
      this.removeFromPool(existing.player.id);
      this.broadcastMatch(existing.player.id, newRoom, guestPlayer);

      // Trigger local match
      onMatched(newRoom, hostPlayer);
      return () => {
        isCancelled = true;
      };
    }

    // No immediate match: add ourselves to pool
    this.addToPool({
      player,
      joinedAt: Date.now(),
    });

    // Listen for match invites from another player who enters after us
    const handleMatchMessage = (msg: any) => {
      if (isCancelled) return;
      if (msg?.targetPlayerId === player.id && msg?.room && msg?.opponent) {
        this.removeFromPool(player.id);
        onMatched(msg.room, msg.opponent);
      }
    };

    if (this.channel) {
      this.channel.onmessage = (event) => handleMatchMessage(event.data);
    }

    if (this.supabaseMatchChannel) {
      this.supabaseMatchChannel.on("broadcast", { event: "match_pair" }, ({ payload }: any) => {
        handleMatchMessage(payload);
      });
    }

    // Set fallback timer to connect with AI engine
    const timeoutId = setTimeout(() => {
      if (!isCancelled) {
        this.removeFromPool(player.id);
        onAiFallback();
      }
    }, timeoutSeconds * 1000);

    return () => {
      isCancelled = true;
      clearTimeout(timeoutId);
      this.removeFromPool(player.id);
    };
  }

  private static broadcastMatch(targetPlayerId: string, room: OnlineRoomData, opponent: OnlinePlayer) {
    const payload = { targetPlayerId, room, opponent };
    if (this.channel) {
      try {
        this.channel.postMessage(payload);
      } catch {}
    }
    if (this.supabaseMatchChannel) {
      try {
        this.supabaseMatchChannel.send({
          type: "broadcast",
          event: "match_pair",
          payload,
        });
      } catch {}
    }
  }

  private static getPool(): Record<string, MatchmakingTicket> {
    if (typeof window === "undefined") return memoryPool;
    try {
      return JSON.parse(window.localStorage.getItem(MATCHMAKING_STORAGE_KEY) ?? "{}");
    } catch {
      return memoryPool;
    }
  }

  private static addToPool(ticket: MatchmakingTicket) {
    memoryPool[ticket.player.id] = ticket;
    if (typeof window === "undefined") return;
    try {
      const pool = this.getPool();
      pool[ticket.player.id] = ticket;
      window.localStorage.setItem(MATCHMAKING_STORAGE_KEY, JSON.stringify(pool));
    } catch {}
  }

  private static removeFromPool(playerId: string) {
    delete memoryPool[playerId];
    if (typeof window === "undefined") return;
    try {
      const pool = this.getPool();
      delete pool[playerId];
      window.localStorage.setItem(MATCHMAKING_STORAGE_KEY, JSON.stringify(pool));
    } catch {}
  }
}
