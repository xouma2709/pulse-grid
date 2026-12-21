import { DIFFICULTIES, PLAYER_COLORS, THEMES } from '@/lib/themes';
import { getStoryLevel } from '@/lib/levels';
import {
  Alert,
  Card,
  CardType,
  DifficultyId,
  Edge,
  GameNode,
  LogEntry,
  Player,
  RoomState,
  ThemeId,
} from '@/types/game';

/**
 * Deterministic PRNG (Mulberry32). Returns a float in [0, 1) and the next integer state.
 */
export function nextRandom(state: number): { value: number; nextState: number } {
  const nextState = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(nextState ^ (nextState >>> 15), 1 | nextState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

export function generateRoomCode(seed = Date.now()): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rng = seed | 0;
  let code = '';
  for (let i = 0; i < 4; i++) {
    const r = nextRandom(rng);
    rng = r.nextState;
    code += alphabet[Math.floor(r.value * alphabet.length)];
  }
  return code;
}

export function getNodeName(theme: ThemeId, labelIndex: number): string {
  const names = THEMES[theme].nodeNames;
  return names[labelIndex % names.length];
}

export function getNeighbors(edges: Edge[], nodeId: string): string[] {
  const result: string[] = [];
  for (const [a, b] of edges) {
    if (a === nodeId) result.push(b);
    else if (b === nodeId) result.push(a);
  }
  return result;
}

export function areAdjacent(edges: Edge[], a: string, b: string): boolean {
  return edges.some(([u, v]) => (u === a && v === b) || (u === b && v === a));
}

function drawCard(
  difficulty: DifficultyId,
  rngState: number,
  counter: number
): { card: Card; nextRng: number } {
  const weights = DIFFICULTIES[difficulty].cardWeights;
  const entries: Array<[CardType, number]> = [
    ['repair', weights.repair],
    ['mobile', weights.mobile],
    ['transfer', weights.transfer],
    ['shield', weights.shield],
  ];
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  const r = nextRandom(rngState);
  let pick = r.value * total;
  let chosen: CardType = 'repair';
  for (const [type, weight] of entries) {
    pick -= weight;
    if (pick <= 0) {
      chosen = type;
      break;
    }
  }
  return {
    card: {
      id: `c_${counter}_${Math.abs(r.nextState).toString(36).slice(0, 5)}`,
      type: chosen,
    },
    nextRng: r.nextState,
  };
}

function drawHand(
  difficulty: DifficultyId,
  rngState: number,
  seedCounter: number
): { hand: Card[]; nextRng: number } {
  const hand: Card[] = [];
  let rng = rngState;
  for (let i = 0; i < 3; i++) {
    const res = drawCard(difficulty, rng, seedCounter + i);
    hand.push(res.card);
    rng = res.nextRng;
  }
  return { hand, nextRng: rng };
}

/**
 * Generates a connected, visually balanced 8-10 node graph for Arcade mode.
 */
export function generateArcadeGraph(
  rngState: number,
  difficulty: DifficultyId
): { nodes: GameNode[]; edges: Edge[]; nextRng: number } {
  let rng = rngState;
  const rCount = nextRandom(rng);
  rng = rCount.nextState;
  const nodeCount = 8 + Math.floor(rCount.value * 3); // 8, 9, or 10

  const innerCount = nodeCount >= 9 ? 2 : 1;
  const outerCount = nodeCount - innerCount;

  const cx = 200;
  const cy = 178;
  const rx = 142;
  const ry = 124;

  const nodes: GameNode[] = [];

  for (let i = 0; i < outerCount; i++) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / outerCount;
    const jx = nextRandom(rng);
    rng = jx.nextState;
    const jy = nextRandom(rng);
    rng = jy.nextState;
    const x = Math.round(cx + Math.cos(angle) * rx + (jx.value - 0.5) * 20);
    const y = Math.round(cy + Math.sin(angle) * ry + (jy.value - 0.5) * 16);

    nodes.push({
      id: `n${i}`,
      labelIndex: i,
      x: Math.max(46, Math.min(354, x)),
      y: Math.max(40, Math.min(315, y)),
      overload: 0,
      failed: false,
      shielded: false,
    });
  }

  for (let j = 0; j < innerCount; j++) {
    const idx = outerCount + j;
    const x = innerCount === 1 ? cx : j === 0 ? cx - 52 : cx + 52;
    const y = innerCount === 1 ? cy : j === 0 ? cy - 12 : cy + 12;
    nodes.push({
      id: `n${idx}`,
      labelIndex: idx,
      x,
      y,
      overload: 0,
      failed: false,
      shielded: false,
    });
  }

  const edgeSet = new Set<string>();
  const edges: Edge[] = [];
  const addEdge = (a: string, b: string) => {
    if (a === b) return;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (!edgeSet.has(key)) {
      edgeSet.add(key);
      edges.push([a, b]);
    }
  };

  // Connect outer ring (guarantees connectivity for outer nodes)
  for (let i = 0; i < outerCount; i++) {
    addEdge(`n${i}`, `n${(i + 1) % outerCount}`);
  }

  // Connect each inner hub to its 3 nearest outer nodes
  for (let j = 0; j < innerCount; j++) {
    const hub = nodes[outerCount + j];
    const sortedOuter = nodes
      .slice(0, outerCount)
      .map((o) => ({
        id: o.id,
        dist: Math.hypot(o.x - hub.x, o.y - hub.y),
      }))
      .sort((a, b) => a.dist - b.dist);

    for (let k = 0; k < Math.min(3, sortedOuter.length); k++) {
      addEdge(hub.id, sortedOuter[k].id);
    }
  }

  // Connect the 2 inner hubs if present
  if (innerCount === 2) {
    addEdge(`n${outerCount}`, `n${outerCount + 1}`);
  }

  // Add 1 extra tactical chord on the outer ring
  const rChord = nextRandom(rng);
  rng = rChord.nextState;
  const startIdx = Math.floor(rChord.value * outerCount);
  addEdge(`n${startIdx}`, `n${(startIdx + 2) % outerCount}`);

  // Seed initial overloads based on difficulty
  const initialHotspots = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 3 : 4;
  for (let h = 0; h < initialHotspots; h++) {
    const rNode = nextRandom(rng);
    rng = rNode.nextState;
    const target = nodes[Math.floor(rNode.value * nodes.length)];
    if (target.overload < 2) {
      target.overload = (target.overload + 1) as 0 | 1 | 2 | 3;
    }
  }

  return { nodes, edges, nextRng: rng };
}

