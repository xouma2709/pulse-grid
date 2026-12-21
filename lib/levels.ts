import { StoryLevelConfig } from '@/types/game';

export const STORY_LEVELS: StoryLevelConfig[] = [
  {
    id: 1,
    title: 'Niveau 1 — Mise sous tension',
    maxTurns: 8,
    nodeCount: 8,
    nodes: [
      { id: 'n0', labelIndex: 0, x: 200, y: 46, initialOverload: 1 },
      { id: 'n1', labelIndex: 1, x: 315, y: 92, initialOverload: 0 },
      { id: 'n2', labelIndex: 2, x: 345, y: 190, initialOverload: 1 },
      { id: 'n3', labelIndex: 3, x: 280, y: 292, initialOverload: 0 },
      { id: 'n4', labelIndex: 4, x: 120, y: 292, initialOverload: 0 },
      { id: 'n5', labelIndex: 5, x: 55, y: 190, initialOverload: 1 },
      { id: 'n6', labelIndex: 6, x: 85, y: 92, initialOverload: 0 },
      { id: 'n7', labelIndex: 7, x: 200, y: 175, initialOverload: 0 },
    ],
    edges: [
      ['n0', 'n1'],
      ['n1', 'n2'],
      ['n2', 'n3'],
      ['n3', 'n4'],
      ['n4', 'n5'],
      ['n5', 'n6'],
      ['n6', 'n0'],
      ['n7', 'n0'],
      ['n7', 'n2'],
      ['n7', 'n4'],
      ['n7', 'n6'],
    ],
    objectiveByTheme: {
      network: 'Maintenir la boucle urbaine stable pendant 8 tours.',
      cyber: 'Protéger l’anneau de serveurs principaux pendant 8 tours.',
      weather: 'Contenir la montée des eaux sur la baie pendant 8 tours.',
      metro: 'Assurer la fluidité de la ligne circulaire pendant 8 tours.',
    },
    briefingByTheme: {
      network:
        'Une première vague de froid fait grimper la demande. Coordonnez vos interventions autour du relais central avant que les pics ne se propagent.',
      cyber:
        'Un scan massif cible vos services périphériques. Gardez le cœur du cluster sain pendant la montée en charge.',
      weather:
        'Les premières grandes marées fragilisent la digue extérieure. Répartissez vos équipes autour de l’estuaire.',
      metro:
        'Heure de pointe matinale : plusieurs stations périphériques saturent. Régulez les flux avant la congestion du centre.',
    },
  },
  {
    id: 2,
    title: 'Niveau 2 — Goulet d’étranglement',
    maxTurns: 10,
    nodeCount: 8,
    nodes: [
      { id: 'n0', labelIndex: 0, x: 75, y: 78, initialOverload: 1 },
      { id: 'n1', labelIndex: 1, x: 150, y: 155, initialOverload: 2 },
      { id: 'n2', labelIndex: 2, x: 65, y: 245, initialOverload: 0 },
      { id: 'n3', labelIndex: 3, x: 150, y: 295, initialOverload: 1 },
      { id: 'n4', labelIndex: 4, x: 250, y: 155, initialOverload: 2 },
      { id: 'n5', labelIndex: 5, x: 325, y: 78, initialOverload: 0 },
      { id: 'n6', labelIndex: 6, x: 335, y: 245, initialOverload: 1 },
      { id: 'n7', labelIndex: 7, x: 250, y: 295, initialOverload: 0 },
    ],
    edges: [
      ['n0', 'n1'],
      ['n0', 'n2'],
      ['n2', 'n1'],
      ['n2', 'n3'],
      ['n3', 'n1'],
      ['n1', 'n4'],
      ['n3', 'n7'],
      ['n4', 'n5'],
      ['n4', 'n6'],
      ['n5', 'n6'],
      ['n6', 'n7'],
      ['n4', 'n7'],
    ],
    objectiveByTheme: {
      network: 'Empêcher la coupure entre les secteurs Ouest et Est sur 10 tours.',
      cyber: 'Préserver les deux passerelles centrales pendant 10 tours.',
      weather: 'Tenir les deux écluses reliant les bassins pendant 10 tours.',
      metro: 'Maintenir les deux pôles de correspondance ouverts sur 10 tours.',
    },
    briefingByTheme: {
      network:
        'Deux zones électriques ne sont reliées que par deux lignes critiques déjà chargées. Si l’un des ponts cède, la surcharge rebondira des deux côtés.',
      cyber:
        'Votre architecture est scindée en deux zones. Les passerelles internes encaissent déjà un trafic anormal.',
      weather:
        'Deux bassins côtiers communiquent par un canal étroit. Soulagez les écluses avant qu’elles ne débordent.',
      metro:
        'Deux grands pôles concentrent toutes les correspondances Est-Ouest. Évitez leur saturation simultanée.',
    },
  },
  {
    id: 3,
    title: 'Niveau 3 — Effet domino',
    maxTurns: 11,
    nodeCount: 9,
    nodes: [
      { id: 'n0', labelIndex: 2, x: 200, y: 175, initialOverload: 2 },
      { id: 'n1', labelIndex: 0, x: 200, y: 48, initialOverload: 1 },
      { id: 'n2', labelIndex: 1, x: 325, y: 105, initialOverload: 1 },
      { id: 'n3', labelIndex: 7, x: 342, y: 225, initialOverload: 0 },
      { id: 'n4', labelIndex: 5, x: 258, y: 305, initialOverload: 1 },
      { id: 'n5', labelIndex: 4, x: 142, y: 305, initialOverload: 0 },
      { id: 'n6', labelIndex: 6, x: 58, y: 225, initialOverload: 1 },
      { id: 'n7', labelIndex: 3, x: 75, y: 105, initialOverload: 1 },
      { id: 'n8', labelIndex: 8, x: 200, y: 255, initialOverload: 0 },
    ],
    edges: [
      ['n0', 'n1'],
      ['n0', 'n2'],
      ['n0', 'n3'],
      ['n0', 'n6'],
      ['n0', 'n7'],
      ['n0', 'n8'],
      ['n1', 'n2'],
      ['n2', 'n3'],
      ['n3', 'n4'],
      ['n4', 'n8'],
      ['n8', 'n5'],
      ['n5', 'n6'],
      ['n6', 'n7'],
      ['n7', 'n1'],
    ],
    objectiveByTheme: {
      network: 'Protéger le relais central et survivre 11 tours sans effondrement.',
      cyber: 'Isoler le nœud cœur des réactions en chaîne pendant 11 tours.',
      weather: 'Empêcher l’inondation du bassin central pendant 11 tours.',
      metro: 'Désengorger la station centrale Châtelet pendant 11 tours.',
    },
    briefingByTheme: {
      network:
        'Le relais central est connecté à 6 postes. S’il disjoncte, toute la couronne prendra un pic simultané.',
      cyber:
        'Le serveur central concentre 6 liaisons actives. Un crash au centre déclencherait une cascade immédiate.',
      weather:
        'L’estuaire alimente toutes les digues voisines. Utilisez vos barrages au bon moment pour casser la propagation.',
      metro:
        'La station centrale redistribue 6 lignes. Gardez-la sous le seuil critique à tout prix.',
    },
  },
  {
    id: 4,
    title: 'Niveau 4 — Double front',
    maxTurns: 12,
    nodeCount: 9,
    nodes: [
      { id: 'n0', labelIndex: 0, x: 90, y: 65, initialOverload: 2 },
      { id: 'n1', labelIndex: 1, x: 200, y: 55, initialOverload: 1 },
      { id: 'n2', labelIndex: 2, x: 310, y: 65, initialOverload: 2 },
      { id: 'n3', labelIndex: 3, x: 65, y: 175, initialOverload: 1 },
      { id: 'n4', labelIndex: 4, x: 200, y: 175, initialOverload: 0, initialShielded: true },
      { id: 'n5', labelIndex: 5, x: 335, y: 175, initialOverload: 1 },
      { id: 'n6', labelIndex: 6, x: 90, y: 290, initialOverload: 2 },
      { id: 'n7', labelIndex: 7, x: 200, y: 300, initialOverload: 0 },
      { id: 'n8', labelIndex: 8, x: 310, y: 290, initialOverload: 2 },
    ],
    edges: [
      ['n0', 'n1'],
      ['n1', 'n2'],
      ['n0', 'n3'],
      ['n1', 'n4'],
      ['n2', 'n5'],
      ['n3', 'n4'],
      ['n4', 'n5'],
      ['n3', 'n6'],
      ['n4', 'n7'],
      ['n5', 'n8'],
      ['n6', 'n7'],
      ['n7', 'n8'],
    ],
    objectiveByTheme: {
      network: 'Stabiliser les quatre coins en alerte sur une grille 3×3 (12 tours).',
      cyber: 'Repousser une attaque coordonnée sur les 4 clusters périphériques (12 tours).',
      weather: 'Contenir la tempête sur les quatre digues exposées (12 tours).',
      metro: 'Absorber l’affluence simultanée aux quatre terminus (12 tours).',
    },
    briefingByTheme: {
      network:
        'Les quatre postes d’angle sont déjà en niveau critique. Le centre dispose d’un disjoncteur initial pour absorber le premier choc.',
      cyber:
        'Quatre nœuds périphériques subissent une attaque simultanée. Exploitez la mobilité et les reroutages pour couvrir toute la grille.',
      weather:
        'La tempête frappe le littoral par le nord et le sud en même temps. Divisez vos équipes pour ne laisser aucun angle céder.',
      metro:
        'Les quatre grands terminus saturent en même temps. Coordonnez vos navettes sans laisser le centre se bloquer.',
    },
  },
  {
    id: 5,
    title: 'Niveau 5 — Crise totale',
    maxTurns: 14,
    nodeCount: 10,
    nodes: [
      { id: 'n0', labelIndex: 0, x: 200, y: 40, initialOverload: 2 },
      { id: 'n1', labelIndex: 1, x: 315, y: 80, initialOverload: 1 },
      { id: 'n2', labelIndex: 2, x: 350, y: 175, initialOverload: 2 },
      { id: 'n3', labelIndex: 3, x: 315, y: 270, initialOverload: 1 },
      { id: 'n4', labelIndex: 4, x: 200, y: 315, initialOverload: 2 },
      { id: 'n5', labelIndex: 5, x: 85, y: 270, initialOverload: 1 },
      { id: 'n6', labelIndex: 6, x: 50, y: 175, initialOverload: 2 },
      { id: 'n7', labelIndex: 7, x: 85, y: 80, initialOverload: 1 },
      { id: 'n8', labelIndex: 8, x: 145, y: 175, initialOverload: 1 },
      { id: 'n9', labelIndex: 9, x: 255, y: 175, initialOverload: 1 },
    ],
    edges: [
      ['n0', 'n1'],
      ['n1', 'n2'],
      ['n2', 'n3'],
      ['n3', 'n4'],
      ['n4', 'n5'],
      ['n5', 'n6'],
      ['n6', 'n7'],
      ['n7', 'n0'],
      ['n8', 'n6'],
      ['n8', 'n7'],
      ['n8', 'n5'],
      ['n8', 'n0'],
      ['n8', 'n9'],
      ['n9', 'n2'],
      ['n9', 'n1'],
      ['n9', 'n3'],
      ['n9', 'n4'],
    ],
    objectiveByTheme: {
      network: 'Tenir le réseau complet de 10 postes pendant 14 tours de crise maximale.',
      cyber: 'Maintenir le maillage de 10 datacenters debout pendant 14 tours.',
      weather: 'Protéger l’ensemble du système de digues pendant 14 tours de tempête.',
      metro: 'Éviter la paralysie du grand réseau métropolitain pendant 14 tours.',
    },
    briefingByTheme: {
      network:
        'Tempête hivernale historique : 10 postes interconnectés, 4 points chauds dès le départ. Chaque carte compte.',
      cyber:
        'Assaut persistant sur toute la topologie maillée. Sans coordination serrée, les cascades seront fatales.',
      weather:
        'Alerte rouge sur tout le littoral. Anticipez les prochaines vagues et sacrifiez intelligemment si nécessaire.',
      metro:
        'Grève partielle et affluence record sur les 10 grandes stations. Tenez bon jusqu’à la fin du service de pointe.',
    },
  },
];

export function getStoryLevel(levelNumber: number): StoryLevelConfig {
  const clamped = Math.max(1, Math.min(STORY_LEVELS.length, levelNumber));
  return STORY_LEVELS[clamped - 1];
}
