import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { get, onDisconnect, onValue, ref, remove, set, update } from 'firebase/database';
import { getFirebaseAuth, getRealtimeDb, isFirebaseConfigured } from '@/lib/firebase';
import {
  FriendRequest,
  GameMode,
  RoomInvite,
  ThemeId,
  UserProfile,
} from '@/types/game';

const LOCAL_STORY_PROGRESS_KEY = 'pulsegrid_local_story_progress';

export interface SocialSnapshot {
  profile: UserProfile | null;
  friends: UserProfile[];
  incomingRequests: FriendRequest[];
  invites: RoomInvite[];
}

function generateFriendCode(uid: string): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let hash = 2166136261;
  for (let i = 0; i < uid.length; i++) {
    hash ^= uid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let code = 'PG';
  let val = hash >>> 0;
  for (let i = 0; i < 4; i++) {
    code += alphabet[val % alphabet.length];
    val = Math.floor(val / alphabet.length) + (i + 7) * 31;
  }
  return code;
}

export function getLocalStoryProgress(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_STORY_PROGRESS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export function saveLocalStoryProgress(level: number): number[] {
  const current = new Set(getLocalStoryProgress());
  current.add(level);
  const next = Array.from(current).sort((a, b) => a - b);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCAL_STORY_PROGRESS_KEY, JSON.stringify(next));
  }
  return next;
}

export async function signInWithGoogle(): Promise<User | null> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase n’est pas configuré sur cet environnement.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await signInWithPopup(auth, provider);
    return cred.user;
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
      await signInWithRedirect(auth, provider);
      return null;
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error(
        'Domaine non autorisé dans Firebase Auth. Ajoutez votre URL Vercel dans Firebase Console → Authentication → Paramètres → Domaines autorisés.'
      );
    }
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Activez le fournisseur Google dans Firebase Console → Authentication → Sign-in method.'
      );
    }
    throw err;
  }
}

export async function signOutUser(uid?: string): Promise<void> {
  const db = getRealtimeDb();
  if (db && uid) {
    await update(ref(db, `users/${uid}`), {
      online: false,
      lastSeen: Date.now(),
    }).catch(() => {});
  }
  const auth = getFirebaseAuth();
  if (auth) {
    await signOut(auth);
  }
}

