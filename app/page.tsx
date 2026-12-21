'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { InstallPwaButton } from '@/components/InstallPwaButton';
import { RulesModal } from '@/components/RulesModal';
import { SocialPanel } from '@/components/SocialPanel';
import { ThemePicker } from '@/components/ThemePicker';
import { getStoryLevel, STORY_LEVELS } from '@/lib/levels';
import { createRoom, getRealtimeBackendMode, joinRoom } from '@/lib/realtime';
import {
  dismissRoomInvite,
  ensureUserProfile,
  getLocalStoryProgress,
  signInWithGoogle,
  SocialSnapshot,
  subscribeAuthUser,
  subscribeSocialState,
} from '@/lib/social';
import { DIFFICULTY_LIST, THEMES } from '@/lib/themes';
import { DifficultyId, RoomInvite, ThemeId } from '@/types/game';

type HomeTab = 'story' | 'arcade' | 'social';

export default function HomePage() {
  const router = useRouter();
  const [homeTab, setHomeTab] = useState<HomeTab>('story');
  const [themeId, setThemeId] = useState<ThemeId>('network');
  const [difficulty, setDifficulty] = useState<DifficultyId>('medium');
  const [storyLevel, setStoryLevel] = useState<number>(1);
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const [social, setSocial] = useState<SocialSnapshot>({
    profile: null,
    friends: [],
    incomingRequests: [],
    invites: [],
  });
  const [localStoryDone] = useState<number[]>(() => getLocalStoryProgress());

  const theme = THEMES[themeId];
  const backendMode = getRealtimeBackendMode();
  const firebaseEnabled = backendMode === 'firebase';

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
      void ensureUserProfile(user).then((profile) => {
        if (profile?.displayName) {
          setPlayerName((prev) => prev || profile.displayName);
        }
      });
      unsubSocial = subscribeSocialState(user.uid, (snap) => {
        setSocial(snap);
        if (snap.profile?.displayName) {
          setPlayerName((prev) => prev || snap.profile!.displayName);
        }
      });
    });

    return () => {
      unsubAuth();
      if (unsubSocial) unsubSocial();
    };
  }, []);

  const completedStoryLevels = new Set([
    ...localStoryDone,
    ...(social.profile?.storyCompletedLevels ?? []),
  ]);

  const effectiveName = playerName.trim() || social.profile?.displayName || 'Joueur 1';
  const socialNotifCount = social.incomingRequests.length + social.invites.length;
  const activeStory = getStoryLevel(storyLevel);

  const handleLaunch = async (opts: {
    mode: 'story' | 'arcade';
    solo: boolean;
  }) => {
    setError(null);
    setLoading(true);
    try {
      const { room } = await createRoom(effectiveName, themeId, {
        mode: opts.mode,
        storyLevel,
        difficulty,
        autoStart: opts.solo,
        uid: social.profile?.uid,
      });
      router.push(`/room/${room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
      setLoading(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!roomCode.trim()) {
      setError('Entrez le code à 4 caractères du salon.');
      return;
    }
    setLoading(true);
    try {
      const { room } = await joinRoom(roomCode, effectiveName);
      router.push(`/room/${room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de rejoindre ce salon.');
      setLoading(false);
    }
  };

  const handleAcceptInvite = async (invite: RoomInvite) => {
    setError(null);
    setLoading(true);
    try {
      if (social.profile) {
        await dismissRoomInvite(social.profile.uid, invite.id);
      }
      const { room } = await joinRoom(invite.roomCode, effectiveName);
      router.push(`/room/${room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invitation expirée ou salon complet.');
      setLoading(false);
    }
  };

  const handleQuickGoogleSignIn = async () => {
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion Google impossible.');
    }
  };

  return (
    <main
      className="min-h-dvh px-4 py-5 transition-colors duration-200"
      style={{
        backgroundColor: theme.colors.pageBg,
        color: theme.colors.textPrimary,
      }}
    >
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 pb-8">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: theme.colors.accent }}
            >
              <Icon name={theme.icon} size={22} />
            </span>
            <div>
              <h1 className="text-xl font-black tracking-tight leading-none">PulseGrid</h1>
              <p className="mt-0.5 text-xs font-medium" style={{ color: theme.colors.textSecondary }}>
                Solo &amp; Coop · 1 à 4 joueurs · 10-20 min
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => router.push('/tutorial')}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold"
              style={{
                backgroundColor: theme.colors.accentBg,
                borderColor: theme.colors.accent,
                color: theme.colors.accentText,
              }}
            >
              <Icon name="school" size={16} />
              <span>Tutoriel</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold"
              style={{
                backgroundColor: theme.colors.surfaceBg,
                borderColor: theme.colors.border,
                color: theme.colors.textPrimary,
              }}
              aria-label="Règles"
            >
              <Icon name="menu_book" size={16} />
            </button>
          </div>
        </div>

        {/* Google Account Compact Bar */}
        {firebaseEnabled && (
          <div
            className="flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5"
            style={{
              backgroundColor: theme.colors.surfaceBg,
              borderColor: theme.colors.border,
            }}
          >
            {social.profile ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  {social.profile.photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={social.profile.photoURL}
                      alt={social.profile.displayName}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <span
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: theme.colors.accent }}
                    >
                      {social.profile.displayName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{social.profile.displayName}</div>
                    <div className="text-[11px]" style={{ color: theme.colors.textSecondary }}>
                      <span className="font-mono font-bold">#{social.profile.friendCode}</span> ·{' '}
                      {social.friends.length} ami(s) · {social.profile.wins} victoire(s)
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setHomeTab('social')}
                  className="relative inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold"
                  style={{
                    borderColor: theme.colors.border,
                    backgroundColor: theme.colors.surfaceMuted,
                  }}
                >
                  <Icon name="group" size={15} />
                  <span>Amis</span>
                  {socialNotifCount > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white">
                      {socialNotifCount}
                    </span>
                  )}
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs" style={{ color: theme.colors.textSecondary }}>
                  <Icon name="account_circle" size={20} />
                  <span>Connectez-vous pour vos amis et votre campagne</span>
                </div>
                <button
                  type="button"
                  onClick={handleQuickGoogleSignIn}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-white"
                  style={{ backgroundColor: theme.colors.accent }}
                >
                  <Icon name="login" size={14} />
                  <span>Google</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* Live Room Invite Alert Banner */}
        {social.invites.length > 0 && (
          <div
            className="flex items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5"
            style={{
              backgroundColor: theme.colors.accentBg,
              borderColor: theme.colors.accent,
              color: theme.colors.accentText,
            }}
          >
            <div className="flex items-center gap-2 text-xs font-bold min-w-0">
              <Icon name="notifications_active" size={18} className="shrink-0" />
              <span className="truncate">
                {social.invites[0].fromName} vous invite dans le salon {social.invites[0].roomCode}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleAcceptInvite(social.invites[0])}
              className="shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold text-white"
              style={{ backgroundColor: theme.colors.accent }}
            >
              Rejoindre
            </button>
          </div>
        )}

        {/* Main Navigation Tabs: Histoire / Arcade / Amis */}
        <div
          className="grid grid-cols-3 rounded-2xl p-1 border"
          style={{
            backgroundColor: theme.colors.surfaceMuted,
            borderColor: theme.colors.border,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setHomeTab('story');
              setError(null);
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-colors"
            style={{
              backgroundColor: homeTab === 'story' ? theme.colors.surfaceBg : 'transparent',
              color: theme.colors.textPrimary,
            }}
          >
            <Icon name="auto_stories" size={16} />
            <span>Histoire</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setHomeTab('arcade');
              setError(null);
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-colors"
            style={{
              backgroundColor: homeTab === 'arcade' ? theme.colors.surfaceBg : 'transparent',
              color: theme.colors.textPrimary,
            }}
          >
            <Icon name="casino" size={16} />
            <span>Arcade</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setHomeTab('social');
              setError(null);
            }}
            className="relative flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-colors"
            style={{
              backgroundColor: homeTab === 'social' ? theme.colors.surfaceBg : 'transparent',
              color: theme.colors.textPrimary,
            }}
          >
            <Icon name="group" size={16} />
            <span>Amis</span>
            {socialNotifCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white">
                {socialNotifCount}
              </span>
            )}
          </button>
        </div>

        {/* Pseudo Input (shared for Story & Arcade tabs) */}
        {homeTab !== 'social' && (
          <div
            className="rounded-2xl border p-3.5"
            style={{
              backgroundColor: theme.colors.surfaceBg,
              borderColor: theme.colors.border,
            }}
          >
            <label
              htmlFor="playerName"
              className="mb-1 block text-xs font-bold"
              style={{ color: theme.colors.textSecondary }}
            >
              Votre pseudo
            </label>
            <input
              id="playerName"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Ex. Camille"
              maxLength={18}
              autoComplete="nickname"
              className="w-full rounded-xl border px-3.5 py-2 text-sm font-medium outline-none"
              style={{
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.pageBg,
                color: theme.colors.textPrimary,
              }}
            />
          </div>
        )}

        {error && (
          <div
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold"
            style={{
              backgroundColor: theme.colors.nodeDangerBg,
              color: '#991b1b',
            }}
          >
            <Icon name="error" size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* TAB 1: MODE HISTOIRE (Solo ou Coop) */}
        {homeTab === 'story' && (
          <section
            className="space-y-4 rounded-2xl border p-4"
            style={{
              backgroundColor: theme.colors.surfaceBg,
              borderColor: theme.colors.border,
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-sm font-extrabold">
                <Icon name="auto_stories" size={18} />
                <span>Campagne Histoire (5 niveaux)</span>
              </div>
              <span className="text-xs font-bold" style={{ color: theme.colors.accent }}>
                {completedStoryLevels.size}/5 terminés
              </span>
            </div>

            {/* 5 Level Buttons */}
            <div className="grid grid-cols-5 gap-1.5">
              {STORY_LEVELS.map((lvl) => {
                const selected = storyLevel === lvl.id;
                const done = completedStoryLevels.has(lvl.id);
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setStoryLevel(lvl.id)}
                    className="flex flex-col items-center justify-center rounded-xl border py-2 text-xs font-bold transition-colors"
                    style={{
                      borderColor: selected ? theme.colors.accent : theme.colors.border,
                      backgroundColor: selected ? theme.colors.accent : theme.colors.surfaceMuted,
                      color: selected ? '#ffffff' : theme.colors.textPrimary,
                    }}
                  >
                    <span>Niv. {lvl.id}</span>
                    {done && (
                      <Icon
                        name="check_circle"
                        size={13}
                        filled
                        className="mt-0.5"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Story Briefing */}
            <div
              className="rounded-xl border p-3 text-xs leading-relaxed"
              style={{
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surfaceMuted,
              }}
            >
              <div className="font-extrabold">{activeStory.title}</div>
              <p className="mt-1" style={{ color: theme.colors.textSecondary }}>
                {activeStory.briefingByTheme[themeId]}
              </p>
              <div
                className="mt-2 flex items-center gap-1.5 font-bold"
                style={{ color: theme.colors.accentText }}
              >
                <Icon name="flag" size={14} />
                <span>{activeStory.objectiveByTheme[themeId]}</span>
              </div>
            </div>

            {/* Difficulty selector */}
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTY_LIST.map((diff) => {
                const selected = difficulty === diff.id;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    onClick={() => setDifficulty(diff.id)}
                    className="rounded-xl border py-2 text-center text-xs font-bold"
                    style={{
                      borderColor: selected ? theme.colors.accent : theme.colors.border,
                      backgroundColor: selected ? theme.colors.accentBg : 'transparent',
                      color: selected ? theme.colors.accentText : theme.colors.textPrimary,
                    }}
                  >
                    {diff.label}
                  </button>
                );
              })}
            </div>

            {/* Solo + Coop Launch Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleLaunch({ mode: 'story', solo: true })}
                className="flex items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-bold text-white disabled:opacity-50"
                style={{ backgroundColor: theme.colors.accent }}
              >
                <Icon name="person" size={17} />
                <span>Jouer en Solo</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleLaunch({ mode: 'story', solo: false })}
                className="flex items-center justify-center gap-1.5 rounded-xl border py-3 text-xs font-bold disabled:opacity-50"
                style={{
                  borderColor: theme.colors.accent,
                  backgroundColor: theme.colors.accentBg,
                  color: theme.colors.accentText,
                }}
              >
                <Icon name="group" size={17} />
                <span>Salon Coop</span>
              </button>
            </div>
          </section>
        )}

        {/* TAB 2: MODE ARCADE (Plateau aléatoire Solo/Coop + Rejoindre par code) */}
        {homeTab === 'arcade' && (
          <div className="space-y-3">
            <section
              className="space-y-3.5 rounded-2xl border p-4"
              style={{
                backgroundColor: theme.colors.surfaceBg,
                borderColor: theme.colors.border,
              }}
            >
              <div>
                <div className="flex items-center gap-1.5 text-sm font-extrabold">
                  <Icon name="casino" size={18} />
                  <span>Mode Arcade (plateau aléatoire)</span>
                </div>
                <p className="mt-0.5 text-xs" style={{ color: theme.colors.textSecondary }}>
                  Un nouveau graphe de 8 à 10 {theme.nodeUnitPlural} généré à chaque lancement.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTY_LIST.map((diff) => {
                  const selected = difficulty === diff.id;
                  return (
                    <button
                      key={diff.id}
                      type="button"
                      onClick={() => setDifficulty(diff.id)}
                      className="rounded-xl border py-2 text-center text-xs font-bold"
                      style={{
                        borderColor: selected ? theme.colors.accent : theme.colors.border,
                        backgroundColor: selected ? theme.colors.accentBg : 'transparent',
                        color: selected ? theme.colors.accentText : theme.colors.textPrimary,
                      }}
                    >
                      {diff.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleLaunch({ mode: 'arcade', solo: true })}
                  className="flex items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-bold text-white disabled:opacity-50"
                  style={{ backgroundColor: theme.colors.accent }}
                >
                  <Icon name="person" size={17} />
                  <span>Arcade Solo</span>
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleLaunch({ mode: 'arcade', solo: false })}
                  className="flex items-center justify-center gap-1.5 rounded-xl border py-3 text-xs font-bold disabled:opacity-50"
                  style={{
                    borderColor: theme.colors.accent,
                    backgroundColor: theme.colors.accentBg,
                    color: theme.colors.accentText,
                  }}
                >
                  <Icon name="group" size={17} />
                  <span>Créer un salon</span>
                </button>
              </div>
            </section>

            {/* Join Existing Room by 4-char Code */}
            <section
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: theme.colors.surfaceBg,
                borderColor: theme.colors.border,
              }}
            >
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold">
                <Icon name="login" size={16} />
                <span>Rejoindre un salon existant</span>
              </div>
              <form onSubmit={handleJoinByCode} className="flex gap-2">
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 4))}
                  placeholder="CODE (4 CAR.)"
                  maxLength={4}
                  className="flex-1 rounded-xl border px-3 py-2 font-mono text-sm font-bold tracking-[0.2em] uppercase outline-none"
                  style={{
                    borderColor: theme.colors.border,
                    backgroundColor: theme.colors.pageBg,
                    color: theme.colors.textPrimary,
                  }}
                />
                <button
                  type="submit"
                  disabled={loading || roomCode.trim().length < 4}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-45"
                  style={{ backgroundColor: theme.colors.accent }}
                >
                  Rejoindre
                </button>
              </form>
            </section>
          </div>
        )}

        {/* TAB 3: AMIS & COMPTE GOOGLE */}
        {homeTab === 'social' && (
          <SocialPanel
            themeId={themeId}
            firebaseEnabled={firebaseEnabled}
            social={social}
            onAcceptInvite={handleAcceptInvite}
          />
        )}

        {/* Theme Picker */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <div
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
              style={{ color: theme.colors.textSecondary }}
            >
              <Icon name="palette" size={16} />
              <span>Ambiance du plateau</span>
            </div>
            <span className="text-[11px]" style={{ color: theme.colors.textSecondary }}>
              Modifiable en partie
            </span>
          </div>
          <ThemePicker value={themeId} onChange={setThemeId} />
        </section>

        {/* PWA Install Prompt */}
        <InstallPwaButton themeId={themeId} />

        {/* Sync Mode Footer */}
        <footer
          className="flex items-center justify-center gap-1.5 text-xs"
          style={{ color: theme.colors.textSecondary }}
        >
          <Icon name={firebaseEnabled ? 'cloud_done' : 'devices'} size={15} />
          <span>
            {firebaseEnabled
              ? 'Synchronisation Firebase Realtime Database active'
              : 'Mode local actif (configurez Firebase pour le jeu multi-téléphones)'}
          </span>
        </footer>
      </div>

      <RulesModal open={showRules} onClose={() => setShowRules(false)} themeId={themeId} />
    </main>
  );
}
