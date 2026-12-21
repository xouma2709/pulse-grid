'use client';

import { Icon } from '@/components/Icon';
import { THEMES } from '@/lib/themes';
import { ThemeId } from '@/types/game';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  themeId: ThemeId;
}

export function RulesModal({ open, onClose, themeId }: RulesModalProps) {
  if (!open) return null;
  const theme = THEMES[themeId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Règles du jeu"
    >
      <div
        className="w-full max-w-md rounded-2xl border p-5 shadow-xl"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
          color: theme.colors.textPrimary,
        }}
      >
        <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: theme.colors.border }}>
          <div className="flex items-center gap-2">
            <Icon name="menu_book" size={20} />
            <h2 className="text-base font-bold">Règles en 1 minute</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: theme.colors.surfaceMuted }}
            aria-label="Fermer"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed" style={{ color: theme.colors.textSecondary }}>
          <div className="flex gap-2.5">
            <Icon name="hub" size={18} className="mt-0.5 shrink-0" />
            <p>
              <strong style={{ color: theme.colors.textPrimary }}>Le réseau :</strong> chaque {theme.nodeUnit} a un niveau de {theme.overloadUnit} de <strong>0 à 3</strong>. Si un {theme.nodeUnit} à 3 subit un choc, il passe en <strong>{theme.failureLabel}</strong> et propage <strong>+1</strong> à tous ses voisins.
            </p>
          </div>
          <div className="flex gap-2.5">
            <Icon name="directions_walk" size={18} className="mt-0.5 shrink-0" />
            <p>
              <strong style={{ color: theme.colors.textPrimary }}>Votre tour :</strong> vous pouvez d’abord effectuer <strong>1 déplacement gratuit</strong> vers un {theme.nodeUnit} voisin, puis jouer <strong>1 seule carte</strong> de votre main privée (3 cartes).
            </p>
          </div>
          <div className="flex gap-2.5">
            <Icon name="warning" size={18} className="mt-0.5 shrink-0" />
            <p>
              <strong style={{ color: theme.colors.textPrimary }}>Crise visible :</strong> les alertes affichées en haut frappent immédiatement après votre action, puis de nouvelles alertes apparaissent pour le tour suivant.
            </p>
          </div>
          <div className="flex gap-2.5">
            <Icon name="emoji_events" size={18} className="mt-0.5 shrink-0" />
            <p>
              <strong style={{ color: theme.colors.textPrimary }}>Victoire / Défaite :</strong> tenez jusqu’au dernier tour pour gagner. Si trop de {theme.nodeUnitPlural} tombent en panne, l’équipe perd.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: theme.colors.accent }}
        >
          Compris
        </button>
      </div>
    </div>
  );
}
