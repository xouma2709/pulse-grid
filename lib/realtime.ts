import { get, onValue, ref, set } from 'firebase/database';
import { getRealtimeDb, isFirebaseConfigured } from '@/lib/firebase';
import {
  addPlayerToRoom,
  createInitialRoom,
  generateRoomCode,
  startGame,
} from '@/lib/gameEngine';
import { DifficultyId, GameMode, RoomState, ThemeId } from '@/types/game';

const LOCAL_ROOM_PREFIX = 'pulsegrid_room_';
const LOCAL_PLAYER_PREFIX = 'pulsegrid_player_';
const BROADCAST_CHANNEL_NAME = 'pulsegrid_realtime_sync';

export type RealtimeBackendMode = 'firebase' | 'local';

export function getRealtimeBackendMode(): RealtimeBackendMode {
  return isFirebaseConfigured() ? 'firebase' : 'local';
}

/**
 * Firebase RTDB omits empty arrays when serializing JSON.
 * Normalize every array field when reading a RoomState snapshot.
 */
function normalizeRoomState(raw: RoomState | null | undefined): RoomState | null {
  if (!raw || !raw.code) return null;
  return {
    ...raw,
    nodes: Array.isArray(raw.nodes) ? raw.nodes : [],
    edges: Array.isArray(raw.edges) ? raw.edges : [],
    players: Array.isArray(raw.players)
      ? raw.players.map((p) => ({
          ...p,
          hand: Array.isArray(p.hand) ? p.hand : [],
        }))
      : [],
    upcomingAlerts: Array.isArray(raw.upcomingAlerts) ? raw.upcomingAlerts : [],
    log: Array.isArray(raw.log) ? raw.log : [],
    messages: Array.isArray(raw.messages) ? raw.messages : [],
    stats: raw.stats ?? {
      actionsPlayed: 0,
      cascadesTriggered: 0,
      shieldsBlocked: 0,
      overloadReduced: 0,
    },
  };
}

function getLocalRoom(code: string): RoomState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_ROOM_PREFIX}${code.toUpperCase()}`);
    if (!raw) return null;
    return normalizeRoomState(JSON.parse(raw) as RoomState);
  } catch {
    return null;
  }
}

function setLocalRoom(room: RoomState): void {
  if (typeof window === 'undefined') return;
  const code = room.code.toUpperCase();
  window.localStorage.setItem(`${LOCAL_ROOM_PREFIX}${code}`, JSON.stringify(room));

  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel.postMessage({ code, room });
    channel.close();
  }
}

export function saveLocalPlayerId(roomCode: string, playerId: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(`${LOCAL_PLAYER_PREFIX}${roomCode.toUpperCase()}`, playerId);
}

export function getLocalPlayerId(roomCode: string): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(`${LOCAL_PLAYER_PREFIX}${roomCode.toUpperCase()}`);
}

export interface CreateRoomOptions {
  mode?: GameMode;
  storyLevel?: number;
  difficulty?: DifficultyId;
  autoStart?: boolean;
  uid?: string;
}

export async function createRoom(
  hostName: string,
  theme: ThemeId,
  options?: CreateRoomOptions
): Promise<{ room: RoomState; playerId: string }> {
  const db = getRealtimeDb();
  let code = generateRoomCode(Date.now());

  if (db) {
    // Ensure uniqueness in Firebase RTDB
    for (let attempt = 0; attempt < 5; attempt++) {
      const snap = await get(ref(db, `rooms/${code}`));
      if (!snap.exists()) break;
      code = generateRoomCode(Date.now() + attempt * 997);
    }
    const { room: initial, playerId } = createInitialRoom(code, hostName, theme, Date.now(), options);
    const room = options?.autoStart ? startGame(initial, Date.now()) : initial;
    await set(ref(db, `rooms/${code}`), room);
    saveLocalPlayerId(code, playerId);
    return { room, playerId };
  }

  // Local fallback mode
  const { room: initial, playerId } = createInitialRoom(code, hostName, theme, Date.now(), options);
  const room = options?.autoStart ? startGame(initial, Date.now()) : initial;
  setLocalRoom(room);
  saveLocalPlayerId(code, playerId);
  return { room, playerId };
}

export async function joinRoom(
  rawCode: string,
  playerName: string
): Promise<{ room: RoomState; playerId: string }> {
  const code = rawCode.trim().toUpperCase();
  if (code.length !== 4) {
    throw new Error('Le code du salon doit contenir exactement 4 caractères.');
  }

  const db = getRealtimeDb();
  let existing: RoomState | null = null;

  if (db) {
    const snap = await get(ref(db, `rooms/${code}`));
    existing = snap.exists() ? normalizeRoomState(snap.val() as RoomState) : null;
  } else {
    existing = getLocalRoom(code);
  }

  if (!existing) {
    throw new Error(`Salon "${code}" introuvable.`);
  }

  // If this device already has a player in this room, reconnect directly
  const savedPlayerId = getLocalPlayerId(code);
  if (savedPlayerId && existing.players.some((p) => p.id === savedPlayerId)) {
    return { room: existing, playerId: savedPlayerId };
  }

  const { room: updated, playerId } = addPlayerToRoom(existing, playerName);
  await saveRoomState(updated);
  saveLocalPlayerId(code, playerId);
  return { room: updated, playerId };
}

export async function addLocalTeammate(
  room: RoomState,
  name: string
): Promise<{ room: RoomState; playerId: string }> {
  const { room: updated, playerId } = addPlayerToRoom(room, name);
  await saveRoomState(updated);
  return { room: updated, playerId };
}

export async function saveRoomState(room: RoomState): Promise<void> {
  const code = room.code.toUpperCase();
  const db = getRealtimeDb();
  if (db) {
    await set(ref(db, `rooms/${code}`), room);
    return;
  }
  setLocalRoom(room);
}

export function subscribeRoom(
  rawCode: string,
  onUpdate: (room: RoomState | null) => void
): () => void {
  const code = rawCode.trim().toUpperCase();
  const db = getRealtimeDb();

  if (db) {
    const roomRef = ref(db, `rooms/${code}`);
    const unsubscribe = onValue(roomRef, (snapshot) => {
      if (!snapshot.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(normalizeRoomState(snapshot.val() as RoomState));
    });
    return () => unsubscribe();
  }

  // Local fallback mode: initial read + BroadcastChannel + storage event
  onUpdate(getLocalRoom(code));

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel.onmessage = (event) => {
      if (event.data && event.data.code === code) {
        onUpdate(normalizeRoomState(event.data.room as RoomState));
      }
    };
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === `${LOCAL_ROOM_PREFIX}${code}`) {
      onUpdate(getLocalRoom(code));
    }
  };
  window.addEventListener('storage', handleStorage);

  return () => {
    if (channel) channel.close();
    window.removeEventListener('storage', handleStorage);
  };
}
