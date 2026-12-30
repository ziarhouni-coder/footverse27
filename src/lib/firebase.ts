import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  limit,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  CareerSave,
  LifetimeProfile,
  PlayerCareerSave,
  PublicUserTags,
  TournamentSave,
  UserSettings,
} from '../shared/types';
import type { ControlBindings } from '../game/controls';
import { DEFAULT_PROFILE, DEFAULT_USER_SETTINGS } from '../game/storage';
import { DEFAULT_CONTROLS } from '../game/controls';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{ providerId?: string | null; email?: string | null }>;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
  signOut,
};

export type CloudSaveSlot = 'career' | 'player_career' | 'tournament';

export interface CloudAccountBundle {
  profile: LifetimeProfile;
  settings: UserSettings;
  controls: ControlBindings;
  tutorialSeen: boolean;
  isNewAccount: boolean;
  career: CareerSave | null;
  playerCareer: PlayerCareerSave | null;
  tournament: TournamentSave | null;
}

function sanitizeDisplayName(name: string | null | undefined): string {
  const cleaned = (name ?? 'Player').trim().slice(0, 30);
  return cleaned.length > 0 ? cleaned : 'Player';
}

function sanitizeObjectForFirestore<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export async function ensureAndLoadUserAccount(
  uid: string,
  fallbackDisplayName?: string | null,
  emailVerified = true
): Promise<CloudAccountBundle> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  let isNewAccount = false;
  let profile: LifetimeProfile = {
    ...DEFAULT_PROFILE,
    displayName: sanitizeDisplayName(fallbackDisplayName),
  };
  let settings: UserSettings = { ...DEFAULT_USER_SETTINGS };
  let controls: ControlBindings = structuredClone(DEFAULT_CONTROLS);
  let tutorialSeen = false;

  if (!snap.exists()) {
    isNewAccount = true;
    if (emailVerified) {
      const payload = {
        ownerId: uid,
        displayName: profile.displayName,
        avatarColor: profile.avatarColor,
        avatarEmoji: profile.avatarEmoji,
        preferredTeamId: profile.preferredTeamId,
        badge: profile.badge,
        tutorialSeen: false,
        matchesPlayed: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goals: 0,
        assists: 0,
        penaltiesWon: 0,
        trophies: [] as string[],
        settings: sanitizeObjectForFirestore(settings),
        controls: sanitizeObjectForFirestore(controls),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(userRef, payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, userPath);
      }
    }
  } else {
    const data = snap.data();
    profile = {
      displayName: sanitizeDisplayName(String(data.displayName ?? profile.displayName)),
      avatarColor: String(data.avatarColor ?? DEFAULT_PROFILE.avatarColor),
      avatarEmoji: String(data.avatarEmoji ?? DEFAULT_PROFILE.avatarEmoji),
      preferredTeamId: String(data.preferredTeamId ?? DEFAULT_PROFILE.preferredTeamId),
      badge: (data.badge as LifetimeProfile['badge']) ?? DEFAULT_PROFILE.badge,
      matchesPlayed: Number(data.matchesPlayed ?? 0),
      wins: Number(data.wins ?? 0),
      draws: Number(data.draws ?? 0),
      losses: Number(data.losses ?? 0),
      goals: Number(data.goals ?? 0),
      assists: Number(data.assists ?? 0),
      penaltiesWon: Number(data.penaltiesWon ?? 0),
      trophies: Array.isArray(data.trophies) ? (data.trophies as string[]).slice(0, 50) : [],
    };
    settings = { ...DEFAULT_USER_SETTINGS, ...(data.settings as Partial<UserSettings> | undefined) };
    const cloudCtrl = data.controls as Partial<ControlBindings> | undefined;
    controls = {
      p1: { ...DEFAULT_CONTROLS.p1, ...(cloudCtrl?.p1 ?? {}) },
      p2: { ...DEFAULT_CONTROLS.p2, ...(cloudCtrl?.p2 ?? {}) },
      allowArrowsForP1: typeof cloudCtrl?.allowArrowsForP1 === 'boolean' ? cloudCtrl.allowArrowsForP1 : true,
    };
    tutorialSeen = Boolean(data.tutorialSeen);
  }

  const loadSlot = async <T>(slot: CloudSaveSlot): Promise<T | null> => {
    const slotPath = `users/${uid}/saves/${slot}`;
    try {
      const s = await getDoc(doc(db, 'users', uid, 'saves', slot));
      return s.exists() ? (s.data().payload as T) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, slotPath);
    }
  };

  const [career, playerCareer, tournament] = await Promise.all([
    isNewAccount ? Promise.resolve(null) : loadSlot<CareerSave>('career'),
    isNewAccount ? Promise.resolve(null) : loadSlot<PlayerCareerSave>('player_career'),
    isNewAccount ? Promise.resolve(null) : loadSlot<TournamentSave>('tournament'),
  ]);

  return { profile, settings, controls, tutorialSeen, isNewAccount, career, playerCareer, tournament };
}

