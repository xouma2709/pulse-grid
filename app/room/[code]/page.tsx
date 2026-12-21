'use client';

import { Suspense, use, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EndScreenView } from '@/components/EndScreenView';
import { GameView } from '@/components/GameView';
import { Icon } from '@/components/Icon';
import { LobbyView } from '@/components/LobbyView';
import {
  addChatMessage,
  performFreeMove,
  playCardAction,
  startGame,
  updateRoomSettings,
} from '@/lib/gameEngine';
import {
  addLocalTeammate,
  getLocalPlayerId,
  getRealtimeBackendMode,
  joinRoom,
  saveLocalPlayerId,
  saveRoomState,
  subscribeRoom,
} from '@/lib/realtime';
import {
  ensureUserProfile,
  recordGameOutcome,
  sendRoomInvite,
  SocialSnapshot,
  subscribeAuthUser,
  subscribeSocialState,
} from '@/lib/social';
import { THEMES } from '@/lib/themes';
import { RoomState, ThemeId } from '@/types/game';

interface RoomPageProps {
  params: Promise<{ code: string }>;
}

export default function RoomPage({ params }: RoomPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-[#f6f5f2] px-4 text-[#18181b]">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="sync" size={20} className="animate-spin" />
            <span>Chargement du salon...</span>
          </div>
        </main>
      }
    >
      <RoomPageInner params={params} />
    </Suspense>
  );
}

