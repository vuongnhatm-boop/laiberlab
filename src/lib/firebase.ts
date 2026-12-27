import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  setDoc,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';
import type { ExamAttempt, RegistrationRecord, StudentProfile } from '../types';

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

export async function handleGoogleRedirectResult(): Promise<User | null> {
  if (!auth) return null;
  try {
    const res = await getRedirectResult(auth);
    return res?.user ?? null;
  } catch (err) {
    throw err;
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  if (!auth) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export function formatAuthError(err: unknown, lang: 'vi' | 'en'): string {
  const code = (err as { code?: string })?.code ?? '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  if (code === 'auth/unauthorized-domain') {
    return lang === 'vi'
      ? `Domain "${host}" chưa được cấp phép trong Firebase Auth (${code}). Hãy mở đúng https://laiberlab.vercel.app hoặc thêm "${host}" vào Authorized domains.`
      : `Domain "${host}" is not authorized in Firebase Auth (${code}). Open https://laiberlab.vercel.app or add "${host}" to Authorized domains.`;
  }
  if (code === 'auth/popup-closed-by-user') {
    return lang === 'vi'
      ? 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.'
      : 'Google sign-in popup was closed before completing.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return lang === 'vi'
      ? 'Đang mở cửa sổ đăng nhập khác, vui lòng thử lại 1 lần.'
      : 'Another sign-in popup is already open. Please try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return lang === 'vi'
      ? `Provider Google đang tắt trên Firebase (${code}).`
      : `Google provider is disabled in Firebase (${code}).`;
  }
  if (code === 'auth/network-request-failed') {
    return lang === 'vi'
      ? `Lỗi kết nối mạng hoặc trình chặn quảng cáo chặn Firebase Auth (${code}).`
      : `Network error or ad-blocker blocked Firebase Auth (${code}).`;
  }
  const msg = err instanceof Error ? err.message : String(err);
  return lang === 'vi'
    ? `Không thể đăng nhập Google [${code || 'unknown'}]: ${msg}`
    : `Google Sign-In failed [${code || 'unknown'}]: ${msg}`;
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

const REGISTRATIONS_COL = 'laiberlab_registrations';
const ATTEMPTS_COL = 'laiberlab_attempts';
const PROFILES_COL = 'laiberlab_profiles';

export async function fetchStudentProfileCloud(uid: string): Promise<StudentProfile | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, PROFILES_COL, uid));
  if (!snap.exists()) return null;
  return snap.data() as StudentProfile;
}

export async function saveStudentProfileCloud(profile: StudentProfile): Promise<void> {
  if (!db) return;
  await setDoc(doc(db, PROFILES_COL, profile.uid), cleanUndefined(profile));
}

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
