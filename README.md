# PulseGrid — PWA de jeu de société coopératif

**PulseGrid** est une Progressive Web App (PWA) de jeu de société coopératif au tour par tour pour **2 à 4 joueurs** (chacun sur son téléphone), conçue pour des parties rapides de **10 à 20 minutes** et prête à être déployée gratuitement sur **Vercel + Firebase Realtime Database**.

---

## Fonctionnalités

- **Graphe interactif SVG** de 8 à 10 nœuds connectés (surcharges `0` à `3`, propagation en cascade si panne, boucliers, alertes visibles à l'avance).
- **Anti-effet « Joueur Alpha »** : main privée de **3 cartes** par joueur (*Réparer -2*, *Intervention mobile*, *Transfert*, *Bouclier/Isolation*) + **1 déplacement gratuit** vers un voisin par tour.
- **Tutoriel guidé interactif (1 min)** intégré (`/tutorial`), accessible en 1 clic depuis l'accueil.
- **4 thèmes interchangeables à tout moment** : *Réseau / Blackout*, *Serveurs / Cyber*, *Météo / Digues*, *Énergie / Métro*.
- **2 modes de jeu** : **Arcade** (graphe procédural connexe garanti) et **Histoire** (campagne de 5 niveaux progressifs).
- **3 difficultés** : *Facile*, *Moyen*, *Difficile*.
- **PWA installable** : bouton *Installer sur votre téléphone* sur la page d'accueil (`beforeinstallprompt` + guide iOS Safari), `manifest.json`, icônes PNG et service worker `sw.js`.

---

## Démarrage en local (sans configuration)

```bash
npm install
npm run dev
```

Ouvrez `http://localhost:3000`. Sans variables Firebase, le jeu bascule automatiquement en **mode local / mock** (`localStorage` + synchronisation temps réel `BroadcastChannel` entre onglets + ajout d'équipiers Pass & Play dans le lobby).

---

## Guide de déploiement complet : Firebase + Vercel

### Étape 1 — Créer la base Firebase Realtime Database (gratuit)

1. Rendez-vous sur la [console Firebase](https://console.firebase.google.com/) et cliquez sur **Ajouter un projet** (ex. `pulse-grid`).
2. Dans le menu de gauche, ouvrez **Créer → Realtime Database**, puis cliquez sur **Créer une base de données**.
3. Choisissez la région la plus proche (ex. **Belgium (`europe-west1`)**) et démarrez en **mode verrouillé**.
4. Ouvrez l'onglet **Règles** de Realtime Database, copiez le contenu du fichier [`database.rules.json`](./database.rules.json) de ce dépôt, puis cliquez sur **Publier**.
   - Ces règles sécurisent les salons (`/rooms/{roomCode}`) ainsi que les profils, codes amis, demandes d'amis et invitations (`/users`, `/friendCodes`, `/friendRequests`, `/invites`).
5. **Activer la connexion Google (pour les amis & la sauvegarde Histoire)** :
   - Dans le menu de gauche : **Créer → Authentication → Commencer**.
   - Onglet **Sign-in method** → cliquez sur **Google** → activez-le → choisissez votre e-mail d'assistance → **Enregistrer**.
   - Onglet **Settings (Paramètres) → Domaines autorisés** → ajoutez votre domaine Vercel (ex. `votre-app.vercel.app`).
6. Revenez dans **Paramètres du projet** (icône engrenage en haut à gauche) → section **Vos applications** → cliquez sur l'icône **Web (`</>`)** pour enregistrer l'application.
7. Notez les 5 valeurs affichées dans `firebaseConfig` :
   - `apiKey`
   - `authDomain`
   - `databaseURL` *(visible aussi en haut de l'onglet Données de Realtime Database, ex. `https://pulse-grid-default-rtdb.europe-west1.firebasedatabase.app`)*
   - `projectId`
   - `appId`

### Étape 2 — Tester Firebase en local (optionnel)

Copiez `.env.example` vers `.env.local` et complétez vos 5 clés :

```env
NEXT_PUBLIC_FIREBASE_API_KEY=votre_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=votre_projet.firebaseapp.com
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://votre_projet-default-rtdb.europe-west1.firebasedatabase.app
NEXT_PUBLIC_FIREBASE_PROJECT_ID=votre_projet
NEXT_PUBLIC_FIREBASE_APP_ID=votre_app_id
```

Relancez `npm run dev` : le pied de page de l'accueil affichera **« Synchronisation Firebase Realtime Database active »**.

### Étape 3 — Déployer sur Vercel (gratuit)

1. Rendez-vous sur [vercel.com/new](https://vercel.com/new) et connectez votre compte GitHub.
2. Importez le dépôt **`pulse-grid`** (Vercel détecte automatiquement le framework **Next.js**).
3. Dépliez la section **Environment Variables** et ajoutez les 5 variables suivantes (pour *Production*, *Preview* et *Development*) :
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_DATABASE_URL`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
4. Cliquez sur **Deploy**.
5. En ~1 minute, votre application est en ligne en HTTPS (`https://votre-app.vercel.app`), prête pour des parties multi-téléphones !

### Étape 4 — Installer la PWA sur téléphone

- **Android (Chrome / Edge)** : ouvrez l'URL Vercel puis touchez le bouton **Installer** directement affiché sur la page d'accueil de PulseGrid.
- **iPhone / iPad (Safari)** : ouvrez l'URL Vercel, touchez **Installer** pour voir le rappel, ou utilisez directement **Partager → Sur l'écran d'accueil**.

---

## Architecture du code

```text
app/
  layout.tsx          # Fonts Google, Material Symbols, métadonnées PWA
  page.tsx            # Accueil (Créer / Rejoindre, Thèmes, Tutoriel, Installer PWA)
  tutorial/page.tsx   # Niveau Tutoriel guidé en 4 étapes
  room/[code]/page.tsx# Salon temps réel (Lobby, Plateau, Fin de partie)
components/
  GameBoardSvg.tsx    # Plateau graphe SVG interactif
  GameView.tsx        # HUD, alertes à venir, main privée, journal tactique
  LobbyView.tsx       # Lobby multijoueur, modes Arcade/Histoire, difficulté
  EndScreenView.tsx   # Bilan de partie, rejouer / niveau suivant
  InstallPwaButton.tsx# Bouton d'installation PWA sur l'accueil
  ThemePicker.tsx     # Sélecteur des 4 ambiances
  RulesModal.tsx      # Règles condensées en 1 minute
  Icon.tsx            # Wrapper Google Material Symbols Outlined
lib/
  gameEngine.ts       # Moteur déterministe pur (PRNG, cascades, règles)
  levels.ts           # 5 niveaux du Mode Histoire
  themes.ts           # 4 thèmes visuels et 3 difficultés
  firebase.ts         # Initialisation Firebase SDK v10+ modulaire
  realtime.ts         # Sync Firebase onValue + fallback local/mock
types/
  game.ts             # Contrats TypeScript
public/
  manifest.json       # Manifeste PWA complet
  sw.js               # Service worker
  icons/              # Icônes PNG 192px, 512px et maskable
database.rules.json   # Règles de sécurité Firebase Realtime Database
```
