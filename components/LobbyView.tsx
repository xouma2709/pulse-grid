'use client';

import { useState } from 'react';
import { Icon } from '@/components/Icon';
import { QuickChatBar } from '@/components/QuickChatBar';
import { ThemePicker } from '@/components/ThemePicker';
import { getStoryLevel, STORY_LEVELS } from '@/lib/levels';
import { RealtimeBackendMode } from '@/lib/realtime';
import { DIFFICULTY_LIST, THEMES } from '@/lib/themes';
import { DifficultyId, GameMode, RoomState, ThemeId, UserProfile } from '@/types/game';

interface LobbyViewProps {
  room: RoomState;
  localPlayerId: string | null;
  backendMode: RealtimeBackendMode;
  friends: UserProfile[];
  onInviteFriend: (friendUid: string) => Promise<void>;
  onSendChat: (text: string) => void;
  onUpdateSettings: (
    patch: Partial<Pick<RoomState, 'mode' | 'storyLevel' | 'difficulty' | 'theme'>>
  ) => void;
  onAddLocalTeammate: (name: string) => void;
  onStartGame: () => void;
  onLeave: () => void;
}

export function LobbyView({
  room,
  localPlayerId,
  backendMode,
  friends,
  onInviteFriend,
  onSendChat,
  onUpdateSettings,
  onAddLocalTeammate,
  onStartGame,
  onLeave,
}: LobbyViewProps) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [invitedUids, setInvitedUids] = useState<string[]>([]);
  const [botName, setBotName] = useState('');

  const theme = THEMES[room.theme];
  const localPlayer = room.players.find((p) => p.id === localPlayerId);
  const canConfigure = Boolean(localPlayer?.isHost || backendMode === 'local');
  const canStart = canConfigure && room.players.length >= 1;
  const activeStory = getStoryLevel(room.storyLevel);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleShareLink = async () => {
    const shareUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/room/${room.code}` : '';
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'PulseGrid — Rejoins mon salon',
          text: `Rejoins ma partie PulseGrid ! Code : ${room.code}`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setShared(true);
      setTimeout(() => setShared(false), 1800);
    } catch {
      // ignore cancelled share
    }
  };

  const handleInvite = async (friendUid: string) => {
    await onInviteFriend(friendUid);
    setInvitedUids((prev) => (prev.includes(friendUid) ? prev : [...prev, friendUid]));
  };

  const handleAddLocal = () => {
    const fallbackName = `Équipier ${room.players.length + 1}`;
    onAddLocalTeammate(botName.trim() || fallbackName);
    setBotName('');
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 pb-8">
      {/* Header & Room Code + Share Link */}
      <header
        className="flex items-center justify-between gap-2 rounded-2xl border p-4"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium" style={{ color: theme.colors.textSecondary }}>
            <Icon name={backendMode === 'firebase' ? 'wifi' : 'devices'} size={15} />
            <span>
              {backendMode === 'firebase' ? 'Firebase temps réel' : 'Mode local'}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-2xl font-black tracking-[0.2em]" style={{ color: theme.colors.textPrimary }}>
              {room.code}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold"
              style={{
                borderColor: theme.colors.border,
                backgroundColor: copied ? theme.colors.accentBg : theme.colors.surfaceMuted,
                color: copied ? theme.colors.accentText : theme.colors.textPrimary,
              }}
            >
              <Icon name={copied ? 'check' : 'content_copy'} size={14} />
              <span>{copied ? 'Copié' : 'Code'}</span>
            </button>
            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold"
              style={{
                borderColor: theme.colors.accent,
                backgroundColor: theme.colors.accentBg,
                color: theme.colors.accentText,
              }}
            >
              <Icon name={shared ? 'check' : 'share'} size={14} />
              <span>{shared ? 'Lien copié' : 'Partager'}</span>
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={onLeave}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
          style={{
            borderColor: theme.colors.border,
            color: theme.colors.textSecondary,
          }}
          aria-label="Quitter le salon"
        >
          <Icon name="logout" size={18} />
        </button>
      </header>

      {/* Players */}
      <section
        className="rounded-2xl border p-4"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold" style={{ color: theme.colors.textPrimary }}>
            <Icon name="group" size={18} />
            <span>Équipe ({room.players.length}/4)</span>
          </div>
          <span className="text-xs" style={{ color: theme.colors.textSecondary }}>
            1 joueur (Solo) ou 2–4 (Coop)
          </span>
        </div>

        <ul className="mt-3 space-y-2">
          {room.players.map((player) => {
            const isMe = player.id === localPlayerId;
            return (
              <li
                key={player.id}
                className="flex items-center justify-between rounded-xl border px-3 py-2"
                style={{
                  borderColor: theme.colors.border,
                  backgroundColor: isMe ? theme.colors.surfaceMuted : 'transparent',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: player.color }}
                  >
                    {player.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="text-sm font-semibold" style={{ color: theme.colors.textPrimary }}>
                    {player.name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  {player.isHost && (
                    <span
                      className="rounded-md px-2 py-0.5"
                      style={{
                        backgroundColor: theme.colors.accentBg,
                        color: theme.colors.accentText,
                      }}
                    >
                      Hôte
                    </span>
                  )}
                  {isMe && <span style={{ color: theme.colors.textSecondary }}>Vous</span>}
                </div>
              </li>
            );
          })}
        </ul>

        {backendMode === 'local' && room.players.length < 4 && (
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={botName}
              onChange={(e) => setBotName(e.target.value)}
              placeholder={`Pseudo équipier ${room.players.length + 1}`}
              maxLength={18}
              className="flex-1 rounded-xl border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surfaceBg,
                color: theme.colors.textPrimary,
              }}
            />
            <button
              type="button"
              onClick={handleAddLocal}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold"
              style={{
                borderColor: theme.colors.accent,
                color: theme.colors.accent,
                backgroundColor: theme.colors.accentBg,
              }}
            >
              <Icon name="person_add" size={16} />
              <span>Ajouter</span>
            </button>
          </div>
        )}
      </section>

      {/* Invite Friends (Google signed-in users) */}
      {friends.length > 0 && room.players.length < 4 && (
        <section
          className="rounded-2xl border p-4"
          style={{
            backgroundColor: theme.colors.surfaceBg,
            borderColor: theme.colors.border,
          }}
        >
          <div className="mb-2.5 flex items-center gap-2 text-sm font-bold">
            <Icon name="person_add" size={18} />
            <span>Inviter un ami</span>
          </div>
          <ul className="space-y-2">
            {friends.map((friend) => {
              const alreadyInvited = invitedUids.includes(friend.uid);
              const alreadyInRoom = room.players.some((p) => p.uid === friend.uid);
              return (
                <li
                  key={friend.uid}
                  className="flex items-center justify-between rounded-xl border px-3 py-2"
                  style={{ borderColor: theme.colors.border }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: friend.online ? '#10b981' : '#a1a1aa' }}
                    />
                    <span className="truncate text-xs font-bold">{friend.displayName}</span>
                  </div>
                  <button
                    type="button"
                    disabled={alreadyInvited || alreadyInRoom}
                    onClick={() => void handleInvite(friend.uid)}
                    className="rounded-lg px-2.5 py-1 text-xs font-bold text-white disabled:opacity-50"
                    style={{
                      backgroundColor: alreadyInRoom || alreadyInvited ? '#0f766e' : theme.colors.accent,
                    }}
                  >
                    {alreadyInRoom ? 'Présent' : alreadyInvited ? 'Invité' : 'Inviter'}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Mode Selection */}
      <section
        className="rounded-2xl border p-4"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div className="flex items-center gap-2 text-sm font-bold" style={{ color: theme.colors.textPrimary }}>
          <Icon name="sports_esports" size={18} />
          <span>Mode de jeu</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {(['story', 'arcade'] as GameMode[]).map((mode) => {
            const selected = room.mode === mode;
            return (
              <button
                key={mode}
                type="button"
                disabled={!canConfigure}
                onClick={() => onUpdateSettings({ mode })}
                className="flex flex-col gap-1 rounded-xl border p-3 text-left transition-colors disabled:opacity-60"
                style={{
                  borderColor: selected ? theme.colors.accent : theme.colors.border,
                  backgroundColor: selected ? theme.colors.accentBg : 'transparent',
                  color: selected ? theme.colors.accentText : theme.colors.textPrimary,
                }}
              >
                <div className="flex items-center gap-1.5 text-sm font-bold">
                  <Icon name={mode === 'arcade' ? 'casino' : 'auto_stories'} size={18} />
                  <span>{mode === 'arcade' ? 'Mode Arcade' : 'Mode Histoire'}</span>
                </div>
                <p className="text-xs opacity-85">
                  {mode === 'arcade'
                    ? 'Graphe aléatoire à chaque partie'
                    : 'Campagne de 5 scénarios progressifs'}
                </p>
              </button>
            );
          })}
        </div>

        {room.mode === 'story' && (
          <div className="mt-3 space-y-2.5">
            <div className="grid grid-cols-5 gap-1.5">
              {STORY_LEVELS.map((lvl) => {
                const selected = room.storyLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    disabled={!canConfigure}
                    onClick={() => onUpdateSettings({ storyLevel: lvl.id })}
                    className="rounded-lg border py-2 text-xs font-bold transition-colors disabled:opacity-60"
                    style={{
                      borderColor: selected ? theme.colors.accent : theme.colors.border,
                      backgroundColor: selected ? theme.colors.accent : theme.colors.surfaceMuted,
                      color: selected ? '#ffffff' : theme.colors.textPrimary,
                    }}
                  >
                    Niv. {lvl.id}
                  </button>
                );
              })}
            </div>
            <div
              className="rounded-xl border p-3 text-xs leading-relaxed"
              style={{
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surfaceMuted,
                color: theme.colors.textPrimary,
              }}
            >
              <div className="font-bold">{activeStory.title}</div>
              <p className="mt-1" style={{ color: theme.colors.textSecondary }}>
                {activeStory.briefingByTheme[room.theme]}
              </p>
              <div className="mt-2 flex items-center gap-1.5 font-semibold" style={{ color: theme.colors.accentText }}>
                <Icon name="flag" size={14} />
                <span>{activeStory.objectiveByTheme[room.theme]}</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Difficulty */}
      <section
        className="rounded-2xl border p-4"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div className="flex items-center gap-2 text-sm font-bold" style={{ color: theme.colors.textPrimary }}>
          <Icon name="tune" size={18} />
          <span>Difficulté</span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {DIFFICULTY_LIST.map((diff) => {
            const selected = room.difficulty === diff.id;
            return (
              <button
                key={diff.id}
                type="button"
                disabled={!canConfigure}
                onClick={() => onUpdateSettings({ difficulty: diff.id as DifficultyId })}
                className="rounded-xl border px-2.5 py-2 text-center transition-colors disabled:opacity-60"
                style={{
                  borderColor: selected ? theme.colors.accent : theme.colors.border,
                  backgroundColor: selected ? theme.colors.accentBg : 'transparent',
                  color: selected ? theme.colors.accentText : theme.colors.textPrimary,
                }}
              >
                <div className="text-sm font-bold">{diff.label}</div>
                <div className="mt-0.5 text-[11px] opacity-80">{diff.maxFailedNodes} pannes max</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Theme */}
      <section
        className="rounded-2xl border p-4"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div className="mb-3 flex items-center gap-2 text-sm font-bold" style={{ color: theme.colors.textPrimary }}>
          <Icon name="palette" size={18} />
          <span>Ambiance</span>
        </div>
        <ThemePicker
          value={room.theme}
          onChange={(t: ThemeId) => onUpdateSettings({ theme: t })}
          compact
        />
      </section>

      {/* Lobby Chat */}
      <QuickChatBar messages={room.messages ?? []} themeId={room.theme} onSend={onSendChat} />

      {/* Launch Button */}
      <button
        type="button"
        disabled={!canStart}
        onClick={onStartGame}
        className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-bold text-white shadow-sm transition-opacity disabled:opacity-45"
        style={{ backgroundColor: theme.colors.accent }}
      >
        <Icon name="play_arrow" size={22} />
        <span>
          {!canConfigure
            ? 'En attente de l’hôte...'
            : room.players.length === 1
              ? 'Lancer en Solo'
              : `Lancer à ${room.players.length} joueurs`}
        </span>
      </button>
    </div>
  );
}