function drawUpcomingAlerts(
  nodes: GameNode[],
  difficulty: DifficultyId,
  rngState: number
): { alerts: Alert[]; nextRng: number } {
  const activeNodes = nodes.filter((n) => !n.failed);
  if (activeNodes.length === 0) {
    return { alerts: [], nextRng: rngState };
  }

  const cfg = DIFFICULTIES[difficulty].alertsPerTurn;
  let rng = rngState;

  let count = cfg.min;
  if (cfg.max > cfg.min) {
    const rExtra = nextRandom(rng);
    rng = rExtra.nextState;
    if (rExtra.value < cfg.extraChance) {
      count = cfg.max;
    }
  }

  // Prefer distinct nodes for alerts when possible
  const alerts: Alert[] = [];
  const chosen = new Set<string>();
  const targetCount = Math.min(count, activeNodes.length);

  let guard = 0;
  while (alerts.length < targetCount && guard < 30) {
    guard++;
    const rPick = nextRandom(rng);
    rng = rPick.nextState;
    const candidate = activeNodes[Math.floor(rPick.value * activeNodes.length)];
    if (!chosen.has(candidate.id)) {
      chosen.add(candidate.id);
      alerts.push({ nodeId: candidate.id, amount: 1 });
    }
  }

  return { alerts, nextRng: rng };
}

function makeLog(
  turn: number,
  type: LogEntry['type'],
  message: string,
  seq: number
): LogEntry {
  return {
    id: `log_${turn}_${seq}_${Math.random().toString(36).slice(2, 6)}`,
    turn,
    type,
    message,
  };
}

