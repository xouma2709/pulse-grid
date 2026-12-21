export type ThemeId = 'network' | 'cyber' | 'weather' | 'metro';

export type DifficultyId = 'easy' | 'medium' | 'hard';

export type GameMode = 'arcade' | 'story';

export type CardType = 'repair' | 'mobile' | 'transfer' | 'shield';

export type RoomPhase = 'lobby' | 'playing' | 'won' | 'lost';

export interface Card {
  id: string;
  type: CardType;
}

export interface GameNode {
  id: string;
  labelIndex: number;
  x: number;
  y: number;
  overload: 0 | 1 | 2 | 3;
  failed: boolean;
  shielded: boolean;
}

export type Edge = [string, string];

export interface Player {
  id: string;
  uid?: string;
  name: string;
  color: string;
  nodeId: string;
  hand: Card[];
  isHost: boolean;
}

export interface Alert {
  nodeId: string;
  amount: number;
}

export interface LogEntry {
  id: string;
  turn: number;
  type: 'action' | 'alert' | 'cascade' | 'shield' | 'system';
  message: string;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderColor: string;
  text: string;
  createdAt: number;
}

export interface GameStats {
  actionsPlayed: number;
  cascadesTriggered: number;
  shieldsBlocked: number;
  overloadReduced: number;
}

export interface RoomState {
  code: string;
  phase: RoomPhase;
  mode: GameMode;
  storyLevel: number; // 1..5
  difficulty: DifficultyId;
  theme: ThemeId;
  turn: number;
  maxTurns: number;
  maxFailedNodes: number;
  nodes: GameNode[];
  edges: Edge[];
  players: Player[];
  activePlayerIndex: number;
  hasMovedThisTurn: boolean;
  upcomingAlerts: Alert[];
  log: LogEntry[];
  messages: ChatMessage[];
  stats: GameStats;
  rngState: number;
  updatedAt: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string | null;
  friendCode: string;
  gamesPlayed: number;
  wins: number;
  storyCompletedLevels: number[];
  online: boolean;
  lastSeen: number;
}

export interface FriendRequest {
  fromUid: string;
  fromName: string;
  fromPhoto: string | null;
  fromFriendCode: string;
  createdAt: number;
}

export interface RoomInvite {
  id: string;
  roomCode: string;
  fromUid: string;
  fromName: string;
  theme: ThemeId;
  mode: GameMode;
  createdAt: number;
}

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  shortDesc: string;
  maxFailedNodes: number;
  arcadeMaxTurns: number;
  alertsPerTurn: {
    min: number;
    max: number;
    extraChance: number;
  };
  cardWeights: Record<CardType, number>;
}

export interface ThemeCardCopy {
  name: string;
  shortDesc: string;
  icon: string;
}

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  subtitle: string;
  icon: string;
  nodeUnit: string;
  nodeUnitPlural: string;
  overloadUnit: string;
  overloadUnitPlural: string;
  failureLabel: string;
  shieldLabel: string;
  alertLabel: string;
  victoryTitle: string;
  defeatTitle: string;
  nodeNames: string[];
  cards: Record<CardType, ThemeCardCopy>;
  colors: {
    pageBg: string;
    surfaceBg: string;
    surfaceMuted: string;
    border: string;
    textPrimary: string;
    textSecondary: string;
    accent: string;
    accentBg: string;
    accentText: string;
    edgeStroke: string;
    nodeStableBg: string;
    nodeStableStroke: string;
    nodeWarnBg: string;
    nodeWarnStroke: string;
    nodeCritBg: string;
    nodeCritStroke: string;
    nodeDangerBg: string;
    nodeDangerStroke: string;
    nodeFailedBg: string;
    nodeFailedStroke: string;
    shieldStroke: string;
    alertBadgeBg: string;
    alertBadgeText: string;
  };
}

export interface StoryLevelConfig {
  id: number;
  title: string;
  maxTurns: number;
  nodeCount: number;
  nodes: Array<{
    id: string;
    labelIndex: number;
    x: number;
    y: number;
    initialOverload: 0 | 1 | 2 | 3;
    initialShielded?: boolean;
  }>;
  edges: Edge[];
  objectiveByTheme: Record<ThemeId, string>;
  briefingByTheme: Record<ThemeId, string>;
}
