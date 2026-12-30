import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  getRedirectResult,
  indexedDBLocalPersistence,
  initializeAuth,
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
  getDoc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  updateDoc,
  where,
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
  // Persist login across browser restarts via IndexedDB + localStorage (no race condition)
  auth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
    popupRedirectResolver: browserPopupRedirectResolver,
  });
  db = getFirestore(app);
}

const googleProvider = new GoogleAuthProvider();

export const ADMIN_EMAILS = String(
  import.meta.env.VITE_ADMIN_EMAILS ?? 'vuongnhatm@gmail.com'
)
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export function isAdminUser(user: User | null): boolean {
  if (!user?.email || user.emailVerified !== true) return false;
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
  // MUST call signInWithPopup synchronously inside the click handler —
  // any `await` before it loses browser user-gesture activation and causes auth/popup-blocked.
  // Persistence is already configured synchronously via initializeAuth().
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export function formatAuthError(err: unknown, lang: 'vi' | 'en'): string {
  const code = (err as { code?: string })?.code ?? '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  if (code === 'auth/unauthorized-domain') {
    return lang === 'vi'
      ? `Domain "${host}" chưa được cấp phép (${code}). Hãy mở đúng https://laiberlab.vercel.app!`
      : `Domain "${host}" is not authorized (${code}). Open https://laiberlab.vercel.app!`;
  }
  if (code === 'auth/popup-blocked') {
    return lang === 'vi'
      ? `Trình duyệt đang chặn popup Google (${code}). Hãy bấm biểu tượng chặn popup trên thanh địa chỉ → Cho phép popup cho ${host} rồi bấm đăng nhập lại!`
      : `Popup blocked (${code}). Allow popups for ${host} in your address bar and click Sign in again!`;
  }
  if (code === 'auth/popup-closed-by-user') {
    return lang === 'vi'
      ? `Cửa sổ Google bị đóng trước khi xác nhận xong (${code}). Hãy thử lại và chờ cửa sổ tự đóng (nếu đang mở bằng Zalo/Messenger, hãy mở bằng Chrome hoặc Safari).`
      : `Google popup closed before completing (${code}). Wait for it to close automatically, or open in Chrome/Safari.`;
  }
  if (code === 'auth/cancelled-popup-request') {
    return lang === 'vi'
      ? 'Đang mở sẵn một cửa sổ đăng nhập khác, vui lòng đóng nó rồi bấm lại.'
      : 'Another sign-in popup is already open. Close it and retry.';
  }
  if (code === 'auth/operation-not-allowed') {
    return lang === 'vi'
      ? `Provider Google đang tắt trên Firebase (${code}).`
      : `Google provider is disabled in Firebase (${code}).`;
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return lang === 'vi'
      ? `Trình duyệt trong app này không hỗ trợ đăng nhập Google (${code}). Hãy mở link bằng Chrome hoặc Safari!`
      : `This in-app browser does not support Google Sign-In (${code}). Open in Chrome or Safari!`;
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

export async function updateStudentLastLoginCloud(uid: string): Promise<void> {
  if (!db) return;
  await updateDoc(doc(db, PROFILES_COL, uid), {
    lastLoginAt: new Date().toISOString(),
  });
}

export async function fetchAllProfilesCloud(): Promise<StudentProfile[]> {
  if (!db) return [];
  const snap = await getDocs(collection(db, PROFILES_COL));
  return snap.docs
    .map((d) => d.data() as StudentProfile)
    .sort((a, b) => (b.lastLoginAt || b.updatedAt || '').localeCompare(a.lastLoginAt || a.updatedAt || ''));
}

export function formatFirestoreErrorCode(err: unknown): string {
  const code = (err as { code?: string })?.code;
  if (code) return code;
  return err instanceof Error ? err.message : String(err);
}

export async function fetchRegistrationsCloud(user: User | null): Promise<RegistrationRecord[]> {
  if (!db || !user) return [];
  const q = isAdminUser(user)
    ? collection(db, REGISTRATIONS_COL)
    : query(collection(db, REGISTRATIONS_COL), where('ownerUid', '==', user.uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ ...(d.data() as RegistrationRecord), id: d.id }))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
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

export async function fetchAttemptsCloud(user: User | null): Promise<ExamAttempt[]> {
  if (!db || !user) return [];
  const q = isAdminUser(user)
    ? collection(db, ATTEMPTS_COL)
    : query(collection(db, ATTEMPTS_COL), where('ownerUid', '==', user.uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ ...(d.data() as ExamAttempt), id: d.id }))
    .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));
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