export function createInitialRoom(
  code: string,
  hostName: string,
  theme: ThemeId = 'network',
  seed = Date.now(),
  options?: {
    mode?: 'arcade' | 'story';
    storyLevel?: number;
    difficulty?: DifficultyId;
    uid?: string;
  }
): { room: RoomState; playerId: string } {
  const playerId = `p_${Math.abs(seed).toString(36).slice(0, 6)}_1`;
  const cleanName = hostName.trim().slice(0, 18) || 'Joueur 1';
  const mode = options?.mode ?? 'arcade';
  const storyLevel = options?.storyLevel ?? 1;
  const difficulty = options?.difficulty ?? 'medium';

  const room: RoomState = {
    code: code.toUpperCase(),
    phase: 'lobby',
    mode,
    storyLevel,
    difficulty,
    theme,
    turn: 1,
    maxTurns:
      mode === 'story'
        ? getStoryLevel(storyLevel).maxTurns
        : DIFFICULTIES[difficulty].arcadeMaxTurns,
    maxFailedNodes: DIFFICULTIES[difficulty].maxFailedNodes,
    nodes: [],
    edges: [],
    players: [
      {
        id: playerId,
        ...(options?.uid ? { uid: options.uid } : {}),
        name: cleanName,
        color: PLAYER_COLORS[0],
        nodeId: 'n0',
        hand: [],
        isHost: true,
      },
    ],
    activePlayerIndex: 0,
    hasMovedThisTurn: false,
    upcomingAlerts: [],
    log: [],
    messages: [],
    stats: {
      actionsPlayed: 0,
      cascadesTriggered: 0,
      shieldsBlocked: 0,
      overloadReduced: 0,
    },
    rngState: seed | 0,
    updatedAt: Date.now(),
  };

  return { room, playerId };
}

export function addPlayerToRoom(
  room: RoomState,
  playerName: string,
  uid?: string
): { room: RoomState; playerId: string } {
  if (room.phase !== 'lobby') {
    throw new Error('La partie a déjà commencé.');
  }
  if (room.players.length >= 4) {
    throw new Error('Le salon est complet (4 joueurs maximum).');
  }

  const index = room.players.length;
  const playerId = `p_${Date.now().toString(36).slice(-5)}_${index + 1}`;
  const cleanName = playerName.trim().slice(0, 18) || `Joueur ${index + 1}`;

  const nextRoom: RoomState = {
    ...room,
    players: [
      ...room.players,
      {
        id: playerId,
        ...(uid ? { uid } : {}),
        name: cleanName,
        color: PLAYER_COLORS[index % PLAYER_COLORS.length],
        nodeId: 'n0',
        hand: [],
        isHost: false,
      },
    ],
    updatedAt: Date.now(),
  };

  return { room: nextRoom, playerId };
}

