'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { InstallPwaButton } from '@/components/InstallPwaButton';
import { RulesModal } from '@/components/RulesModal';
import { ThemePicker } from '@/components/ThemePicker';
import { createRoom, getRealtimeBackendMode, joinRoom } from '@/lib/realtime';
import { THEMES } from '@/lib/themes';
import { ThemeId } from '@/types/game';

export default function HomePage() {
  const router = useRouter();
  const [themeId, setThemeId] = useState<ThemeId>('network');
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [modeTab, setModeTab] = useState<'create' | 'join'>('create');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const theme = THEMES[themeId];
  const backendMode = getRealtimeBackendMode();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = playerName.trim();
    if (!cleanName) {
      setError('Entrez un pseudo pour continuer.');
      return;
    }

    setLoading(true);
    try {
      if (modeTab === 'create') {
        const { room } = await createRoom(cleanName, themeId);
        router.push(`/room/${room.code}`);
      } else {
        const { room } = await joinRoom(roomCode, cleanName);
        router.push(`/room/${room.code}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
      setLoading(false);
    }
  };

  return (
    <main
      className="min-h-dvh px-4 py-6 transition-colors duration-200"
      style={{
        backgroundColor: theme.colors.pageBg,
        color: theme.colors.textPrimary,
      }}
    >
      <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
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
                Coopératif · 2 à 4 joueurs · 10-20 min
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

        {/* Create / Join Card */}
        <section
          className="rounded-2xl border p-4 shadow-xs"
          style={{
            backgroundColor: theme.colors.surfaceBg,
            borderColor: theme.colors.border,
          }}
        >
          {/* Tabs */}
          <div
            className="grid grid-cols-2 rounded-xl p-1"
            style={{ backgroundColor: theme.colors.surfaceMuted }}
          >
            <button
              type="button"
              onClick={() => {
                setModeTab('create');
                setError(null);
              }}
              className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors"
              style={{
                backgroundColor: modeTab === 'create' ? theme.colors.surfaceBg : 'transparent',
                color: theme.colors.textPrimary,
              }}
            >
              <Icon name="add_circle" size={16} />
              <span>Créer un salon</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setModeTab('join');
                setError(null);
              }}
              className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors"
              style={{
                backgroundColor: modeTab === 'join' ? theme.colors.surfaceBg : 'transparent',
                color: theme.colors.textPrimary,
              }}
            >
              <Icon name="login" size={16} />
              <span>Rejoindre</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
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
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-medium outline-none"
                style={{
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.pageBg,
                  color: theme.colors.textPrimary,
                }}
              />
            </div>

            {modeTab === 'join' && (
              <div>
                <label
                  htmlFor="roomCode"
                  className="mb-1 block text-xs font-bold"
                  style={{ color: theme.colors.textSecondary }}
                >
                  Code du salon (4 caractères)
                </label>
                <input
                  id="roomCode"
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 4))}
                  placeholder="ABCD"
                  maxLength={4}
                  className="w-full rounded-xl border px-3.5 py-2.5 font-mono text-base font-bold tracking-[0.25em] uppercase outline-none"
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

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white transition-opacity disabled:opacity-50"
              style={{ backgroundColor: theme.colors.accent }}
            >
              <Icon name={modeTab === 'create' ? 'add' : 'arrow_forward'} size={18} />
              <span>
                {loading
                  ? 'Connexion...'
                  : modeTab === 'create'
                    ? 'Créer la partie'
                    : 'Rejoindre le salon'}
              </span>
            </button>
          </form>
        </section>

        {/* Theme Picker */}
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: theme.colors.textSecondary }}>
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
          <Icon name={backendMode === 'firebase' ? 'cloud_done' : 'devices'} size={15} />
          <span>
            {backendMode === 'firebase'
              ? 'Synchronisation Firebase Realtime Database active'
              : 'Mode local actif (configurez Firebase pour le jeu multi-téléphones)'}
          </span>
        </footer>
      </div>

      <RulesModal open={showRules} onClose={() => setShowRules(false)} themeId={themeId} />
    </main>
  );
}
