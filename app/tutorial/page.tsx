'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GameBoardSvg } from '@/components/GameBoardSvg';
import { Icon } from '@/components/Icon';
import { ThemePicker } from '@/components/ThemePicker';
import { getNodeName } from '@/lib/gameEngine';
import { PLAYER_COLORS, THEMES } from '@/lib/themes';
import { Alert, Card, Edge, GameNode, Player, ThemeId } from '@/types/game';

interface TutorialState {
  step: 0 | 1 | 2 | 3 | 4; // 0: move, 1: repair, 2: shield, 3: transfer, 4: done
  nodes: GameNode[];
  edges: Edge[];
  player: Player;
  upcomingAlerts: Alert[];
  selectedCardId: string | null;
  transferSourceId: string | null;
  feedback: string;
}

function createInitialTutorial(): TutorialState {
  const nodes: GameNode[] = [
    { id: 'n0', labelIndex: 0, x: 200, y: 58, overload: 0, failed: false, shielded: false },
    { id: 'n1', labelIndex: 2, x: 200, y: 175, overload: 2, failed: false, shielded: false },
    { id: 'n2', labelIndex: 1, x: 320, y: 175, overload: 0, failed: false, shielded: false },
    { id: 'n3', labelIndex: 5, x: 200, y: 292, overload: 3, failed: false, shielded: false },
    { id: 'n4', labelIndex: 6, x: 80, y: 175, overload: 1, failed: false, shielded: false },
  ];

  const edges: Edge[] = [
    ['n0', 'n1'],
    ['n1', 'n2'],
    ['n1', 'n3'],
    ['n1', 'n4'],
    ['n2', 'n3'],
    ['n4', 'n0'],
  ];

  const player: Player = {
    id: 'p_tuto',
    name: 'Vous',
    color: PLAYER_COLORS[0],
    nodeId: 'n0',
    isHost: true,
    hand: [
      { id: 't_repair', type: 'repair' },
      { id: 't_shield', type: 'shield' },
      { id: 't_transfer', type: 'transfer' },
    ],
  };

  return {
    step: 0,
    nodes,
    edges,
    player,
    upcomingAlerts: [{ nodeId: 'n1', amount: 1 }],
    selectedCardId: null,
    transferSourceId: null,
    feedback: 'Bienvenue ! Commencez par un déplacement gratuit.',
  };
}

