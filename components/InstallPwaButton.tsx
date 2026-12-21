'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';
import { THEMES } from '@/lib/themes';
import { ThemeId } from '@/types/game';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface InstallPwaButtonProps {
  themeId: ThemeId;
}

export function InstallPwaButton({ themeId }: InstallPwaButtonProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  });
  const [showManualGuide, setShowManualGuide] = useState(false);

  const theme = THEMES[themeId];

  useEffect(() => {
    if (typeof window === 'undefined' || isInstalled) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowManualGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowManualGuide((v) => !v);
  };

  return (
    <section
      className="rounded-2xl border p-3.5"
      style={{
        backgroundColor: theme.colors.surfaceBg,
        borderColor: theme.colors.border,
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: theme.colors.accentBg,
              color: theme.colors.accentText,
            }}
          >
            <Icon name="install_mobile" size={20} />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold" style={{ color: theme.colors.textPrimary }}>
              Installer sur votre téléphone
            </div>
            <p className="text-[11px] leading-snug" style={{ color: theme.colors.textSecondary }}>
              Accès plein écran sans barre d’adresse (PWA)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleInstallClick}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white"
          style={{ backgroundColor: theme.colors.accent }}
        >
          <Icon name="download" size={16} />
          <span>Installer</span>
        </button>
      </div>

      {showManualGuide && !deferredPrompt && (
        <div
          className="mt-3 space-y-2 rounded-xl border p-3 text-xs leading-relaxed"
          style={{
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surfaceMuted,
            color: theme.colors.textSecondary,
          }}
        >
          <div className="flex items-start gap-2">
            <Icon name="ios_share" size={16} className="mt-0.5 shrink-0" />
            <p>
              <strong style={{ color: theme.colors.textPrimary }}>iPhone / iPad (Safari) :</strong> touchez le bouton <strong>Partager</strong> puis <strong>Sur l’écran d’accueil</strong>.
            </p>
          </div>
          <div className="flex items-start gap-2">
            <Icon name="more_vert" size={16} className="mt-0.5 shrink-0" />
            <p>
              <strong style={{ color: theme.colors.textPrimary }}>Android / Chrome :</strong> ouvrez le menu du navigateur puis touchez <strong>Installer l’application</strong>.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