export async function syncUserAccountFields(
  uid: string,
  fields: Partial<{
    displayName: string;
    avatarColor: string;
    avatarEmoji: string;
    preferredTeamId: string;
    badge: LifetimeProfile['badge'];
    tutorialSeen: boolean;
    matchesPlayed: number;
    wins: number;
    draws: number;
    losses: number;
    goals: number;
    assists: number;
    penaltiesWon: number;
    trophies: string[];
    settings: UserSettings;
    controls: ControlBindings;
  }>
): Promise<void> {
  if (!auth.currentUser?.emailVerified) return;
  const userPath = `users/${uid}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  for (const [k, v] of Object.entries(fields)) {
    if (v === undefined) continue;
    if (k === 'displayName') clean[k] = sanitizeDisplayName(String(v));
    else if (k === 'trophies' && Array.isArray(v)) clean[k] = v.slice(0, 50);
    else clean[k] = typeof v === 'object' && v !== null ? sanitizeObjectForFirestore(v) : v;
  }
  try {
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function syncGameSaveSlot(
  uid: string,
  slot: CloudSaveSlot,
  payload: CareerSave | PlayerCareerSave | TournamentSave | null
): Promise<void> {
  if (!auth.currentUser?.emailVerified) return;
  const slotPath = `users/${uid}/saves/${slot}`;
  const ref = doc(db, 'users', uid, 'saves', slot);
  if (!payload) {
    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, slotPath);
    }
    return;
  }
  try {
    await setDoc(ref, {
      ownerId: uid,
      saveType: slot,
      payload: sanitizeObjectForFirestore(payload),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, slotPath);
  }
}

export const APP_OWNER_EMAIL = 'zi.arhouni@gmail.com';

export function isAppOwnerUser(
  user: { email?: string | null; emailVerified?: boolean } | null | undefined
): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.trim().toLowerCase() === APP_OWNER_EMAIL;
}

function parsePublicTags(data: Record<string, unknown>, fallbackUid: string): PublicUserTags {
  return {
    ownerId: String(data.ownerId ?? fallbackUid),
    displayName: sanitizeDisplayName(String(data.displayName ?? 'Player')),
    isOwner: Boolean(data.isOwner),
    isVip: Boolean(data.isVip),
    isTester: Boolean(data.isTester),
  };
}

export async function ensureAndSyncPublicTags(
  uid: string,
  displayName: string,
  emailVerified: boolean,
  isOwnerEmail: boolean
): Promise<PublicUserTags> {
  const path = `public_tags/${uid}`;
  const ref = doc(db, 'public_tags', uid);
  const safeName = sanitizeDisplayName(displayName);
  const shouldBeOwner = Boolean(isOwnerEmail && emailVerified);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    const fresh: PublicUserTags = {
      ownerId: uid,
      displayName: safeName,
      isOwner: shouldBeOwner,
      isVip: false,
      isTester: false,
    };
    if (emailVerified) {
      try {
        await setDoc(ref, { ...fresh, updatedAt: serverTimestamp() });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
    return fresh;
  }

  const current = parsePublicTags(snap.data(), uid);
  if (!emailVerified) return current;

  if (shouldBeOwner && current.isOwner !== true) {
    try {
      await updateDoc(ref, {
        displayName: safeName,
        isOwner: true,
        isVip: current.isVip,
        isTester: current.isTester,
        updatedAt: serverTimestamp(),
      });
      return { ...current, displayName: safeName, isOwner: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  if (current.displayName !== safeName) {
    try {
      await updateDoc(ref, {
        displayName: safeName,
        updatedAt: serverTimestamp(),
      });
      return { ...current, displayName: safeName };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return current;
}

export async function syncPublicTagDisplayName(uid: string, displayName: string): Promise<void> {
  if (!auth.currentUser?.emailVerified || auth.currentUser.uid !== uid) return;
  const path = `public_tags/${uid}`;
  const safeName = sanitizeDisplayName(displayName);
  try {
    await updateDoc(doc(db, 'public_tags', uid), {
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getPublicTagsForUid(uid: string): Promise<PublicUserTags | null> {
  if (!auth.currentUser || !uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) return null;
  const path = `public_tags/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'public_tags', uid));
    if (!snap.exists()) return null;
    return parsePublicTags(snap.data(), uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listAllPublicTags(): Promise<PublicUserTags[]> {
  if (!isAppOwnerUser(auth.currentUser)) {
    return [];
  }
  const colPath = 'public_tags';
  try {
    const q = query(collection(db, 'public_tags'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => parsePublicTags(d.data(), d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function setUserTagsByOwner(
  targetUid: string,
  displayName: string,
  flags: { isVip: boolean; isTester: boolean }
): Promise<PublicUserTags> {
  if (!isAppOwnerUser(auth.currentUser)) {
    throw new Error('Only the game owner can update player tags.');
  }
  const path = `public_tags/${targetUid}`;
  const ref = doc(db, 'public_tags', targetUid);
  const isTargetOwner = targetUid === auth.currentUser?.uid;
  const safeName = sanitizeDisplayName(displayName);

  let exists = false;
  try {
    const snap = await getDoc(ref);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const next: PublicUserTags = {
    ownerId: targetUid,
    displayName: safeName,
    isOwner: isTargetOwner,
    isVip: Boolean(flags.isVip),
    isTester: Boolean(flags.isTester),
  };

  if (!exists) {
    try {
      await setDoc(ref, { ...next, updatedAt: serverTimestamp() });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(ref, {
        displayName: safeName,
        isOwner: isTargetOwner,
        isVip: next.isVip,
        isTester: next.isTester,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return next;
}

const MAX_CLOUD_DATAPACK_CHARS = 880_000;

export async function loadCloudDataPacks(uid: string): Promise<import('../shared/types').DataPackRecord[]> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return [];
  const colPath = `users/${uid}/datapacks`;
  try {
    const q = query(collection(db, 'users', uid, 'datapacks'), limit(50));
    const snap = await getDocs(q);
    const out: import('../shared/types').DataPackRecord[] = [];
    for (const d of snap.docs) {
      const raw = d.data().payload;
      if (typeof raw === 'string') {
        try {
          const parsed = JSON.parse(raw) as import('../shared/types').DataPackRecord;
          if (parsed && typeof parsed.id === 'string') out.push(parsed);
        } catch {
          // ignore corrupted record
        }
      }
    }
    return out;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function syncCloudDataPack(
  uid: string,
  pack: import('../shared/types').DataPackRecord
): Promise<{ synced: boolean; reason?: string }> {
  if (!auth.currentUser?.emailVerified || auth.currentUser.uid !== uid) {
    return { synced: false, reason: 'not_verified' };
  }
  const serialized = JSON.stringify(pack);
  if (serialized.length > MAX_CLOUD_DATAPACK_CHARS) {
    return { synced: false, reason: 'too_large' };
  }
  const docPath = `users/${uid}/datapacks/${pack.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'datapacks', pack.id), {
      ownerId: uid,
      packId: pack.id,
      payload: serialized,
      updatedAt: serverTimestamp(),
    });
    return { synced: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteCloudDataPack(uid: string, packId: string): Promise<void> {
  if (!auth.currentUser?.emailVerified || auth.currentUser.uid !== uid) return;
  const docPath = `users/${uid}/datapacks/${packId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'datapacks', packId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}


