'use client';

import { getNodeName } from '@/lib/gameEngine';
import { THEMES } from '@/lib/themes';
import { Alert, Edge, GameNode, Player, ThemeId } from '@/types/game';

interface GameBoardSvgProps {
  nodes: GameNode[];
  edges: Edge[];
  players: Player[];
  activePlayerId: string;
  upcomingAlerts: Alert[];
  themeId: ThemeId;
  validTargetIds: string[];
  selectedSourceId: string | null;
  onSelectNode: (nodeId: string) => void;
}

export function GameBoardSvg({
  nodes,
  edges,
  players,
  activePlayerId,
  upcomingAlerts,
  themeId,
  validTargetIds,
  selectedSourceId,
  onSelectNode,
}: GameBoardSvgProps) {
  const theme = THEMES[themeId];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const validSet = new Set(validTargetIds);

  const alertMap = new Map<string, number>();
  for (const alert of upcomingAlerts) {
    alertMap.set(alert.nodeId, (alertMap.get(alert.nodeId) ?? 0) + alert.amount);
  }

  const getNodeVisuals = (node: GameNode) => {
    if (node.failed) {
      return {
        bg: theme.colors.nodeFailedBg,
        stroke: theme.colors.nodeFailedStroke,
        text: '#ffffff',
      };
    }
    switch (node.overload) {
      case 0:
        return {
          bg: theme.colors.nodeStableBg,
          stroke: theme.colors.nodeStableStroke,
          text: theme.colors.textPrimary,
        };
      case 1:
        return {
          bg: theme.colors.nodeWarnBg,
          stroke: theme.colors.nodeWarnStroke,
          text: '#713f12',
        };
      case 2:
        return {
          bg: theme.colors.nodeCritBg,
          stroke: theme.colors.nodeCritStroke,
          text: '#9a3412',
        };
      case 3:
        return {
          bg: theme.colors.nodeDangerBg,
          stroke: theme.colors.nodeDangerStroke,
          text: '#991b1b',
        };
    }
  };

  return (
    <div
      className="w-full rounded-2xl border overflow-hidden select-none"
      style={{
        backgroundColor: theme.colors.surfaceBg,
        borderColor: theme.colors.border,
      }}
    >
      <svg
        viewBox="0 0 400 352"
        className="w-full h-auto block touch-manipulation"
        role="img"
        aria-label="Plateau de jeu interactif"
      >
        {/* Edges */}
        <g>
          {edges.map(([aId, bId]) => {
            const a = nodeMap.get(aId);
            const b = nodeMap.get(bId);
            if (!a || !b) return null;
            const isBroken = a.failed || b.failed;
            const isTransferEdge =
              selectedSourceId !== null &&
              ((aId === selectedSourceId && validSet.has(bId)) ||
                (bId === selectedSourceId && validSet.has(aId)));

            return (
              <line
                key={`${aId}-${bId}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={isTransferEdge ? theme.colors.accent : theme.colors.edgeStroke}
                strokeWidth={isTransferEdge ? 3.5 : 2}
                strokeDasharray={isBroken ? '4 4' : undefined}
                opacity={isBroken ? 0.35 : 0.85}
              />
            );
          })}
        </g>

        {/* Nodes */}
        <g>
          {nodes.map((node) => {
            const visuals = getNodeVisuals(node);
            const isSelectable = validSet.has(node.id);
            const isSelectedSource = selectedSourceId === node.id;
            const alertAmount = alertMap.get(node.id) ?? 0;
            const nodePlayers = players.filter((p) => p.nodeId === node.id);
            const label = getNodeName(themeId, node.labelIndex);

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => {
                  if (isSelectable) onSelectNode(node.id);
                }}
                style={{ cursor: isSelectable ? 'pointer' : 'default' }}
                role={isSelectable ? 'button' : undefined}
                tabIndex={isSelectable ? 0 : undefined}
                aria-label={`${label}, niveau ${node.failed ? 'en panne' : `${node.overload} sur 3`}`}
                onKeyDown={(e) => {
                  if (isSelectable && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onSelectNode(node.id);
                  }
                }}
              >
                {/* Targetable halo */}
                {isSelectable && (
                  <circle
                    r={28}
                    fill={theme.colors.accentBg}
                    fillOpacity={0.55}
                    stroke={theme.colors.accent}
                    strokeWidth={2.5}
                    strokeDasharray="5 3"
                  />
                )}

                {/* Selected source highlight */}
                {isSelectedSource && (
                  <circle
                    r={28}
                    fill="none"
                    stroke={theme.colors.accent}
                    strokeWidth={3}
                  />
                )}

                {/* Shield ring */}
                {node.shielded && !node.failed && (
                  <circle
                    r={24.5}
                    fill="none"
                    stroke={theme.colors.shieldStroke}
                    strokeWidth={2.5}
                  />
                )}

                {/* Main node circle */}
                <circle
                  r={20}
                  fill={visuals.bg}
                  stroke={visuals.stroke}
                  strokeWidth={node.overload === 3 && !node.failed ? 3 : 2.2}
                />

                {/* Center overload value or failed cross */}
                {node.failed ? (
                  <g stroke="#ffffff" strokeWidth={2.6} strokeLinecap="round">
                    <line x1={-6} y1={-6} x2={6} y2={6} />
                    <line x1={6} y1={-6} x2={-6} y2={6} />
                  </g>
                ) : (
                  <>
                    <text
                      y={2}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill={visuals.text}
                    >
                      {node.overload}
                    </text>
                    {/* 3 overload pips */}
                    <g transform="translate(0, 12)">
                      {[-5, 0, 5].map((px, idx) => (
                        <circle
                          key={px}
                          cx={px}
                          cy={0}
                          r={2}
                          fill={idx < node.overload ? visuals.stroke : 'transparent'}
                          stroke={visuals.stroke}
                          strokeWidth={1}
                        />
                      ))}
                    </g>
                  </>
                )}

                {/* Upcoming alert badge (top-right) */}
                {alertAmount > 0 && !node.failed && (
                  <g transform="translate(17, -17)">
                    <circle r={9.5} fill={theme.colors.alertBadgeBg} stroke="#ffffff" strokeWidth={1.5} />
                    <text
                      y={0.5}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="9"
                      fontWeight="800"
                      fill={theme.colors.alertBadgeText}
                    >
                      +{alertAmount}
                    </text>
                  </g>
                )}

                {/* Shield badge (top-left) */}
                {node.shielded && !node.failed && (
                  <g transform="translate(-17, -17)">
                    <circle r={8} fill={theme.colors.shieldStroke} stroke="#ffffff" strokeWidth={1.5} />
                    <path
                      d="M0 -4 L3.5 -2.5 V0.5 C3.5 2.6 1.8 4 0 4.6 C-1.8 4 -3.5 2.6 -3.5 0.5 V-2.5 Z"
                      fill="#ffffff"
                    />
                  </g>
                )}

                {/* Player pawns positioned around top/sides of node */}
                {nodePlayers.map((player, idx) => {
                  const offsets = [
                    { dx: -18, dy: 12 },
                    { dx: 18, dy: 12 },
                    { dx: -22, dy: -2 },
                    { dx: 22, dy: -2 },
                  ];
                  const pos = offsets[idx % offsets.length];
                  const isActive = player.id === activePlayerId;
                  return (
                    <g key={player.id} transform={`translate(${pos.dx}, ${pos.dy})`}>
                      {isActive && (
                        <circle
                          r={10.5}
                          fill="none"
                          stroke={player.color}
                          strokeWidth={2}
                          opacity={0.75}
                        />
                      )}
                      <circle
                        r={8}
                        fill={player.color}
                        stroke="#ffffff"
                        strokeWidth={1.8}
                      />
                      <text
                        y={0.5}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="8.5"
                        fontWeight="800"
                        fill="#ffffff"
                      >
                        {player.name.slice(0, 1).toUpperCase()}
                      </text>
                    </g>
                  );
                })}

                {/* Node label */}
                <g transform="translate(0, 32)">
                  <rect
                    x={-Math.max(30, label.length * 3.1 + 8)}
                    y={-7}
                    width={Math.max(60, label.length * 6.2 + 16)}
                    height={14}
                    rx={4}
                    fill={theme.colors.surfaceBg}
                    fillOpacity={0.92}
                  />
                  <text
                    y={0.5}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fill={node.failed ? theme.colors.textSecondary : theme.colors.textPrimary}
                    style={{
                      textDecoration: node.failed ? 'line-through' : 'none',
                    }}
                  >
                    {label}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
