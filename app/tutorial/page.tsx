'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GameBoardSvg } from '@/components/GameBoardSvg';
import { Icon } from '@/components/Icon';
import { PlayingCard } from '@/components/PlayingCard';
import { ThemePicker } from '@/components/ThemePicker';
import { getNodeName } from '@/lib/gameEngine';
import { PLAYER_COLORS, THEMES } from '@/lib/themes';
import { Alert, Card, Edge, GameNode, Player, ThemeId } from '@/types/game';

type TutorialStep = 'intro' | 'move' | 'repair' | 'shield' | 'transfer' | 'done';

interface TutorialState {
  step: TutorialStep;
  turn: number;
  nodes: GameNode[];
  edges: Edge[];
  player: Player;
  upcomingAlerts: Alert[];
  selectedCardId: string | null;
  transferSourceId: string | null;
  lastResult: string | null;
}

function createInitialTutorial(startStep: TutorialStep = 'intro'): TutorialState {
  const nodes: GameNode[] = [
    { id: 'n0', labelIndex: 0, x: 200, y: 54, overload: 0, failed: false, shielded: false },
    { id: 'n1', labelIndex: 2, x: 200, y: 175, overload: 2, failed: false, shielded: false },
    { id: 'n2', labelIndex: 1, x: 324, y: 175, overload: 0, failed: false, shielded: false },
    { id: 'n3', labelIndex: 5, x: 200, y: 294, overload: 3, failed: false, shielded: false },
    { id: 'n4', labelIndex: 6, x: 76, y: 175, overload: 1, failed: false, shielded: false },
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
    step: startStep,
    turn: 1,
    nodes,
    edges,
    player,
    upcomingAlerts: [{ nodeId: 'n1', amount: 1 }],
    selectedCardId: null,
    transferSourceId: null,
    lastResult: null,
  };
}