export function subscribeAuthUser(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function ensureUserProfile(user: User): Promise<UserProfile | null> {
  const db = getRealtimeDb();
  if (!db) return null;

  const userRef = ref(db, `users/${user.uid}`);
  const snap = await get(userRef);
  const localStory = getLocalStoryProgress();

  if (snap.exists()) {
    const existing = snap.val() as Partial<UserProfile>;
    const friendCode = existing.friendCode || generateFriendCode(user.uid);
    const mergedStory = Array.from(
      new Set([...(existing.storyCompletedLevels ?? []), ...localStory])
    ).sort((a, b) => a - b);

    const updated: UserProfile = {
      uid: user.uid,
      displayName: existing.displayName || user.displayName || 'Joueur',
      photoURL: user.photoURL ?? existing.photoURL ?? null,
      friendCode,
      gamesPlayed: existing.gamesPlayed ?? 0,
      wins: existing.wins ?? 0,
      storyCompletedLevels: mergedStory,
      online: true,
      lastSeen: Date.now(),
    };

    await update(userRef, updated);
    await set(ref(db, `friendCodes/${friendCode}`), user.uid);
    onDisconnect(userRef).update({ online: false, lastSeen: Date.now() }).catch(() => {});
    return updated;
  }

  const friendCode = generateFriendCode(user.uid);
  const created: UserProfile = {
    uid: user.uid,
    displayName: (user.displayName || 'Joueur').slice(0, 18),
    photoURL: user.photoURL ?? null,
    friendCode,
    gamesPlayed: 0,
    wins: 0,
    storyCompletedLevels: localStory,
    online: true,
    lastSeen: Date.now(),
  };

  await set(userRef, created);
  await set(ref(db, `friendCodes/${friendCode}`), user.uid);
  onDisconnect(userRef).update({ online: false, lastSeen: Date.now() }).catch(() => {});
  return created;
}

export function subscribeSocialState(
  uid: string,
  onUpdate: (snapshot: SocialSnapshot) => void
): () => void {
  const db = getRealtimeDb();
  if (!db || !isFirebaseConfigured()) {
    onUpdate({ profile: null, friends: [], incomingRequests: [], invites: [] });
    return () => {};
  }

  let profile: UserProfile | null = null;
  let friendUids: string[] = [];
  let friends: UserProfile[] = [];
  let incomingRequests: FriendRequest[] = [];
  let invites: RoomInvite[] = [];

  const emit = () => {
    onUpdate({ profile, friends, incomingRequests, invites });
  };

  const fetchFriendProfiles = async (uids: string[]) => {
    const loaded: UserProfile[] = [];
    for (const fUid of uids) {
      const snap = await get(ref(db, `users/${fUid}`));
      if (snap.exists()) {
        const val = snap.val() as Partial<UserProfile>;
        loaded.push({
          uid: fUid,
          displayName: val.displayName || 'Ami',
          photoURL: val.photoURL ?? null,
          friendCode: val.friendCode || '',
          gamesPlayed: val.gamesPlayed ?? 0,
          wins: val.wins ?? 0,
          storyCompletedLevels: Array.isArray(val.storyCompletedLevels)
            ? val.storyCompletedLevels
            : [],
          online: Boolean(val.online),
          lastSeen: val.lastSeen ?? 0,
        });
      }
    }
    friends = loaded.sort((a, b) => Number(b.online) - Number(a.online));
    emit();
  };

  const unsubProfile = onValue(ref(db, `users/${uid}`), (snap) => {
    if (!snap.exists()) {
      profile = null;
      emit();
      return;
    }
    const raw = snap.val() as Partial<UserProfile> & { friends?: Record<string, boolean> };
    profile = {
      uid,
      displayName: raw.displayName || 'Joueur',
      photoURL: raw.photoURL ?? null,
      friendCode: raw.friendCode || generateFriendCode(uid),
      gamesPlayed: raw.gamesPlayed ?? 0,
      wins: raw.wins ?? 0,
      storyCompletedLevels: Array.isArray(raw.storyCompletedLevels)
        ? raw.storyCompletedLevels
        : [],
      online: Boolean(raw.online),
      lastSeen: raw.lastSeen ?? Date.now(),
    };
    const nextFriendUids = raw.friends ? Object.keys(raw.friends).filter((k) => raw.friends?.[k]) : [];
    const changed = nextFriendUids.join(',') !== friendUids.join(',');
    friendUids = nextFriendUids;
    if (changed || friends.length !== friendUids.length) {
      void fetchFriendProfiles(friendUids);
    } else {
      emit();
    }
  });

  const unsubRequests = onValue(ref(db, `friendRequests/${uid}`), (snap) => {
    if (!snap.exists()) {
      incomingRequests = [];
      emit();
      return;
    }
    const val = snap.val() as Record<string, FriendRequest>;
    incomingRequests = Object.values(val).sort((a, b) => b.createdAt - a.createdAt);
    emit();
  });

  const unsubInvites = onValue(ref(db, `invites/${uid}`), (snap) => {
    if (!snap.exists()) {
      invites = [];
      emit();
      return;
    }
    const val = snap.val() as Record<string, RoomInvite>;
    const cutoff = Date.now() - 30 * 60 * 1000; // Last 30 minutes
    invites = Object.values(val)
      .filter((inv) => inv.createdAt >= cutoff)
      .sort((a, b) => b.createdAt - a.createdAt);
    emit();
  });

  return () => {
    unsubProfile();
    unsubRequests();
    unsubInvites();
  };
}

export async function sendFriendRequestByCode(
  sender: UserProfile,
  rawCode: string
): Promise<void> {
  const db = getRealtimeDb();
  if (!db) throw new Error('Firebase requis pour ajouter des amis.');

  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 4) {
    throw new Error('Entrez un Code Ami valide (ex. PG4K9A).');
  }
  if (code === sender.friendCode) {
    throw new Error('Vous ne pouvez pas vous ajouter vous-même.');
  }

  const codeSnap = await get(ref(db, `friendCodes/${code}`));
  if (!codeSnap.exists()) {
    throw new Error(`Aucun joueur trouvé avec le code "${code}".`);
  }

  const targetUid = codeSnap.val() as string;
  const alreadyFriendSnap = await get(ref(db, `users/${sender.uid}/friends/${targetUid}`));
  if (alreadyFriendSnap.exists() && alreadyFriendSnap.val() === true) {
    throw new Error('Ce joueur fait déjà partie de vos amis.');
  }

  const request: FriendRequest = {
    fromUid: sender.uid,
    fromName: sender.displayName,
    fromPhoto: sender.photoURL,
    fromFriendCode: sender.friendCode,
    createdAt: Date.now(),
  };

  await set(ref(db, `friendRequests/${targetUid}/${sender.uid}`), request);
}

