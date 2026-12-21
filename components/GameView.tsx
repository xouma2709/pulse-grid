'use client';

import { useMemo, useState } from 'react';
import { GameBoardSvg } from '@/components/GameBoardSvg';
import { Icon } from '@/components/Icon';
import { RulesModal } from '@/components/RulesModal';
import { ThemePicker } from '@/components/ThemePicker';
import {
  getNodeName,
  getValidFreeMoveTargets,
  getValidPrimaryTargets,
  getValidTransferDestinations,
} from '@/lib/gameEngine';
import { getStoryLevel } from '@/lib/levels';
import { RealtimeBackendMode } from '@/lib/realtime';
import { THEMES } from '@/lib/themes';
import { Card, RoomState, ThemeId } from '@/types/game';

interface GameViewProps {
  room: RoomState;
  localPlayerId: string | null;
  backendMode: RealtimeBackendMode;
  onFreeMove: (playerId: string, targetNodeId: string) => void;
  onPlayCard: (
    playerId: string,
    cardId: string,
    targetNodeId: string,
    secondaryTargetId?: string
  ) => void;
  onChangeTheme: (theme: ThemeId) => void;
  onSwitchLocalSeat: (playerId: string) => void;
}

export function GameView({
  room,
  localPlayerId,
  backendMode,
  onFreeMove,
  onPlayCard,
  onChangeTheme,
  onSwitchLocalSeat,
}: GameViewProps) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [transferSourceId, setTransferSourceId] = useState<string | null>(null);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const theme = THEMES[room.theme];
  const activePlayer = room.players[room.activePlayerIndex] ?? room.players[0];
  const viewingPlayer =
    room.players.find((p) => p.id === localPlayerId) ?? room.players[0];
  const isMyTurn = Boolean(viewingPlayer && activePlayer && viewingPlayer.id === activePlayer.id);

  const selectedCard: Card | null = useMemo(() => {
    if (!isMyTurn || !selectedCardId || !viewingPlayer) return null;
    return viewingPlayer.hand.find((c) => c.id === selectedCardId) ?? null;
  }, [isMyTurn, selectedCardId, viewingPlayer]);

  const validTargetIds = useMemo(() => {
    if (!isMyTurn || !viewingPlayer) return [];
    if (!selectedCard) {
      return getValidFreeMoveTargets(room, viewingPlayer.id);
    }
    if (selectedCard.type === 'transfer' && transferSourceId) {
      return getValidTransferDestinations(room, transferSourceId);
    }
    return getValidPrimaryTargets(room, viewingPlayer.id, selectedCard.type);
  }, [isMyTurn, viewingPlayer, selectedCard, transferSourceId, room]);

  const failedCount = room.nodes.filter((n) => n.failed).length;
  const nearDefeat = failedCount >= room.maxFailedNodes - 1;
  const storyLevel = room.mode === 'story' ? getStoryLevel(room.storyLevel) : null;

  const handleSelectCard = (card: Card) => {
    if (!isMyTurn) return;
    if (selectedCardId === card.id) {
      setSelectedCardId(null);
      setTransferSourceId(null);
    } else {
      setSelectedCardId(card.id);
      setTransferSourceId(null);
    }
  };

  const handleSelectNode = (nodeId: string) => {
    if (!isMyTurn || !viewingPlayer) return;

    // Step 0: Free adjacent move if no card is selected
    if (!selectedCard) {
      onFreeMove(viewingPlayer.id, nodeId);
      return;
    }

    // Transfer card: 2-step selection (source -> neighbor destination)
    if (selectedCard.type === 'transfer') {
      const clickedNode = room.nodes.find((n) => n.id === nodeId);
      if (!transferSourceId) {
        if (clickedNode && clickedNode.overload === 0) {
          // Board is completely clean: play as clean pass
          onPlayCard(viewingPlayer.id, selectedCard.id, nodeId);
          setSelectedCardId(null);
          setTransferSourceId(null);
          return;
        }
        setTransferSourceId(nodeId);
        return;
      }
      onPlayCard(viewingPlayer.id, selectedCard.id, transferSourceId, nodeId);
      setSelectedCardId(null);
      setTransferSourceId(null);
      return;
    }

    // Repair / Mobile / Shield: 1-step target selection
    onPlayCard(viewingPlayer.id, selectedCard.id, nodeId);
    setSelectedCardId(null);
    setTransferSourceId(null);
  };

  const getInstructionText = (): string => {
    if (!isMyTurn) {
      return `Tour de ${activePlayer?.name ?? 'un équipier'}. Coordonnez-vous sans révéler vos cartes.`;
    }
    if (!selectedCard) {
      return room.hasMovedThisTurn
        ? 'Déplacement effectué. Choisissez maintenant 1 carte de votre main.'
        : 'Touchez un voisin en pointillés (déplacement gratuit) ou choisissez 1 carte.';
    }
    if (selectedCard.type === 'transfer') {
      if (!transferSourceId) {
        return `Sélectionnez le ${theme.nodeUnit} d’où retirer 1 ${theme.overloadUnit}.`;
      }
      return `Sélectionnez le ${theme.nodeUnit} voisin qui recevra +1.`;
    }
    if (selectedCard.type === 'repair') {
      return `Touchez votre ${theme.nodeUnit} actuel pour appliquer -2.`;
    }
    if (selectedCard.type === 'mobile') {
      return `Touchez n’importe quel ${theme.nodeUnit} actif pour intervenir (-1).`;
    }
    return `Touchez votre ${theme.nodeUnit} ou un voisin pour poser ${theme.shieldLabel}.`;
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3 pb-6">
      {/* Top Status Bar */}
      <header
        className="flex items-center justify-between rounded-2xl border px-3.5 py-2.5"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Icon name="schedule" size={17} />
            <span className="text-sm font-bold" style={{ color: theme.colors.textPrimary }}>
              Tour {room.turn}/{room.maxTurns}
            </span>
          </div>
          <div
            className="flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-bold"
            style={{
              backgroundColor: nearDefeat ? theme.colors.nodeDangerBg : theme.colors.surfaceMuted,
              color: nearDefeat ? theme.colors.nodeDangerStroke : theme.colors.textPrimary,
            }}
          >
            <Icon name="dangerous" size={14} />
            <span>
              {failedCount}/{room.maxFailedNodes}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowThemeMenu((v) => !v)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
            style={{
              borderColor: theme.colors.border,
              backgroundColor: showThemeMenu ? theme.colors.accentBg : 'transparent',
              color: theme.colors.textPrimary,
            }}
            aria-label="Changer de thème"
          >
            <Icon name="palette" size={18} />
          </button>
          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
            style={{
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
            }}
            aria-label="Afficher les règles"
          >
            <Icon name="help_outline" size={18} />
          </button>
        </div>
      </header>

      {/* Optional in-game Theme switcher */}
      {showThemeMenu && (
        <div
          className="rounded-2xl border p-3"
          style={{
            backgroundColor: theme.colors.surfaceBg,
            borderColor: theme.colors.border,
          }}
        >
          <ThemePicker
            value={room.theme}
            onChange={(t) => {
              onChangeTheme(t);
              setShowThemeMenu(false);
            }}
            compact
          />
        </div>
      )}

      {/* Story objective strip */}
      {storyLevel && (
        <div
          className="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs"
          style={{
            backgroundColor: theme.colors.surfaceMuted,
            borderColor: theme.colors.border,
            color: theme.colors.textPrimary,
          }}
        >
          <Icon name="flag" size={15} />
          <span className="font-semibold">{storyLevel.title} :</span>
          <span className="truncate" style={{ color: theme.colors.textSecondary }}>
            {storyLevel.objectiveByTheme[room.theme]}
          </span>
        </div>
      )}

      {/* Upcoming Crisis Alerts Strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div className="flex items-center gap-1.5 font-bold" style={{ color: theme.colors.nodeDangerStroke }}>
          <Icon name="warning" size={16} />
          <span>Fin du tour :</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {room.upcomingAlerts.map((alert, idx) => {
            const node = room.nodes.find((n) => n.id === alert.nodeId);
            const label = node ? getNodeName(room.theme, node.labelIndex) : alert.nodeId;
            return (
              <span
                key={`${alert.nodeId}-${idx}`}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold"
                style={{
                  backgroundColor: theme.colors.nodeDangerBg,
                  color: '#991b1b',
                }}
              >
                <span>{label}</span>
                <span>+{alert.amount}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Interactive SVG Graph */}
      <GameBoardSvg
        nodes={room.nodes}
        edges={room.edges}
        players={room.players}
        activePlayerId={activePlayer?.id ?? ''}
        upcomingAlerts={room.upcomingAlerts}
        themeId={room.theme}
        validTargetIds={validTargetIds}
        selectedSourceId={transferSourceId}
        onSelectNode={handleSelectNode}
      />

      {/* Active Turn & Guidance Banner */}
      <div
        className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs"
        style={{
          backgroundColor: isMyTurn ? theme.colors.accentBg : theme.colors.surfaceMuted,
          borderColor: isMyTurn ? theme.colors.accent : theme.colors.border,
          color: isMyTurn ? theme.colors.accentText : theme.colors.textPrimary,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
            style={{ backgroundColor: activePlayer?.color ?? theme.colors.accent }}
          >
            {activePlayer?.name.slice(0, 1).toUpperCase()}
          </span>
          <p className="font-medium leading-snug">{getInstructionText()}</p>
        </div>

        {selectedCard && (
          <button
            type="button"
            onClick={() => {
              setSelectedCardId(null);
              setTransferSourceId(null);
            }}
            className="shrink-0 rounded-lg border px-2 py-1 text-[11px] font-bold"
            style={{
              borderColor: theme.colors.accent,
              backgroundColor: theme.colors.surfaceBg,
              color: theme.colors.textPrimary,
            }}
          >
            Annuler
          </button>
        )}

        {!isMyTurn && backendMode === 'local' && activePlayer && (
          <button
            type="button"
            onClick={() => {
              setSelectedCardId(null);
              setTransferSourceId(null);
              onSwitchLocalSeat(activePlayer.id);
            }}
            className="shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white"
            style={{ backgroundColor: activePlayer.color }}
          >
            <Icon name="swap_horiz" size={14} />
            <span>Jouer {activePlayer.name}</span>
          </button>
        )}
      </div>

      {/* Private Player Hand (3 cards) */}
      <section
        className="rounded-2xl border p-3.5"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: theme.colors.textPrimary }}>
            <Icon name="visibility_off" size={15} />
            <span>Main privée — {viewingPlayer?.name}</span>
          </div>
          <span className="text-[11px]" style={{ color: theme.colors.textSecondary }}>
            {isMyTurn ? 'Choisissez 1 carte' : 'En attente'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(viewingPlayer?.hand ?? []).map((card) => {
            const copy = theme.cards[card.type];
            const isSelected = selectedCardId === card.id;
            return (
              <button
                key={card.id}
                type="button"
                disabled={!isMyTurn}
                onClick={() => handleSelectCard(card)}
                className="flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all disabled:opacity-55"
                style={{
                  borderColor: isSelected ? theme.colors.accent : theme.colors.border,
                  backgroundColor: isSelected ? theme.colors.accentBg : theme.colors.surfaceMuted,
                  color: isSelected ? theme.colors.accentText : theme.colors.textPrimary,
                  transform: isSelected ? 'translateY(-2px)' : undefined,
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: isSelected ? theme.colors.accent : theme.colors.surfaceBg,
                      color: isSelected ? '#ffffff' : theme.colors.textPrimary,
                    }}
                  >
                    <Icon name={copy.icon} size={16} />
                  </span>
                  {isSelected && <Icon name="radio_button_checked" size={14} />}
                </div>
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

      {/* Compact Action Log */}
      <section
        className="rounded-2xl border p-3"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div className="mb-2 flex items-center gap-1.5 text-xs font-bold" style={{ color: theme.colors.textSecondary }}>
          <Icon name="history" size={15} />
          <span>Journal tactique</span>
        </div>
        <ul className="max-h-28 space-y-1.5 overflow-y-auto pr-1 text-xs">
          {room.log.slice(0, 8).map((entry) => {
            const iconName =
              entry.type === 'cascade'
                ? 'local_fire_department'
                : entry.type === 'shield'
                  ? 'shield'
                  : entry.type === 'alert'
                    ? 'bolt'
                    : entry.type === 'system'
                      ? 'info'
                      : 'play_arrow';
            const color =
              entry.type === 'cascade'
                ? theme.colors.nodeDangerStroke
                : entry.type === 'shield'
                  ? theme.colors.shieldStroke
                  : theme.colors.textSecondary;

            return (
              <li key={entry.id} className="flex items-start gap-1.5 leading-snug">
                <span style={{ color }} className="mt-0.5 shrink-0">
                  <Icon name={iconName} size={14} />
                </span>
                <span style={{ color: theme.colors.textPrimary }}>
                  <strong className="mr-1 opacity-60">T{entry.turn}</strong>
                  {entry.message}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <RulesModal open={showRules} onClose={() => setShowRules(false)} themeId={room.theme} />
    </div>
  );
}