function RoomPageInner({ params }: RoomPageProps) {
  const { code } = use(params);
  const normalizedCode = code.toUpperCase();
  const router = useRouter();

  const [room, setRoom] = useState<RoomState | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [localPlayerId, setLocalPlayerId] = useState<string | null>(() =>
    getLocalPlayerId(normalizedCode)
  );
  const [joinName, setJoinName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [social, setSocial] = useState<SocialSnapshot>({
    profile: null,
    friends: [],
    incomingRequests: [],
    invites: [],
  });
  const recordedResultRef = useRef<string | null>(null);

  const backendMode = getRealtimeBackendMode();

  useEffect(() => {
    const unsubscribe = subscribeRoom(normalizedCode, (nextRoom) => {
      setRoom(nextRoom);
      setLoaded(true);
    });
    return () => unsubscribe();
  }, [normalizedCode]);

  useEffect(() => {
    let unsubSocial: (() => void) | null = null;
    const unsubAuth = subscribeAuthUser((user) => {
      if (unsubSocial) {
        unsubSocial();
        unsubSocial = null;
      }
      if (!user) {
        setSocial({ profile: null, friends: [], incomingRequests: [], invites: [] });
        return;
      }
      void ensureUserProfile(user).then((prof) => {
        if (prof?.displayName) {
          setJoinName((prev) => prev || prof.displayName);
        }
      });
      unsubSocial = subscribeSocialState(user.uid, (snap) => {
        setSocial(snap);
        if (snap.profile?.displayName) {
          setJoinName((prev) => prev || snap.profile!.displayName);
        }
      });
    });
    return () => {
      unsubAuth();
      if (unsubSocial) unsubSocial();
    };
  }, []);

  // Automatically record stats & Story progress once per finished match
  useEffect(() => {
    if (!room) return;
    if (room.phase === 'won' || room.phase === 'lost') {
      const outcomeKey = `${room.code}_${room.phase}_${room.turn}_${room.stats.actionsPlayed}`;
      if (recordedResultRef.current !== outcomeKey) {
        recordedResultRef.current = outcomeKey;
        void recordGameOutcome(
          social.profile?.uid ?? null,
          room.phase === 'won',
          room.mode,
          room.storyLevel
        );
      }
    }
  }, [room, social.profile?.uid]);

  const theme = THEMES[room?.theme ?? 'network'];

  const handleUpdateSettings = async (
    patch: Partial<Pick<RoomState, 'mode' | 'storyLevel' | 'difficulty' | 'theme'>>
  ) => {
    if (!room) return;
    setError(null);
    const updated = updateRoomSettings(room, patch);
    await saveRoomState(updated);
  };

  const handleAddLocalTeammate = async (name: string) => {
    if (!room) return;
    setError(null);
    try {
      await addLocalTeammate(room, name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’ajouter un joueur.');
    }
  };

  const handleInviteFriend = async (friendUid: string) => {
    if (!room || !social.profile) return;
    setError(null);
    try {
      await sendRoomInvite(social.profile, friendUid, room.code, room.theme, room.mode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invitation impossible.');
    }
  };

  const handleSendChat = async (text: string) => {
    if (!room) return;
    const me = room.players.find((p) => p.id === localPlayerId) ?? room.players[0];
    if (!me) return;
    const updated = addChatMessage(room, me.name, me.color, text);
    await saveRoomState(updated);
  };

  const handleStartGame = async () => {
    if (!room) return;
    setError(null);
    try {
      const started = startGame(room, Date.now());
      await saveRoomState(started);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de lancer la partie.');
    }
  };

  const handleFreeMove = async (playerId: string, targetNodeId: string) => {
    if (!room) return;
    setError(null);
    try {
      const next = performFreeMove(room, playerId, targetNodeId);
      await saveRoomState(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Déplacement impossible.');
    }
  };

  const handlePlayCard = async (
    playerId: string,
    cardId: string,
    targetNodeId: string,
    secondaryTargetId?: string
  ) => {
    if (!room) return;
    setError(null);
    try {
      const next = playCardAction(room, playerId, cardId, targetNodeId, secondaryTargetId);
      await saveRoomState(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action invalide.');
    }
  };

  const handleChangeTheme = async (nextTheme: ThemeId) => {
    if (!room) return;
    const updated = updateRoomSettings(room, { theme: nextTheme });
    await saveRoomState(updated);
  };

  const handleSwitchLocalSeat = (playerId: string) => {
    saveLocalPlayerId(normalizedCode, playerId);
    setLocalPlayerId(playerId);
  };

  const handleReplay = async () => {
    if (!room) return;
    const restarted = startGame(room, Date.now());
    await saveRoomState(restarted);
  };

  const handleNextStoryLevel = async () => {
    if (!room) return;
    const bumped = updateRoomSettings(room, { storyLevel: room.storyLevel + 1 });
    const started = startGame(bumped, Date.now());
    await saveRoomState(started);
  };

  const handleBackToLobby = async () => {
    if (!room) return;
    await saveRoomState({
      ...room,
      phase: 'lobby',
      updatedAt: Date.now(),
    });
  };

  const handleDirectJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinName.trim()) return;
    setError(null);
    try {
      const { playerId } = await joinRoom(normalizedCode, joinName.trim());
      setLocalPlayerId(playerId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de rejoindre le salon.');
    }
  };

  if (!loaded) {
    return (
      <main
        className="flex min-h-dvh items-center justify-center px-4"
        style={{ backgroundColor: theme.colors.pageBg, color: theme.colors.textPrimary }}
      >
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="sync" size={20} className="animate-spin" />
          <span>Connexion au salon {normalizedCode}...</span>
        </div>
      </main>
    );
  }

  if (!room) {
    return (
      <main
        className="flex min-h-dvh items-center justify-center px-4"
        style={{ backgroundColor: theme.colors.pageBg, color: theme.colors.textPrimary }}
      >
        <div
          className="w-full max-w-sm rounded-2xl border p-6 text-center"
          style={{
            backgroundColor: theme.colors.surfaceBg,
            borderColor: theme.colors.border,
          }}
        >
          <Icon name="search_off" size={36} />
          <h1 className="mt-2 text-lg font-bold">Salon introuvable</h1>
          <p className="mt-1 text-sm" style={{ color: theme.colors.textSecondary }}>
            Le code <span className="font-mono font-bold">{normalizedCode}</span> n’existe pas ou a expiré.
          </p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="mt-4 w-full rounded-xl py-2.5 text-sm font-bold text-white"
            style={{ backgroundColor: theme.colors.accent }}
          >
            Retour à l’accueil
          </button>
        </div>
      </main>
    );
  }

  const isKnownPlayer = Boolean(
    localPlayerId && room.players.some((p) => p.id === localPlayerId)
  );

  if (!isKnownPlayer && room.phase === 'lobby' && room.players.length < 4) {
    return (
      <main
        className="flex min-h-dvh items-center justify-center px-4"
        style={{ backgroundColor: theme.colors.pageBg, color: theme.colors.textPrimary }}
      >
        <form
          onSubmit={handleDirectJoin}
          className="w-full max-w-sm rounded-2xl border p-5"
          style={{
            backgroundColor: theme.colors.surfaceBg,
            borderColor: theme.colors.border,
          }}
        >
          <div className="flex items-center gap-2 text-base font-bold">
            <Icon name="login" size={20} />
            <span>Rejoindre le salon {room.code}</span>
          </div>
          <p className="mt-1 text-xs" style={{ color: theme.colors.textSecondary }}>
            {room.players.length} joueur(s) déjà connecté(s). Choisissez votre pseudo.
          </p>
          <input
            type="text"
            value={joinName}
            onChange={(e) => setJoinName(e.target.value)}
            placeholder="Votre pseudo"
            maxLength={18}
            className="mt-3 w-full rounded-xl border px-3.5 py-2.5 text-sm font-medium outline-none"
            style={{
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.pageBg,
              color: theme.colors.textPrimary,
            }}
          />
          {error && <p className="mt-2 text-xs font-semibold text-red-600">{error}</p>}
          <button
            type="submit"
            className="mt-3 w-full rounded-xl py-2.5 text-sm font-bold text-white"
            style={{ backgroundColor: theme.colors.accent }}
          >
            Entrer dans le salon
          </button>
        </form>
      </main>
    );
  }

  return (
    <main
      className="min-h-dvh px-3.5 py-4 transition-colors duration-200"
      style={{
        backgroundColor: theme.colors.pageBg,
        color: theme.colors.textPrimary,
      }}
    >
      {error && (
        <div
          className="mx-auto mb-3 flex w-full max-w-lg items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold"
          style={{
            backgroundColor: theme.colors.nodeDangerBg,
            color: '#991b1b',
          }}
        >
          <Icon name="error" size={16} />
          <span>{error}</span>
        </div>
      )}

      {room.phase === 'lobby' && (
        <LobbyView
          room={room}
          localPlayerId={localPlayerId}
          backendMode={backendMode}
          friends={social.friends}
          onInviteFriend={handleInviteFriend}
          onSendChat={handleSendChat}
          onUpdateSettings={handleUpdateSettings}
          onAddLocalTeammate={handleAddLocalTeammate}
          onStartGame={handleStartGame}
          onLeave={() => router.push('/')}
        />
      )}

      {room.phase === 'playing' && (
        <GameView
          room={room}
          localPlayerId={localPlayerId}
          backendMode={backendMode}
          onFreeMove={handleFreeMove}
          onPlayCard={handlePlayCard}
          onChangeTheme={handleChangeTheme}
          onSwitchLocalSeat={handleSwitchLocalSeat}
          onSendChat={handleSendChat}
        />
      )}

      {(room.phase === 'won' || room.phase === 'lost') && (
        <EndScreenView
          room={room}
          onReplay={handleReplay}
          onNextStoryLevel={handleNextStoryLevel}
          onBackToLobby={handleBackToLobby}
        />
      )}
    </main>
  );
}