export async function acceptFriendRequest(
  currentUid: string,
  request: FriendRequest
): Promise<void> {
  const db = getRealtimeDb();
  if (!db) return;
  await set(ref(db, `users/${currentUid}/friends/${request.fromUid}`), true);
  await set(ref(db, `users/${request.fromUid}/friends/${currentUid}`), true);
  await remove(ref(db, `friendRequests/${currentUid}/${request.fromUid}`));
}

export async function declineFriendRequest(
  currentUid: string,
  fromUid: string
): Promise<void> {
  const db = getRealtimeDb();
  if (!db) return;
  await remove(ref(db, `friendRequests/${currentUid}/${fromUid}`));
}

export async function removeFriend(currentUid: string, friendUid: string): Promise<void> {
  const db = getRealtimeDb();
  if (!db) return;
  await remove(ref(db, `users/${currentUid}/friends/${friendUid}`));
  await remove(ref(db, `users/${friendUid}/friends/${currentUid}`));
}

export async function sendRoomInvite(
  sender: UserProfile,
  toUid: string,
  roomCode: string,
  theme: ThemeId,
  mode: GameMode
): Promise<void> {
  const db = getRealtimeDb();
  if (!db) throw new Error('Firebase requis pour inviter des amis.');
  const id = `${roomCode}_${sender.uid}`;
  const invite: RoomInvite = {
    id,
    roomCode,
    fromUid: sender.uid,
    fromName: sender.displayName,
    theme,
    mode,
    createdAt: Date.now(),
  };
  await set(ref(db, `invites/${toUid}/${id}`), invite);
}

export async function dismissRoomInvite(uid: string, inviteId: string): Promise<void> {
  const db = getRealtimeDb();
  if (!db) return;
  await remove(ref(db, `invites/${uid}/${inviteId}`));
}

export async function recordGameOutcome(
  uid: string | null,
  won: boolean,
  mode: GameMode,
  storyLevel: number
): Promise<void> {
  if (won && mode === 'story') {
    saveLocalStoryProgress(storyLevel);
  }
  const db = getRealtimeDb();
  if (!db || !uid) return;

  const userRef = ref(db, `users/${uid}`);
  const snap = await get(userRef);
  if (!snap.exists()) return;
  const current = snap.val() as Partial<UserProfile>;
  const completed = new Set(current.storyCompletedLevels ?? []);
  if (won && mode === 'story') {
    completed.add(storyLevel);
  }
  await update(userRef, {
    gamesPlayed: (current.gamesPlayed ?? 0) + 1,
    wins: (current.wins ?? 0) + (won ? 1 : 0),
    storyCompletedLevels: Array.from(completed).sort((a, b) => a - b),
    lastSeen: Date.now(),
  });
}
