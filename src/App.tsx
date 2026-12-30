import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { ProfileSetupModal } from './components/ProfileSetupModal';

const ExamView = lazy(() => import('./components/ExamView').then((m) => ({ default: m.ExamView })));
const RegisterView = lazy(() =>
  import('./components/RegisterView').then((m) => ({ default: m.RegisterView }))
);
const AdminView = lazy(() => import('./components/AdminView').then((m) => ({ default: m.AdminView })));
import {
  fetchAllProfilesCloud,
  fetchAttemptsCloud,
  fetchRegistrationsCloud,
  fetchStudentProfileCloud,
  formatAuthError,
  formatFirestoreErrorCode,
  handleGoogleRedirectResult,
  isAdminUser,
  isFirebaseConfigured,
  saveAttemptCloud,
  saveStudentProfileCloud,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  updateStudentLastLoginCloud,
  type FirebaseUser,
} from './lib/firebase';
import {
  clearSessionCookie,
  loadProfileBackupLocal,
  loadSessionCookie,
  saveSessionCookie,
} from './lib/storage';
import type {
  ActiveTab,
  Cohort,
  ExamAttempt,
  Lang,
  RegistrationRecord,
  StudentProfile,
  TrackId,
} from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [lang, setLang] = useState<Lang>('vi');
  const [examTrack, setExamTrack] = useState<TrackId>('genai');
  // Data is managed & synced on Cloud Firestore; cookie caches only the active student profile for fast reload
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [allProfiles, setAllProfiles] = useState<StudentProfile[]>([]);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(() => loadSessionCookie());
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authHydrating, setAuthHydrating] = useState(true);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const langRef = useRef<Lang>(lang);
  langRef.current = lang;
  const isAdmin = isAdminUser(user);

  useEffect(() => {
    if (!authHydrating && !isAdmin && activeTab === 'admin') {
      setActiveTab('home');
    }
  }, [authHydrating, isAdmin, activeTab]);

  useEffect(() => {
    let cancelled = false;
    let activeUid: string | null = null;
    let authRequestId = 0;

    handleGoogleRedirectResult()
      .then((redirectUser) => {
        if (cancelled) return;
        if (redirectUser) {
          setNotice(
            langRef.current === 'vi'
              ? `Đã đăng nhập Google: ${redirectUser.displayName || redirectUser.email}`
              : `Signed in as ${redirectUser.displayName || redirectUser.email}`
          );
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setNotice(formatAuthError(err, langRef.current));
      });

    const unsub = subscribeAuth(async (nextUser) => {
      const reqId = ++authRequestId;
      activeUid = nextUser?.uid ?? null;
      const isStale = () => cancelled || reqId !== authRequestId || activeUid !== (nextUser?.uid ?? null);

      setUser(nextUser);
      setAuthHydrating(false);
      if (!nextUser) {
        setProfile(null);
        setRegistrations([]);
        setAttempts([]);
        setAllProfiles([]);
        setCloudLoading(false);
        setProfileModalOpen(false);
        return;
      }

      if (!isFirebaseConfigured) {
        setNotice(
          langRef.current === 'vi'
            ? 'Chưa cấu hình máy chủ Firebase.'
            : 'Firebase server is not configured.'
        );
        return;
      }

      setCloudLoading(true);
      const cachedCookie = loadSessionCookie();
      const cachedLocal = loadProfileBackupLocal(nextUser.uid);
      let resolved: StudentProfile | null =
        (cachedCookie && cachedCookie.uid === nextUser.uid ? cachedCookie : null) ??
        cachedLocal;

      setProfile(resolved);

      if (isFirebaseConfigured) {
        try {
          const cloudProfile = await fetchStudentProfileCloud(nextUser.uid);
          if (isStale()) return;
          if (cloudProfile) {
            const refreshed: StudentProfile = {
              ...cloudProfile,
              lastLoginAt: new Date().toISOString(),
            };
            resolved = refreshed;
            saveSessionCookie(refreshed);
            updateStudentLastLoginCloud(nextUser.uid).catch(() => {});
          } else if (resolved?.locked) {
            saveStudentProfileCloud(resolved).catch(() => {});
          }
        } catch (err) {
          if (isStale()) return;
          console.warn('Firestore profile fetch error (keeping cached cookie profile):', err);
          if (!resolved) {
            setNotice(
              langRef.current === 'vi'
                ? 'Lỗi quyền Firestore (laiberlab_profiles) — kiểm tra Rules trên ielts-e38b4!'
                : 'Firestore read denied — check laiberlab_profiles rules on ielts-e38b4!'
            );
          }
        }

        const failedCols: string[] = [];
        let lastCode = '';
        const [regsRes, attsRes] = await Promise.allSettled([
          fetchRegistrationsCloud(nextUser),
          fetchAttemptsCloud(nextUser),
        ]);
        if (isStale()) return;
        if (regsRes.status === 'fulfilled') {
          setRegistrations(regsRes.value);
        } else {
          failedCols.push('laiberlab_registrations');
          lastCode = formatFirestoreErrorCode(regsRes.reason);
          console.warn('Firestore registrations fetch error:', regsRes.reason);
        }
        if (attsRes.status === 'fulfilled') {
          setAttempts(attsRes.value);
        } else {
          failedCols.push('laiberlab_attempts');
          lastCode = formatFirestoreErrorCode(attsRes.reason);
          console.warn('Firestore attempts fetch error:', attsRes.reason);
        }
        if (isAdminUser(nextUser)) {
          try {
            const profiles = await fetchAllProfilesCloud();
            if (isStale()) return;
            setAllProfiles(profiles);
          } catch (err) {
            if (isStale()) return;
            failedCols.push('laiberlab_profiles');
            lastCode = formatFirestoreErrorCode(err);
            console.warn('Firestore all-profiles fetch error:', err);
          }
        }
        if (failedCols.length > 0) {
          setNotice(
            langRef.current === 'vi'
              ? `Lỗi Firestore [${lastCode}] trên ${failedCols.join(', ')} — kiểm tra & Publish Rules trong Firebase Console (ielts-e38b4).`
              : `Firestore error [${lastCode}] on ${failedCols.join(', ')} — check & publish Rules in Firebase Console (ielts-e38b4).`
          );
        }
      }

      if (isStale()) return;
      setCloudLoading(false);
      setProfile(resolved);
      // Only prompt setup if NO locked profile exists in Firestore, cookie, OR localStorage!
      if (!resolved || !resolved.cohort || !resolved.className || !resolved.locked) {
        setProfileModalOpen(true);
      } else {
        setProfileModalOpen(false);
      }
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const handleSaveProfile = async (displayName: string, cohort: Cohort, className: string) => {
    if (!user) return;
    if (profile?.locked && !isAdmin) return;
    setProfileSaving(true);
    const now = new Date().toISOString();
    const nextProfile: StudentProfile = {
      uid: user.uid,
      email: user.email || '',
      displayName,
      cohort,
      className,
      locked: true,
      photoURL: user.photoURL || undefined,
      updatedAt: now,
      lastLoginAt: now,
    };
    try {
      await saveStudentProfileCloud(nextProfile);
      saveSessionCookie(nextProfile);
      setProfile(nextProfile);
      setProfileModalOpen(false);
      setNotice(
        lang === 'vi'
          ? `Đã lưu & đồng bộ hồ sơ: ${displayName} · ${cohort} (${className})`
          : `Profile saved & synced: ${displayName} · ${cohort} (${className})`
      );
    } catch (err) {
      console.error('Failed to save profile to Firestore:', err);
      const code = formatFirestoreErrorCode(err);
      const message =
        lang === 'vi'
          ? `Không lưu được hồ sơ lên máy chủ Firestore [${code || 'permission-denied'}]. Vui lòng thử lại.`
          : `Failed to save profile to Firestore [${code || 'permission-denied'}]. Please try again.`;
      setNotice(message);
      throw new Error(message);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!isFirebaseConfigured) {
      setNotice(
        lang === 'vi'
          ? 'Chưa gắn biến môi trường Firebase (VITE_FIREBASE_*).'
          : 'Firebase env vars (VITE_FIREBASE_*) are not configured.'
      );
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        setAuthError(null);
        setNotice(
          lang === 'vi'
            ? `Đã đăng nhập Google: ${signedIn.displayName || signedIn.email}`
            : `Signed in as ${signedIn.displayName || signedIn.email}`
        );
      }
    } catch (err) {
      console.error('Google Sign-In error:', err);
      const formatted = formatAuthError(err, lang);
      setAuthError(formatted);
      setNotice(formatted);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOutUser();
    clearSessionCookie();
    setProfile(null);
    setRegistrations([]);
    setAttempts([]);
    setAllProfiles([]);
    setProfileModalOpen(false);
    setNotice(lang === 'vi' ? 'Đã đăng xuất khỏi tài khoản Google.' : 'Signed out of Google.');
  };

  const handleStartExam = (track: TrackId) => {
    setExamTrack(track);
    setActiveTab('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAttemptSaved = async (attempt: ExamAttempt) => {
    if (!user) {
      setNotice(
        lang === 'vi'
          ? 'Hãy đăng nhập Google để lưu kết quả thi lên máy chủ!'
          : 'Sign in with Google to save exam results to the server!'
      );
      return;
    }
    try {
      await saveAttemptCloud(attempt, user);
      setAttempts((prev) => [attempt, ...prev]);
    } catch (err) {
      console.error('Failed to save attempt to Firestore:', err);
      const msg = err instanceof Error ? err.message : String(err);
      setNotice(
        lang === 'vi'
          ? `Không lưu được kết quả lên máy chủ Firestore: ${msg}`
          : `Failed to save result to Firestore: ${msg}`
      );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream text-espresso">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        lang={lang}
        onLangChange={setLang}
        registrationCount={registrations.length}
        user={user}
        profile={profile}
        isAdmin={isAdmin}
        authLoading={authLoading}
        onGoogleLogin={handleGoogleLogin}
        onOpenProfileSetup={() => {
          if (!profile?.locked || !profile?.cohort || !profile?.className) {
            setProfileModalOpen(true);
          }
        }}
        onLogout={handleLogout}
      />

      {notice && (
        <div
          role="status"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-[60] bg-mustard-soft border-2 border-dashed border-terracotta rounded-2xl shadow-felt-deep px-4 py-3 text-xs sm:text-sm font-bold text-espresso flex items-start justify-between gap-3"
        >
          <span className="leading-snug">{notice}</span>
          <button
            onClick={() => setNotice(null)}
            className="p-1 rounded-lg hover:bg-mustard/40 shrink-0"
            aria-label={lang === 'vi' ? 'Đóng thông báo' : 'Close notice'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {user && (!profile?.locked || !profile?.cohort || !profile?.className) && (
        <ProfileSetupModal
          open={profileModalOpen}
          lang={lang}
          user={user}
          initialProfile={profile}
          saving={profileSaving}
          onSave={handleSaveProfile}
          onLogout={handleLogout}
        />
      )}

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            lang={lang}
            onStartExam={handleStartExam}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        <Suspense
          fallback={
            <div className="felt-surface-cream min-h-[60vh] flex items-center justify-center p-10 text-sm font-bold text-espresso-muted">
              {lang === 'vi' ? 'Đang tải trang…' : 'Loading view…'}
            </div>
          }
        >
          {activeTab === 'exam' && (
            <ExamView
              lang={lang}
              initialTrack={examTrack}
              profile={profile}
              attempts={attempts}
              onAttemptSaved={handleAttemptSaved}
              onGoRegister={() => {
                setActiveTab('register');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeTab === 'register' && (
            <RegisterView
              lang={lang}
              user={user}
              profile={profile}
              registrations={registrations}
              isAdmin={isAdmin}
              loading={cloudLoading}
              authLoading={authLoading}
              authError={authError}
              onGoogleLogin={handleGoogleLogin}
              onOpenProfileSetup={() => {
                if (!profile?.locked || !profile?.cohort || !profile?.className) {
                  setProfileModalOpen(true);
                }
              }}
              onRegistered={(records) => setRegistrations(records)}
              onStartExam={() => handleStartExam('genai')}
            />
          )}

          {activeTab === 'admin' && isAdmin && (
            <AdminView
              lang={lang}
              user={user}
              registrations={registrations}
              attempts={attempts}
              profiles={allProfiles}
              loading={cloudLoading}
              onNotice={setNotice}
              onRegistrationsChange={(records) => setRegistrations(records)}
            />
          )}
        </Suspense>
      </main>

      <Footer lang={lang} />
    </div>
  );
}