export function addChatMessage(
  room: RoomState,
  senderName: string,
  senderColor: string,
  text: string
): RoomState {
  const clean = text.trim().slice(0, 140);
  if (!clean) return room;
  const entry = {
    id: `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    senderName,
    senderColor,
    text: clean,
    createdAt: Date.now(),
  };
  return {
    ...room,
    messages: [...(room.messages ?? []), entry].slice(-30),
    updatedAt: Date.now(),
  };
}

export function updateRoomSettings(
  room: RoomState,
  patch: Partial<Pick<RoomState, 'mode' | 'storyLevel' | 'difficulty' | 'theme'>>
): RoomState {
  const nextDifficulty = patch.difficulty ?? room.difficulty;
  const nextMode = patch.mode ?? room.mode;
  const nextStoryLevel = patch.storyLevel ?? room.storyLevel;

  return {
    ...room,
    ...patch,
    maxTurns:
      nextMode === 'story'
        ? getStoryLevel(nextStoryLevel).maxTurns
        : DIFFICULTIES[nextDifficulty].arcadeMaxTurns,
    maxFailedNodes: DIFFICULTIES[nextDifficulty].maxFailedNodes,
    updatedAt: Date.now(),
  };
}

export function startGame(room: RoomState, freshSeed?: number): RoomState {
  if (room.players.length < 1) {
    throw new Error('Il faut au moins 1 joueur pour lancer la partie.');
  }

  let rng = (freshSeed ?? room.rngState ?? Date.now()) | 0;
  let nodes: GameNode[];
  let edges: Edge[];
  let maxTurns: number;

  if (room.mode === 'story') {
    const level = getStoryLevel(room.storyLevel);
    maxTurns = level.maxTurns;
    nodes = level.nodes.map((n) => ({
      id: n.id,
      labelIndex: n.labelIndex,
      x: n.x,
      y: n.y,
      overload: n.initialOverload,
      failed: false,
      shielded: Boolean(n.initialShielded),
    }));
    edges = level.edges.map(([a, b]) => [a, b]);
  } else {
    const generated = generateArcadeGraph(rng, room.difficulty);
    nodes = generated.nodes;
    edges = generated.edges;
    rng = generated.nextRng;
    maxTurns = DIFFICULTIES[room.difficulty].arcadeMaxTurns;
  }

  // Place players on distinct starting nodes spread across the graph
  const players: Player[] = room.players.map((p, idx) => {
    const startNodeIndex = Math.floor((idx * nodes.length) / room.players.length) % nodes.length;
    const handRes = drawHand(room.difficulty, rng, idx * 10 + 1);
    rng = handRes.nextRng;
    return {
      ...p,
      nodeId: nodes[startNodeIndex].id,
      hand: handRes.hand,
    };
  });

  const alertRes = drawUpcomingAlerts(nodes, room.difficulty, rng);
  rng = alertRes.nextRng;

  const themeCfg = THEMES[room.theme];
  const modeLabel =
    room.mode === 'story' ? getStoryLevel(room.storyLevel).title : 'Mode Arcade';

  return {
    ...room,
    phase: 'playing',
    turn: 1,
    maxTurns,
    maxFailedNodes: DIFFICULTIES[room.difficulty].maxFailedNodes,
    nodes,
    edges,
    players,
    activePlayerIndex: 0,
    hasMovedThisTurn: false,
    upcomingAlerts: alertRes.alerts,
    log: [
      makeLog(
        1,
        'system',
        `${modeLabel} lancé (${DIFFICULTIES[room.difficulty].label}). Tenez ${maxTurns} tours sans dépasser ${DIFFICULTIES[room.difficulty].maxFailedNodes} ${themeCfg.failureLabel.toLowerCase()}.`,
        1
      ),
    ],
    stats: {
      actionsPlayed: 0,
      cascadesTriggered: 0,
      shieldsBlocked: 0,
      overloadReduced: 0,
    },
    rngState: rng,
    updatedAt: Date.now(),
  };
}

export function getValidFreeMoveTargets(room: RoomState, playerId: string): string[] {
  if (room.phase !== 'playing' || room.hasMovedThisTurn) return [];
  const activePlayer = room.players[room.activePlayerIndex];
  if (!activePlayer || activePlayer.id !== playerId) return [];

  const neighbors = getNeighbors(room.edges, activePlayer.nodeId);
  return neighbors.filter((nId) => {
    const node = room.nodes.find((n) => n.id === nId);
    return Boolean(node && !node.failed);
  });
}

export function getValidPrimaryTargets(
  room: RoomState,
  playerId: string,
  cardType: CardType
): string[] {
  if (room.phase !== 'playing') return [];
  const activePlayer = room.players[room.activePlayerIndex];
  if (!activePlayer || activePlayer.id !== playerId) return [];

  const activeNodes = room.nodes.filter((n) => !n.failed);
  const currentNode = activeNodes.find((n) => n.id === activePlayer.nodeId);
  const neighbors = getNeighbors(room.edges, activePlayer.nodeId);

  switch (cardType) {
    case 'repair':
      return currentNode ? [currentNode.id] : activeNodes.map((n) => n.id);

    case 'mobile':
      return activeNodes.map((n) => n.id);

    case 'shield': {
      const localSet = new Set<string>([activePlayer.nodeId, ...neighbors]);
      return activeNodes.filter((n) => localSet.has(n.id)).map((n) => n.id);
    }

    case 'transfer': {
      const localSet = new Set<string>([activePlayer.nodeId, ...neighbors]);
      const localSources = activeNodes.filter(
        (n) =>
          localSet.has(n.id) &&
          n.overload > 0 &&
          getNeighbors(room.edges, n.id).some((nb) => {
            const nbNode = room.nodes.find((x) => x.id === nb);
            return Boolean(nbNode && !nbNode.failed);
          })
      );
      if (localSources.length > 0) {
        return localSources.map((n) => n.id);
      }
      // Fallback: any active node with overload > 0 so the card stays useful
      const anySources = activeNodes.filter(
        (n) =>
          n.overload > 0 &&
          getNeighbors(room.edges, n.id).some((nb) => {
            const nbNode = room.nodes.find((x) => x.id === nb);
            return Boolean(nbNode && !nbNode.failed);
          })
      );
      if (anySources.length > 0) {
        return anySources.map((n) => n.id);
      }
      // Board completely clean: allow targeting own node as a clean pass
      return currentNode ? [currentNode.id] : [];
    }
  }
}

export function getValidTransferDestinations(room: RoomState, sourceNodeId: string): string[] {
  const source = room.nodes.find((n) => n.id === sourceNodeId);
  if (!source || source.failed || source.overload === 0) return [];
  return getNeighbors(room.edges, sourceNodeId).filter((nbId) => {
    const nb = room.nodes.find((n) => n.id === nbId);
    return Boolean(nb && !nb.failed);
  });
}

export function performFreeMove(
  room: RoomState,
  playerId: string,
  targetNodeId: string
): RoomState {
  const validTargets = getValidFreeMoveTargets(room, playerId);
  if (!validTargets.includes(targetNodeId)) {
    throw new Error('Déplacement invalide.');
  }

  const players = room.players.map((p) =>
    p.id === playerId ? { ...p, nodeId: targetNodeId } : p
  );

  const activePlayer = room.players[room.activePlayerIndex];
  const targetNode = room.nodes.find((n) => n.id === targetNodeId)!;
  const nodeName = getNodeName(room.theme, targetNode.labelIndex);

  return {
    ...room,
    players,
    hasMovedThisTurn: true,
    log: [
      makeLog(room.turn, 'action', `${activePlayer.name} se déplace vers ${nodeName}.`, 1),
      ...room.log,
    ].slice(0, 30),
    updatedAt: Date.now(),
  };
}

function findNearestActiveNode(
  nodes: GameNode[],
  edges: Edge[],
  startNodeId: string
): string | null {
  const visited = new Set<string>([startNodeId]);
  const queue: string[] = [startNodeId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const node = nodes.find((n) => n.id === curr);
    if (node && !node.failed) return curr;
    for (const nb of getNeighbors(edges, curr)) {
      if (!visited.has(nb)) {
        visited.add(nb);
        queue.push(nb);
      }
    }
  }
  const fallback = nodes.find((n) => !n.failed);
  return fallback ? fallback.id : null;
}

function applyOverloadWave(
  nodes: GameNode[],
  edges: Edge[],
  initialTargets: string[],
  theme: ThemeId,
  turn: number,
  stats: RoomState['stats']
): { nodes: GameNode[]; stats: RoomState['stats']; logs: LogEntry[] } {
  const nextNodes = nodes.map((n) => ({ ...n }));
  const nextStats = { ...stats };
  const logs: LogEntry[] = [];
  const themeCfg = THEMES[theme];
  const cascaded = new Set<string>();
  const queue = [...initialTargets];
  let seq = 10;

  while (queue.length > 0) {
    const targetId = queue.shift()!;
    const node = nextNodes.find((n) => n.id === targetId);
    if (!node || node.failed) continue;

    const label = getNodeName(theme, node.labelIndex);

    if (node.shielded) {
      node.shielded = false;
      nextStats.shieldsBlocked += 1;
      logs.push(
        makeLog(turn, 'shield', `${themeCfg.shieldLabel} activé sur ${label} : choc bloqué.`, seq++)
      );
      continue;
    }

    if (node.overload < 3) {
      node.overload = (node.overload + 1) as 0 | 1 | 2 | 3;
      logs.push(
        makeLog(turn, 'alert', `${themeCfg.alertLabel} sur ${label} (niveau ${node.overload}/3).`, seq++)
      );
    } else if (!cascaded.has(node.id)) {
      cascaded.add(node.id);
      node.failed = true;
      nextStats.cascadesTriggered += 1;
      logs.push(
        makeLog(
          turn,
          'cascade',
          `${label} passe en ${themeCfg.failureLabel} et propage +1 aux voisins !`,
          seq++
        )
      );
      const neighbors = getNeighbors(edges, node.id);
      for (const nbId of neighbors) {
        const nb = nextNodes.find((n) => n.id === nbId);
        if (nb && !nb.failed) {
          queue.push(nbId);
        }
      }
    }
  }

  return { nodes: nextNodes, stats: nextStats, logs };
}

export function playCardAction(
  room: RoomState,
  playerId: string,
  cardId: string,
  targetNodeId: string,
  secondaryTargetId?: string
): RoomState {
  if (room.phase !== 'playing') {
    throw new Error('La partie n’est pas en cours.');
  }
  const activePlayer = room.players[room.activePlayerIndex];
  if (!activePlayer || activePlayer.id !== playerId) {
    throw new Error('Ce n’est pas votre tour.');
  }

  const cardIndex = activePlayer.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) {
    throw new Error('Carte introuvable dans votre main.');
  }
  const card = activePlayer.hand[cardIndex];
  const validPrimary = getValidPrimaryTargets(room, playerId, card.type);
  if (!validPrimary.includes(targetNodeId)) {
    throw new Error('Cible invalide pour cette carte.');
  }

  const themeCfg = THEMES[room.theme];
  const cardCopy = themeCfg.cards[card.type];
  let nodes = room.nodes.map((n) => ({ ...n }));
  let players = room.players.map((p) => ({ ...p, hand: [...p.hand] }));
  let stats = { ...room.stats, actionsPlayed: room.stats.actionsPlayed + 1 };
  const newLogs: LogEntry[] = [];

  const targetNode = nodes.find((n) => n.id === targetNodeId)!;
  const targetName = getNodeName(room.theme, targetNode.labelIndex);

  if (card.type === 'repair') {
    const before = targetNode.overload;
    targetNode.overload = Math.max(0, targetNode.overload - 2) as 0 | 1 | 2 | 3;
    const reduced = before - targetNode.overload;
    stats.overloadReduced += reduced;
    newLogs.push(
      makeLog(
        room.turn,
        'action',
        `${activePlayer.name} joue ${cardCopy.name} sur ${targetName} (-${reduced}).`,
        1
      )
    );
  } else if (card.type === 'mobile') {
    players = players.map((p) =>
      p.id === playerId ? { ...p, nodeId: targetNodeId } : p
    );
    const before = targetNode.overload;
    targetNode.overload = Math.max(0, targetNode.overload - 1) as 0 | 1 | 2 | 3;
    const reduced = before - targetNode.overload;
    stats.overloadReduced += reduced;
    newLogs.push(
      makeLog(
        room.turn,
        'action',
        `${activePlayer.name} joue ${cardCopy.name} vers ${targetName} (-${reduced}).`,
        1
      )
    );
  } else if (card.type === 'shield') {
    targetNode.shielded = true;
    newLogs.push(
      makeLog(
        room.turn,
        'shield',
        `${activePlayer.name} pose ${cardCopy.name} sur ${targetName}.`,
        1
      )
    );
  } else if (card.type === 'transfer') {
    if (targetNode.overload > 0 && secondaryTargetId) {
      const validDest = getValidTransferDestinations(room, targetNodeId);
      if (!validDest.includes(secondaryTargetId)) {
        throw new Error('Destination de transfert invalide.');
      }
      targetNode.overload = (targetNode.overload - 1) as 0 | 1 | 2 | 3;
      const destNode = nodes.find((n) => n.id === secondaryTargetId)!;
      const destName = getNodeName(room.theme, destNode.labelIndex);

      newLogs.push(
        makeLog(
          room.turn,
          'action',
          `${activePlayer.name} joue ${cardCopy.name} : ${targetName} → ${destName}.`,
          1
        )
      );

      // Apply +1 to destination (respects shield or cascade if destination was at 3)
      const transferWave = applyOverloadWave(
        nodes,
        room.edges,
        [secondaryTargetId],
        room.theme,
        room.turn,
        stats
      );
      nodes = transferWave.nodes;
      stats = transferWave.stats;
      newLogs.push(...transferWave.logs);
    } else {
      newLogs.push(
        makeLog(
          room.turn,
          'action',
          `${activePlayer.name} défausse ${cardCopy.name} (réseau déjà à 0).`,
          1
        )
      );
    }
  }

  // Replace played card
  let rng = room.rngState;
  const drawn = drawCard(room.difficulty, rng, room.turn * 100 + stats.actionsPlayed);
  rng = drawn.nextRng;
  players = players.map((p) => {
    if (p.id !== playerId) return p;
    const nextHand = [...p.hand];
    nextHand.splice(cardIndex, 1, drawn.card);
    return { ...p, hand: nextHand };
  });

  // Resolve upcoming alerts
  const alertNodeIds: string[] = [];
  for (const alert of room.upcomingAlerts) {
    for (let i = 0; i < alert.amount; i++) {
      alertNodeIds.push(alert.nodeId);
    }
  }

  const wave = applyOverloadWave(nodes, room.edges, alertNodeIds, room.theme, room.turn, stats);
  nodes = wave.nodes;
  stats = wave.stats;
  newLogs.push(...wave.logs);

  // Evacuate any player standing on a newly failed node
  players = players.map((p) => {
    const node = nodes.find((n) => n.id === p.nodeId);
    if (node && node.failed) {
      const safeId = findNearestActiveNode(nodes, room.edges, p.nodeId);
      if (safeId) return { ...p, nodeId: safeId };
    }
    return p;
  });

  // Check end-game conditions
  const failedCount = nodes.filter((n) => n.failed).length;
  const activeCount = nodes.length - failedCount;

  let nextPhase: RoomState['phase'] = 'playing';
  let nextTurn = room.turn;
  let nextPlayerIndex = room.activePlayerIndex;
  let nextAlerts: Alert[] = [];

  if (failedCount >= room.maxFailedNodes || activeCount === 0) {
    nextPhase = 'lost';
    newLogs.push(makeLog(room.turn, 'system', `${themeCfg.defeatTitle} (${failedCount} pannes).`, 99));
  } else if (room.turn >= room.maxTurns) {
    nextPhase = 'won';
    newLogs.push(makeLog(room.turn, 'system', `${themeCfg.victoryTitle} ! Mission accomplie.`, 99));
  } else {
    nextTurn = room.turn + 1;
    nextPlayerIndex = (room.activePlayerIndex + 1) % players.length;
    const drawnAlerts = drawUpcomingAlerts(nodes, room.difficulty, rng);
    nextAlerts = drawnAlerts.alerts;
    rng = drawnAlerts.nextRng;
  }

  return {
    ...room,
    phase: nextPhase,
    turn: nextTurn,
    nodes,
    edges: room.edges,
    players,
    activePlayerIndex: nextPlayerIndex,
    hasMovedThisTurn: false,
    upcomingAlerts: nextAlerts,
    log: [...newLogs.reverse(), ...room.log].slice(0, 35),
    stats,
    rngState: rng,
    updatedAt: Date.now(),
  };
}