export default function TutorialPage() {
  const router = useRouter();
  const [themeId, setThemeId] = useState<ThemeId>('network');
  const [showThemes, setShowThemes] = useState(false);
  const [state, setState] = useState<TutorialState>(() => createInitialTutorial());

  const theme = THEMES[themeId];
  const n1Name = getNodeName(themeId, 2);
  const n2Name = getNodeName(themeId, 1);
  const n3Name = getNodeName(themeId, 5);

  const getValidTargets = (): string[] => {
    if (state.step === 0) return ['n1'];
    if (state.step === 1) return state.selectedCardId === 't_repair' ? ['n1'] : [];
    if (state.step === 2) return state.selectedCardId === 't_shield' ? ['n3'] : [];
    if (state.step === 3) {
      if (state.selectedCardId !== 't_transfer') return [];
      return state.transferSourceId === 'n3' ? ['n2'] : ['n3'];
    }
    return [];
  };

  const getCoachPrompt = () => {
    switch (state.step) {
      case 0:
        return {
          badge: 'Étape 1 / 4 · Déplacement gratuit',
          text: `À chaque tour, vous avez 1 déplacement gratuit vers un voisin. Touchez ${n1Name} (entouré en pointillés) pour rejoindre la zone critique.`,
        };
      case 1:
        return {
          badge: `Étape 2 / 4 · ${theme.cards.repair.name} (-2)`,
          text:
            state.selectedCardId === 't_repair'
              ? `Parfait ! Touchez maintenant ${n1Name} pour retirer 2 ${theme.overloadUnitPlural} avant l’alerte.`
              : `${n1Name} est à 2/3 et va prendre +1 en fin de tour. Touchez la carte "${theme.cards.repair.name}" dans votre main.`,
        };
      case 2:
        return {
          badge: `Étape 3 / 4 · ${theme.cards.shield.name}`,
          text:
            state.selectedCardId === 't_shield'
              ? `Touchez ${n3Name} (niveau 3/3 !) pour poser ${theme.shieldLabel} et bloquer le choc imminent.`
              : `${n3Name} est à 3/3 : le prochain +1 le ferait tomber en ${theme.failureLabel} ! Sélectionnez "${theme.cards.shield.name}".`,
        };
      case 3:
        return {
          badge: `Étape 4 / 4 · ${theme.cards.transfer.name}`,
          text:
            state.selectedCardId !== 't_transfer'
              ? `Le choc a été bloqué ! Maintenant, sélectionnez "${theme.cards.transfer.name}" pour soulager ${n3Name} (3/3).`
              : !state.transferSourceId
                ? `Touchez ${n3Name} pour prélever 1 ${theme.overloadUnit}.`
                : `Touchez ${n2Name} (voisin à 0) pour y transférer cette charge sans risque !`,
        };
      case 4:
        return {
          badge: 'Tutoriel terminé !',
          text: 'Vous connaissez 100 % des règles : déplacement gratuit, 1 carte privée par tour, alertes visibles et travail d’équipe.',
        };
    }
  };

  const handleCardClick = (card: Card) => {
    if (state.step === 1 && card.type === 'repair') {
      setState((s) => ({ ...s, selectedCardId: card.id }));
    } else if (state.step === 2 && card.type === 'shield') {
      setState((s) => ({ ...s, selectedCardId: card.id }));
    } else if (state.step === 3 && card.type === 'transfer') {
      setState((s) => ({ ...s, selectedCardId: card.id, transferSourceId: null }));
    }
  };

  const handleNodeClick = (nodeId: string) => {
    if (state.step === 0 && nodeId === 'n1') {
      setState((s) => ({
        ...s,
        step: 1,
        player: { ...s.player, nodeId: 'n1' },
        feedback: `Déplacement gratuit effectué vers ${n1Name}.`,
      }));
      return;
    }

    if (state.step === 1 && state.selectedCardId === 't_repair' && nodeId === 'n1') {
      setState((s) => {
        // Apply -2 (2 -> 0), then resolve +1 alert on n1 (0 -> 1)
        const nodes = s.nodes.map((n) =>
          n.id === 'n1' ? { ...n, overload: 1 as const } : n
        );
        return {
          ...s,
          step: 2,
          nodes,
          upcomingAlerts: [{ nodeId: 'n3', amount: 1 }],
          selectedCardId: null,
          feedback: `${theme.cards.repair.name} (-2) appliqué ! L’alerte +1 a ramené ${n1Name} à 1/3 sans danger.`,
        };
      });
      return;
    }

    if (state.step === 2 && state.selectedCardId === 't_shield' && nodeId === 'n3') {
      setState((s) => {
        // Shield blocks the +1 alert on n3, keeping it at 3 and preventing cascade!
        return {
          ...s,
          step: 3,
          upcomingAlerts: [{ nodeId: 'n4', amount: 1 }],
          selectedCardId: null,
          feedback: `${theme.shieldLabel} a absorbé l’alerte sur ${n3Name} ! Aucune cascade déclenchée.`,
        };
      });
      return;
    }

    if (state.step === 3 && state.selectedCardId === 't_transfer') {
      if (!state.transferSourceId && nodeId === 'n3') {
        setState((s) => ({ ...s, transferSourceId: 'n3' }));
        return;
      }
      if (state.transferSourceId === 'n3' && nodeId === 'n2') {
        setState((s) => {
          const nodes = s.nodes.map((n) => {
            if (n.id === 'n3') return { ...n, overload: 2 as const };
            if (n.id === 'n2') return { ...n, overload: 1 as const };
            if (n.id === 'n4') return { ...n, overload: 2 as const };
            return n;
          });
          return {
            ...s,
            step: 4,
            nodes,
            upcomingAlerts: [],
            selectedCardId: null,
            transferSourceId: null,
            feedback: `Transfert réussi : ${n3Name} redescend à 2/3, réseau stabilisé !`,
          };
        });
      }
    }
  };

  const coach = getCoachPrompt();
  const validTargets = getValidTargets();

  const isCardAllowed = (card: Card) => {
    if (state.step === 1 && card.type === 'repair') return true;
    if (state.step === 2 && card.type === 'shield') return true;
    if (state.step === 3 && card.type === 'transfer') return true;
    return false;
  };

  return (
    <main
      className="min-h-dvh px-3.5 py-4 transition-colors duration-200"
      style={{
        backgroundColor: theme.colors.pageBg,
        color: theme.colors.textPrimary,
      }}
    >
      <div className="mx-auto flex w-full max-w-lg flex-col gap-3 pb-8">
        {/* Header */}
        <header
          className="flex items-center justify-between rounded-2xl border px-3.5 py-2.5"
          style={{
            backgroundColor: theme.colors.surfaceBg,
            borderColor: theme.colors.border,
          }}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
              style={{ borderColor: theme.colors.border }}
              aria-label="Retour"
            >
              <Icon name="arrow_back" size={18} />
            </button>
            <div>
              <div className="text-sm font-extrabold leading-none">Tutoriel guidé</div>
              <div className="mt-0.5 text-[11px]" style={{ color: theme.colors.textSecondary }}>
                Apprenez en 1 minute
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowThemes((v) => !v)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
            style={{
              borderColor: theme.colors.border,
              backgroundColor: showThemes ? theme.colors.accentBg : 'transparent',
            }}
            aria-label="Changer d’ambiance"
          >
            <Icon name="palette" size={18} />
          </button>
        </header>

        {showThemes && (
          <div
            className="rounded-2xl border p-3"
            style={{
              backgroundColor: theme.colors.surfaceBg,
              borderColor: theme.colors.border,
            }}
          >
            <ThemePicker
              value={themeId}
              onChange={(t) => {
                setThemeId(t);
                setShowThemes(false);
              }}
              compact
            />
          </div>
        )}

        {/* Coach Instruction Card */}
        <section
          className="rounded-2xl border p-3.5"
          style={{
            backgroundColor: theme.colors.accentBg,
            borderColor: theme.colors.accent,
            color: theme.colors.accentText,
          }}
        >
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="school" size={16} />
              <span>{coach.badge}</span>
            </span>
            <span>{Math.min(state.step, 4)}/4</span>
          </div>
          <p className="mt-1.5 text-sm font-medium leading-snug">{coach.text}</p>
        </section>

        {/* Feedback Pill */}
        <div
          className="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium"
          style={{
            backgroundColor: theme.colors.surfaceBg,
            borderColor: theme.colors.border,
            color: theme.colors.textSecondary,
          }}
        >
          <Icon name="info" size={15} />
          <span>{state.feedback}</span>
        </div>

        {/* Interactive Mini SVG Board */}
        <GameBoardSvg
          nodes={state.nodes}
          edges={state.edges}
          players={[state.player]}
          activePlayerId={state.player.id}
          upcomingAlerts={state.upcomingAlerts}
          themeId={themeId}
          validTargetIds={validTargets}
          selectedSourceId={state.transferSourceId}
          onSelectNode={handleNodeClick}
        />

        {/* Guided Hand or Completion CTA */}
        {state.step < 4 ? (
          <section
            className="rounded-2xl border p-3.5"
            style={{
              backgroundColor: theme.colors.surfaceBg,
              borderColor: theme.colors.border,
            }}
          >
            <div className="mb-2.5 flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="visibility_off" size={15} />
                <span>Votre main privée</span>
              </span>
              <span style={{ color: theme.colors.textSecondary }}>
                {state.step === 0 ? 'Déplacez-vous d’abord' : 'Sélectionnez la carte indiquée'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {state.player.hand.map((card) => {
                const copy = theme.cards[card.type];
                const allowed = isCardAllowed(card);
                const selected = state.selectedCardId === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={!allowed}
                    onClick={() => handleCardClick(card)}
                    className="flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all disabled:opacity-40"
                    style={{
                      borderColor: selected || allowed ? theme.colors.accent : theme.colors.border,
                      backgroundColor: selected
                        ? theme.colors.accentBg
                        : theme.colors.surfaceMuted,
                      color: selected ? theme.colors.accentText : theme.colors.textPrimary,
                    }}
                  >
                    <span
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: selected ? theme.colors.accent : theme.colors.surfaceBg,
                        color: selected ? '#ffffff' : theme.colors.textPrimary,
                      }}
                    >
                      <Icon name={copy.icon} size={16} />
                    </span>
                    <div className="mt-2">
                      <div className="text-xs font-bold leading-tight">{copy.name}</div>
                      <div className="mt-0.5 text-[10px] leading-tight opacity-80">
                        {copy.shortDesc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <section
            className="flex flex-col gap-2.5 rounded-2xl border p-4"
            style={{
              backgroundColor: theme.colors.surfaceBg,
              borderColor: theme.colors.border,
            }}
          >
            <button
              type="button"
              onClick={() => router.push('/')}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white"
              style={{ backgroundColor: theme.colors.accent }}
            >
              <Icon name="play_arrow" size={18} />
              <span>Créer ou rejoindre une partie</span>
            </button>
            <button
              type="button"
              onClick={() => setState(createInitialTutorial())}
              className="flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold"
              style={{ borderColor: theme.colors.border }}
            >
              <Icon name="replay" size={17} />
              <span>Rejouer le tutoriel</span>
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
