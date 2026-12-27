import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  setDoc,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';
import type { ExamAttempt, RegistrationRecord } from '../types';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp({
    apiKey: firebaseConfig.apiKey!,
    authDomain: firebaseConfig.authDomain!,
    projectId: firebaseConfig.projectId!,
    storageBucket: firebaseConfig.storageBucket,
    messagingSenderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId!,
  });
  auth = getAuth(app);
  db = getFirestore(app);
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const ADMIN_EMAILS = String(
  import.meta.env.VITE_ADMIN_EMAILS ?? 'vuongnhatm@gmail.com'
)
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export function isAdminUser(user: User | null): boolean {
  if (!user?.email) return false;
  return ADMIN_EMAILS.includes(user.email.toLowerCase());
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  if (!auth) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

const REGISTRATIONS_COL = 'laiberlab_registrations';
const ATTEMPTS_COL = 'laiberlab_attempts';

export async function fetchRegistrationsCloud(): Promise<RegistrationRecord[]> {
  if (!db) return [];
  const q = query(collection(db, REGISTRATIONS_COL), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as RegistrationRecord), id: d.id }));
}

export async function saveRegistrationCloud(
  record: RegistrationRecord,
  user: User | null
): Promise<void> {
  if (!db) return;
  const payload: RegistrationRecord = {
    ...record,
    ownerUid: user?.uid ?? record.ownerUid,
    ownerEmail: user?.email ?? record.ownerEmail,
  };
  await setDoc(doc(db, REGISTRATIONS_COL, record.id), cleanUndefined(payload));
}

export async function updateRegistrationStatusCloud(
  id: string,
  status: RegistrationRecord['status']
): Promise<void> {
  if (!db) return;
  await updateDoc(doc(db, REGISTRATIONS_COL, id), { status });
}

export async function deleteRegistrationCloud(id: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, REGISTRATIONS_COL, id));
}

export async function fetchAttemptsCloud(): Promise<ExamAttempt[]> {
  if (!db) return [];
  const q = query(collection(db, ATTEMPTS_COL), orderBy('completedAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as ExamAttempt), id: d.id }));
}

export async function saveAttemptCloud(
  attempt: ExamAttempt,
  user: User | null
): Promise<void> {
  if (!db) return;
  const payload: ExamAttempt = {
    ...attempt,
    ownerUid: user?.uid ?? attempt.ownerUid,
    ownerEmail: user?.email ?? attempt.ownerEmail,
  };
  await setDoc(doc(db, ATTEMPTS_COL, attempt.id), cleanUndefined(payload));
}

function cleanUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export type { User as FirebaseUser };