export default function TutorialPage() {
  const router = useRouter();
  const [themeId, setThemeId] = useState<ThemeId>('network');
  const [showThemes, setShowThemes] = useState(false);
  const [state, setState] = useState<TutorialState>(() => createInitialTutorial('intro'));

  const theme = THEMES[themeId];
  const n1Name = getNodeName(themeId, 2);
  const n2Name = getNodeName(themeId, 1);
  const n3Name = getNodeName(themeId, 5);

  const stepNumber =
    state.step === 'move'
      ? 1
      : state.step === 'repair'
        ? 2
        : state.step === 'shield'
          ? 3
          : state.step === 'transfer'
            ? 4
            : 4;

  const getValidTargets = (): string[] => {
    if (state.step === 'move') return ['n1'];
    if (state.step === 'repair') return state.selectedCardId === 't_repair' ? ['n1'] : [];
    if (state.step === 'shield') return state.selectedCardId === 't_shield' ? ['n3'] : [];
    if (state.step === 'transfer') {
      if (state.selectedCardId !== 't_transfer') return [];
      return state.transferSourceId === 'n3' ? ['n2'] : ['n3'];
    }
    return [];
  };

  const getCoachInfo = () => {
    switch (state.step) {
      case 'move':
        return {
          title: 'Étape 1/4 · Approchez-vous du danger (gratuit)',
          why: `Regardez ${n1Name} au centre : il est déjà à 2 et porte une pastille rouge +1 (il va monter à 3 à la fin du tour).`,
          action: `Touchez ${n1Name} (entouré en pointillés) pour y déplacer votre pion V gratuitement.`,
        };
      case 'repair':
        return {
          title: `Étape 2/4 · Jouez votre carte "${theme.cards.repair.name}"`,
          why: `Vous êtes maintenant sur ${n1Name} (niveau 2). Votre carte ${theme.cards.repair.name} retire -2 sur votre ${theme.nodeUnit} actuel.`,
          action:
            state.selectedCardId === 't_repair'
              ? `Super, carte en main ! Touchez maintenant ${n1Name} sur le plateau pour la jouer.`
              : `Touchez la carte "${theme.cards.repair.name} (-2)" ci-dessous pour la sélectionner.`,
        };
      case 'shield':
        return {
          title: `Étape 3/4 · Empêchez une explosion avec "${theme.cards.shield.name}"`,
          why: `Alerte rouge ! ${n3Name} est à 3/3 et ciblé par +1. S'il prend ce choc, il explose (${theme.failureLabel}) et contamine ses voisins !`,
          action:
            state.selectedCardId === 't_shield'
              ? `Touchez ${n3Name} (en bas, niveau 3) pour poser ${theme.shieldLabel} et bloquer le choc.`
              : `Touchez la carte "${theme.cards.shield.name}" dans votre main.`,
        };
      case 'transfer':
        return {
          title: `Étape 4/4 · Désamorcez avec "${theme.cards.transfer.name}"`,
          why: `${n3Name} est toujours à 3/3, mais son voisin ${n2Name} est tranquille à 0. On peut déplacer 1 charge de l'un vers l'autre.`,
          action:
            state.selectedCardId !== 't_transfer'
              ? `Touchez la carte "${theme.cards.transfer.name}" dans votre main.`
              : !state.transferSourceId
                ? `1er clic : touchez ${n3Name} (en bas, niveau 3) pour y prendre 1 charge.`
                : `2e clic : touchez ${n2Name} (à droite, niveau 0) pour y déposer la charge !`,
        };
      default:
        return { title: '', why: '', action: '' };
    }
  };

  const handleCardClick = (card: Card) => {
    if (state.step === 'repair' && card.type === 'repair') {
      setState((s) => ({ ...s, selectedCardId: card.id }));
    } else if (state.step === 'shield' && card.type === 'shield') {
      setState((s) => ({ ...s, selectedCardId: card.id }));
    } else if (state.step === 'transfer' && card.type === 'transfer') {
      setState((s) => ({ ...s, selectedCardId: card.id, transferSourceId: null }));
    }
  };

  const handleNodeClick = (nodeId: string) => {
    if (state.step === 'move' && nodeId === 'n1') {
      setState((s) => ({
        ...s,
        step: 'repair',
        player: { ...s.player, nodeId: 'n1' },
        lastResult: `Déplacement gratuit réussi ! Vous avez toujours vos 3 cartes en main pour agir ce tour-ci.`,
      }));
      return;
    }

    if (state.step === 'repair' && state.selectedCardId === 't_repair' && nodeId === 'n1') {
      setState((s) => ({
        ...s,
        step: 'shield',
        turn: 2,
        nodes: s.nodes.map((n) => (n.id === 'n1' ? { ...n, overload: 1 as const } : n)),
        upcomingAlerts: [{ nodeId: 'n3', amount: 1 }],
        selectedCardId: null,
        lastResult: `Parfait ! ${n1Name} est passé de 2 → 0 grâce à votre carte, puis le choc +1 de fin de tour l'a juste monté à 1. Tour 2/3 !`,
      }));
      return;
    }

    if (state.step === 'shield' && state.selectedCardId === 't_shield' && nodeId === 'n3') {
      setState((s) => ({
        ...s,
        step: 'transfer',
        turn: 3,
        upcomingAlerts: [{ nodeId: 'n4', amount: 1 }],
        selectedCardId: null,
        lastResult: `Explosion évitée ! ${theme.shieldLabel} a absorbé le choc +1 sur ${n3Name} : aucune panne déclenchée. Dernier tour (3/3) !`,
      }));
      return;
    }

    if (state.step === 'transfer' && state.selectedCardId === 't_transfer') {
      if (!state.transferSourceId && nodeId === 'n3') {
        setState((s) => ({ ...s, transferSourceId: 'n3' }));
        return;
      }
      if (state.transferSourceId === 'n3' && nodeId === 'n2') {
        setState((s) => ({
          ...s,
          step: 'done',
          nodes: s.nodes.map((n) => {
            if (n.id === 'n3') return { ...n, overload: 2 as const };
            if (n.id === 'n2') return { ...n, overload: 1 as const };
            if (n.id === 'n4') return { ...n, overload: 2 as const };
            return n;
          }),
          upcomingAlerts: [],
          selectedCardId: null,
          transferSourceId: null,
          lastResult: `Mission réussie ! ${n3Name} est redescendu à 2 et vous avez tenu les 3 tours sans aucune panne.`,
        }));
      }
    }
  };

  const isCardAllowed = (card: Card) => {
    if (state.step === 'repair' && card.type === 'repair') return true;
    if (state.step === 'shield' && card.type === 'shield') return true;
    if (state.step === 'transfer' && card.type === 'transfer') return true;
    return false;
  };

  const coach = getCoachInfo();
  const validTargets = getValidTargets();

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
              aria-label="Retour à l'accueil"
            >
              <Icon name="arrow_back" size={18} />
            </button>
            <div>
              <div className="text-sm font-extrabold leading-none">Comment jouer à PulseGrid</div>
              <div className="mt-0.5 text-[11px]" style={{ color: theme.colors.textSecondary }}>
                Tutoriel express · 1 minute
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

        {/* STEP 0: Clear Visual Briefing (Goal + Win/Loss + Numbers) */}
        {state.step === 'intro' && (
          <section
            className="space-y-4 rounded-2xl border p-5"
            style={{
              backgroundColor: theme.colors.surfaceBg,
              borderColor: theme.colors.border,
            }}
          >
            <div>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold"
                style={{
                  backgroundColor: theme.colors.accentBg,
                  color: theme.colors.accentText,
                }}
              >
                <Icon name="flag" size={14} />
                <span>Le but du jeu en 15 secondes</span>
              </span>
              <h1 className="mt-2.5 text-xl font-black leading-tight">
                Empêchez le réseau de s’effondrer, ensemble.
              </h1>
              <p className="mt-1 text-sm" style={{ color: theme.colors.textSecondary }}>
                Tout le monde gagne ou perd en équipe. Voici les 3 seules règles à retenir :
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              {/* Rule 1: Objective */}
              <div
                className="flex gap-3 rounded-xl border p-3"
                style={{
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surfaceMuted,
                }}
              >
                <span
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: '#0f766e' }}
                >
                  <Icon name="emoji_events" size={18} />
                </span>
                <div>
                  <div className="font-bold">1. Victoire &amp; Défaite</div>
                  <p className="mt-0.5 text-xs leading-relaxed" style={{ color: theme.colors.textSecondary }}>
                    <strong>Victoire :</strong> tenez jusqu’au dernier tour.{' '}
                    <strong>Défaite :</strong> si 3 {theme.nodeUnitPlural} tombent en panne.
                  </p>
                </div>
              </div>

              {/* Rule 2: 0 -> 3 -> Boom */}
              <div
                className="flex gap-3 rounded-xl border p-3"
                style={{
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surfaceMuted,
                }}
              >
                <span
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: '#dc2626' }}
                >
                  <Icon name="local_fire_department" size={18} />
                </span>
                <div>
                  <div className="font-bold">2. Les chiffres 0 à 3 et les alertes +1</div>
                  <p className="mt-0.5 text-xs leading-relaxed" style={{ color: theme.colors.textSecondary }}>
                    À la fin de chaque tour, les pastilles rouges <strong>+1</strong> frappent. Si un cercle déjà à <strong>3</strong> prend un <strong>+1</strong>, il <strong>explose (Panne)</strong> et envoie <strong>+1</strong> à tous ses voisins !
                  </p>
                </div>
              </div>

              {/* Rule 3: Your turn */}
              <div
                className="flex gap-3 rounded-xl border p-3"
                style={{
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surfaceMuted,
                }}
              >
                <span
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: theme.colors.accent }}
                >
                  <Icon name="style" size={18} />
                </span>
                <div>
                  <div className="font-bold">3. Votre tour (10 secondes)</div>
                  <p className="mt-0.5 text-xs leading-relaxed" style={{ color: theme.colors.textSecondary }}>
                    Faites <strong>1 déplacement gratuit</strong> vers un voisin (optionnel), puis jouez <strong>1 carte à jouer</strong> de votre main secrète.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setState(createInitialTutorial('move'))}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-white shadow-sm"
              style={{ backgroundColor: theme.colors.accent }}
            >
              <Icon name="play_arrow" size={20} />
              <span>C’est clair, on essaie sur un mini-plateau !</span>
            </button>
          </section>
        )}

        {/* INTERACTIVE PRACTICE STEPS */}
        {state.step !== 'intro' && (
          <>
            {/* Permanent Mission Objective Strip */}
            <div
              className="rounded-2xl border p-3"
              style={{
                backgroundColor: theme.colors.surfaceBg,
                borderColor: theme.colors.border,
              }}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="flag" size={15} />
                  <span>Objectif : tenir 3 tours sans panne</span>
                </span>
                <span
                  className="rounded-md px-2 py-0.5"
                  style={{
                    backgroundColor: theme.colors.accentBg,
                    color: theme.colors.accentText,
                  }}
                >
                  Tour {state.turn}/3
                </span>
              </div>
              {/* Compact Legend */}
              <div
                className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]"
                style={{ color: theme.colors.textSecondary }}
              >
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full border border-zinc-700 bg-white" />
                  0 Calme
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full border border-orange-500 bg-orange-100" />
                  1–2 Tension
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full border border-red-600 bg-red-100" />
                  3 Danger
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-red-600">
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-600 text-[8px] text-white">
                    +1
                  </span>
                  Prochain choc
                </span>
              </div>
            </div>

            {/* Result Toast from previous move */}
            {state.lastResult && (
              <div
                className="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold"
                style={{
                  backgroundColor: '#ecfdf5',
                  borderColor: '#10b981',
                  color: '#065f46',
                }}
              >
                <Icon name="check_circle" size={16} filled className="mt-0.5 shrink-0" />
                <span>{state.lastResult}</span>
              </div>
            )}

            {/* Coach Instruction Box */}
            {state.step !== 'done' && (
              <section
                className="rounded-2xl border-2 p-3.5"
                style={{
                  backgroundColor: theme.colors.accentBg,
                  borderColor: theme.colors.accent,
                  color: theme.colors.accentText,
                }}
              >
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="school" size={16} />
                    <span>{coach.title}</span>
                  </span>
                  <span>{stepNumber}/4</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed opacity-90">{coach.why}</p>
                <div
                  className="mt-2 flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold"
                  style={{
                    backgroundColor: theme.colors.surfaceBg,
                    color: theme.colors.textPrimary,
                  }}
                >
                  <Icon name="touch_app" size={16} />
                  <span>{coach.action}</span>
                </div>
              </section>
            )}

            {/* Mini SVG Board */}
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

            {/* Real Tabletop Playing Cards Hand OR Completion Panel */}
            {state.step !== 'done' ? (
              <section
                className="rounded-2xl border p-3.5"
                style={{
                  backgroundColor: theme.colors.surfaceBg,
                  borderColor: theme.colors.border,
                }}
              >
                <div className="mb-3 flex items-center justify-between text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="style" size={16} />
                    <span>Votre main de cartes</span>
                  </span>
                  <span style={{ color: theme.colors.textSecondary }}>
                    {state.step === 'move' ? 'Déplacez-vous d’abord' : 'Touchez la carte active'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2">
                  {state.player.hand.map((card, idx) => (
                    <PlayingCard
                      key={card.id}
                      card={card}
                      themeId={themeId}
                      fanIndex={idx}
                      selected={state.selectedCardId === card.id}
                      highlighted={isCardAllowed(card)}
                      disabled={!isCardAllowed(card)}
                      onClick={() => handleCardClick(card)}
                    />
                  ))}
                </div>
              </section>
            ) : (
              <section
                className="space-y-3 rounded-2xl border p-5 text-center"
                style={{
                  backgroundColor: theme.colors.surfaceBg,
                  borderColor: theme.colors.border,
                }}
              >
                <div
                  className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white"
                  style={{ backgroundColor: '#0f766e' }}
                >
                  <Icon name="emoji_events" size={26} filled />
                </div>
                <h2 className="text-lg font-black">Vous êtes prêt à jouer !</h2>
                <p className="text-xs leading-relaxed" style={{ color: theme.colors.textSecondary }}>
                  En vraie partie (2 à 4 joueurs), chacun a ses 3 cartes secrètes. Parlez-vous pour coordonner vos déplacements et vos cartes avant les alertes de fin de tour !
                </p>
                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => router.push('/')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white"
                    style={{ backgroundColor: theme.colors.accent }}
                  >
                    <Icon name="play_arrow" size={18} />
                    <span>Lancer une vraie partie</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setState(createInitialTutorial('intro'))}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold"
                    style={{ borderColor: theme.colors.border }}
                  >
                    <Icon name="replay" size={17} />
                    <span>Revoir le tutoriel</span>
                  </button>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
