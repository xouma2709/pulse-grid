'use client';

import { useState } from 'react';
import { Icon } from '@/components/Icon';
import {
  acceptFriendRequest,
  declineFriendRequest,
  dismissRoomInvite,
  removeFriend,
  sendFriendRequestByCode,
  signInWithGoogle,
  signOutUser,
  SocialSnapshot,
} from '@/lib/social';
import { THEMES } from '@/lib/themes';
import { RoomInvite, ThemeId } from '@/types/game';

interface SocialPanelProps {
  themeId: ThemeId;
  firebaseEnabled: boolean;
  social: SocialSnapshot;
  onAcceptInvite: (invite: RoomInvite) => void;
}

export function SocialPanel({
  themeId,
  firebaseEnabled,
  social,
  onAcceptInvite,
}: SocialPanelProps) {
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const theme = THEMES[themeId];
  const { profile, friends, incomingRequests, invites } = social;

  const handleGoogleLogin = async () => {
    setFeedback(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Échec de la connexion Google.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    try {
      await signOutUser(profile?.uid);
    } finally {
      setBusy(false);
    }
  };

  const handleCopyFriendCode = async () => {
    if (!profile) return;
    try {
      await navigator.clipboard.writeText(profile.friendCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSendFriendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setFeedback(null);
    setBusy(true);
    try {
      await sendFriendRequestByCode(profile, friendCodeInput);
      setFriendCodeInput('');
      setFeedback({ type: 'ok', text: 'Demande d’ami envoyée !' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Impossible d’envoyer la demande.',
      });
    } finally {
      setBusy(false);
    }
  };

  if (!firebaseEnabled) {
    return (
      <section
        className="rounded-2xl border p-5 text-center"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <Icon name="cloud_off" size={32} />
        <h2 className="mt-2 text-sm font-bold">Fonctions sociales en attente de Firebase</h2>
        <p className="mt-1 text-xs leading-relaxed" style={{ color: theme.colors.textSecondary }}>
          Configurez vos variables Firebase pour activer la connexion Google, la liste d’amis et les invitations en temps réel.
        </p>
      </section>
    );
  }

  if (!profile) {
    return (
      <section
        className="space-y-4 rounded-2xl border p-5"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div className="flex items-start gap-3">
          <span
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white"
            style={{ backgroundColor: theme.colors.accent }}
          >
            <Icon name="group" size={24} />
          </span>
          <div>
            <h2 className="text-base font-extrabold">Compte joueur &amp; Amis</h2>
            <p className="mt-0.5 text-xs leading-relaxed" style={{ color: theme.colors.textSecondary }}>
              Connectez-vous avec Google pour obtenir votre <strong>Code Ami</strong>, sauvegarder votre progression du <strong>Mode Histoire</strong> et inviter vos amis en 1 clic.
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className="rounded-xl px-3 py-2 text-xs font-semibold"
            style={{
              backgroundColor: feedback.type === 'err' ? theme.colors.nodeDangerBg : '#ecfdf5',
              color: feedback.type === 'err' ? '#991b1b' : '#065f46',
            }}
          >
            {feedback.text}
          </div>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleLogin}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white transition-opacity disabled:opacity-50"
          style={{ backgroundColor: theme.colors.accent }}
        >
          <Icon name="login" size={18} />
          <span>{busy ? 'Connexion...' : 'Continuer avec Google'}</span>
        </button>

        <p className="text-center text-[11px]" style={{ color: theme.colors.textSecondary }}>
          100 % optionnel — vous pouvez toujours jouer en mode invité sans compte.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-3">
      {/* Profile Card */}
      <section
        className="rounded-2xl border p-4"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {profile.photoURL ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                className="h-11 w-11 rounded-full border object-cover"
                style={{ borderColor: theme.colors.border }}
              />
            ) : (
              <span
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-sm font-black text-white"
                style={{ backgroundColor: theme.colors.accent }}
              >
                {profile.displayName.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold">{profile.displayName}</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs">
                <span className="font-mono font-bold" style={{ color: theme.colors.accent }}>
                  #{profile.friendCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyFriendCode}
                  className="inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-bold"
                  style={{ borderColor: theme.colors.border }}
                >
                  <Icon name={copiedCode ? 'check' : 'content_copy'} size={12} />
                  <span>{copiedCode ? 'Copié' : 'Copier'}</span>
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleLogout}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border"
            style={{ borderColor: theme.colors.border, color: theme.colors.textSecondary }}
            aria-label="Se déconnecter"
          >
            <Icon name="logout" size={18} />
          </button>
        </div>

        {/* Mini Stats */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div
            className="rounded-xl p-2"
            style={{ backgroundColor: theme.colors.surfaceMuted }}
          >
            <div className="text-base font-black">{profile.wins}</div>
            <div className="text-[10px] font-semibold" style={{ color: theme.colors.textSecondary }}>
              Victoires
            </div>
          </div>
          <div
            className="rounded-xl p-2"
            style={{ backgroundColor: theme.colors.surfaceMuted }}
          >
            <div className="text-base font-black">{profile.gamesPlayed}</div>
            <div className="text-[10px] font-semibold" style={{ color: theme.colors.textSecondary }}>
              Parties
            </div>
          </div>
          <div
            className="rounded-xl p-2"
            style={{ backgroundColor: theme.colors.surfaceMuted }}
          >
            <div className="text-base font-black">{profile.storyCompletedLevels.length}/5</div>
            <div className="text-[10px] font-semibold" style={{ color: theme.colors.textSecondary }}>
              Histoire
            </div>
          </div>
        </div>
      </section>

      {/* Incoming Room Invites */}
      {invites.length > 0 && (
        <section
          className="space-y-2 rounded-2xl border-2 p-3.5"
          style={{
            backgroundColor: theme.colors.accentBg,
            borderColor: theme.colors.accent,
          }}
        >
          <div className="flex items-center gap-1.5 text-xs font-extrabold" style={{ color: theme.colors.accentText }}>
            <Icon name="notifications_active" size={16} />
            <span>Invitations en cours ({invites.length})</span>
          </div>
          {invites.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center justify-between gap-2 rounded-xl border p-2.5"
              style={{
                backgroundColor: theme.colors.surfaceBg,
                borderColor: theme.colors.border,
              }}
            >
              <div className="text-xs">
                <strong>{inv.fromName}</strong> vous invite ({inv.mode === 'story' ? 'Histoire' : 'Arcade'}) ·{' '}
                <span className="font-mono font-bold">{inv.roomCode}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onAcceptInvite(inv)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                  style={{ backgroundColor: theme.colors.accent }}
                >
                  Rejoindre
                </button>
                <button
                  type="button"
                  onClick={() => void dismissRoomInvite(profile.uid, inv.id)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border"
                  style={{ borderColor: theme.colors.border }}
                  aria-label="Ignorer"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Incoming Friend Requests */}
      {incomingRequests.length > 0 && (
        <section
          className="space-y-2 rounded-2xl border p-3.5"
          style={{
            backgroundColor: theme.colors.surfaceBg,
            borderColor: theme.colors.border,
          }}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Icon name="person_add" size={16} />
            <span>Demandes d’amis ({incomingRequests.length})</span>
          </div>
          {incomingRequests.map((req) => (
            <div
              key={req.fromUid}
              className="flex items-center justify-between gap-2 rounded-xl border p-2.5"
              style={{ borderColor: theme.colors.border }}
            >
              <div className="text-xs">
                <div className="font-bold">{req.fromName}</div>
                <div className="font-mono text-[11px]" style={{ color: theme.colors.textSecondary }}>
                  #{req.fromFriendCode}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void acceptFriendRequest(profile.uid, req)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                  style={{ backgroundColor: '#0f766e' }}
                >
                  Accepter
                </button>
                <button
                  type="button"
                  onClick={() => void declineFriendRequest(profile.uid, req.fromUid)}
                  className="rounded-lg border px-2 py-1.5 text-xs font-semibold"
                  style={{ borderColor: theme.colors.border }}
                >
                  Refuser
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Add Friend by Code */}
      <section
        className="rounded-2xl border p-4"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div className="mb-2 flex items-center gap-1.5 text-xs font-bold">
          <Icon name="person_add" size={16} />
          <span>Ajouter un ami par Code Ami</span>
        </div>
        <form onSubmit={handleSendFriendRequest} className="flex gap-2">
          <input
            type="text"
            value={friendCodeInput}
            onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase().slice(0, 8))}
            placeholder="Ex. PG4K9A"
            className="flex-1 rounded-xl border px-3 py-2 font-mono text-xs font-bold uppercase outline-none"
            style={{
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.pageBg,
              color: theme.colors.textPrimary,
            }}
          />
          <button
            type="submit"
            disabled={busy || friendCodeInput.trim().length < 4}
            className="rounded-xl px-3.5 py-2 text-xs font-bold text-white disabled:opacity-45"
            style={{ backgroundColor: theme.colors.accent }}
          >
            Ajouter
          </button>
        </form>
        {feedback && (
          <p
            className="mt-2 text-xs font-semibold"
            style={{ color: feedback.type === 'err' ? '#dc2626' : '#0f766e' }}
          >
            {feedback.text}
          </p>
        )}

        {/* Friends List */}
        <div className="mt-4">
          <div className="mb-2 text-xs font-bold" style={{ color: theme.colors.textSecondary }}>
            Mes amis ({friends.length})
          </div>
          {friends.length === 0 ? (
            <p className="text-xs" style={{ color: theme.colors.textSecondary }}>
              Partagez votre code <strong className="font-mono">#{profile.friendCode}</strong> pour ajouter vos amis et les inviter en 1 clic.
            </p>
          ) : (
            <ul className="space-y-2">
              {friends.map((friend) => (
                <li
                  key={friend.uid}
                  className="flex items-center justify-between rounded-xl border px-3 py-2"
                  style={{ borderColor: theme.colors.border }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: friend.online ? '#10b981' : '#a1a1aa' }}
                      title={friend.online ? 'En ligne' : 'Hors ligne'}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">{friend.displayName}</div>
                      <div className="text-[10px]" style={{ color: theme.colors.textSecondary }}>
                        {friend.online ? 'En ligne' : 'Hors ligne'} · {friend.wins} victoire(s) · Histoire {friend.storyCompletedLevels.length}/5
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeFriend(profile.uid, friend.uid)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg"
                    style={{ color: theme.colors.textSecondary }}
                    aria-label="Retirer cet ami"
                  >
                    <Icon name="person_remove" size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
