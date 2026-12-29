import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AdminView } from './components/AdminView';
import { ExamView } from './components/ExamView';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { ProfileSetupModal } from './components/ProfileSetupModal';
import { RegisterView } from './components/RegisterView';
import {
  fetchAllProfilesCloud,
  fetchAttemptsCloud,
  fetchRegistrationsCloud,
  fetchStudentProfileCloud,
  formatAuthError,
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
  const [authError, setAuthError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isAdmin = isAdminUser(user);

  useEffect(() => {
    if (!isAdmin && activeTab === 'admin') {
      setActiveTab('home');
    }
  }, [isAdmin, activeTab]);

  useEffect(() => {
    handleGoogleRedirectResult()
      .then((redirectUser) => {
        if (redirectUser) {
          setNotice(
            lang === 'vi'
              ? `Đã đăng nhập Google: ${redirectUser.displayName || redirectUser.email}`
              : `Signed in as ${redirectUser.displayName || redirectUser.email}`
          );
        }
      })
      .catch((err) => {
        setNotice(formatAuthError(err, lang));
      });

    const unsub = subscribeAuth(async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setRegistrations([]);
        setAttempts([]);
        setAllProfiles([]);
        setProfileModalOpen(false);
        return;
      }

      if (!isFirebaseConfigured) {
        setNotice(
          lang === 'vi'
            ? 'Chưa cấu hình máy chủ Firebase.'
            : 'Firebase server is not configured.'
        );
        return;
      }

      const cachedCookie = loadSessionCookie();
      if (cachedCookie && cachedCookie.uid === nextUser.uid) {
        setProfile(cachedCookie);
      }

      let cloudProfile: StudentProfile | null = null;
      try {
        cloudProfile = await fetchStudentProfileCloud(nextUser.uid);
        if (cloudProfile) {
          const refreshed: StudentProfile = {
            ...cloudProfile,
            lastLoginAt: new Date().toISOString(),
          };
          cloudProfile = refreshed;
          saveSessionCookie(refreshed);
          updateStudentLastLoginCloud(nextUser.uid).catch(() => {});
        }
      } catch (err) {
        console.warn('Firestore profile fetch error:', err);
        setNotice(
          lang === 'vi'
            ? 'Không đọc được hồ sơ từ máy chủ Firestore (hãy kiểm tra Rules laiberlab_profiles).'
            : 'Failed to load profile from Firestore.'
        );
      }

      try {
        const [cloudRegs, cloudAtts] = await Promise.all([
          fetchRegistrationsCloud(),
          fetchAttemptsCloud(),
        ]);
        setRegistrations(cloudRegs);
        setAttempts(cloudAtts);

        if (isAdminUser(nextUser)) {
          const profiles = await fetchAllProfilesCloud();
          setAllProfiles(profiles);
        }
      } catch (err) {
        console.warn('Firestore data fetch error:', err);
        setNotice(
          lang === 'vi'
            ? 'Không đọc được dữ liệu từ máy chủ Firestore (hãy kiểm tra Rules laiberlab_*).'
            : 'Failed to load server data from Firestore.'
        );
      }

      setProfile(cloudProfile);
      // Prompt student once to set name + K32/K33/K34 + class (locked after saving on server)
      if (!cloudProfile || !cloudProfile.cohort || !cloudProfile.className || !cloudProfile.locked) {
        setProfileModalOpen(true);
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
          ? `Đã lưu & đồng bộ hồ sơ lên máy chủ: ${displayName} · ${cohort} (${className})`
          : `Profile saved & synced to server: ${displayName} · ${cohort} (${className})`
      );
    } catch (err) {
      console.error('Failed to save profile to Firestore:', err);
      const msg = err instanceof Error ? err.message : String(err);
      setNotice(
        lang === 'vi'
          ? `Lỗi đồng bộ hồ sơ lên máy chủ Firestore: ${msg}`
          : `Failed to sync profile to Firestore: ${msg}`
      );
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
          if (!profile?.locked) setProfileModalOpen(true);
        }}
        onLogout={handleLogout}
      />

      {notice && (
        <div
          role="status"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-50 bg-mustard-soft border-2 border-dashed border-terracotta rounded-2xl shadow-felt-deep px-4 py-3 text-xs sm:text-sm font-bold text-espresso flex items-start justify-between gap-3"
        >
          <span className="leading-snug">{notice}</span>
          <button
            onClick={() => setNotice(null)}
            className="p-1 rounded-lg hover:bg-mustard/40 shrink-0"
            aria-label="Close notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {user && (!profile?.locked || !profile?.className) && (
        <ProfileSetupModal
          open={profileModalOpen}
          lang={lang}
          user={user}
          initialProfile={profile}
          saving={profileSaving}
          onSave={handleSaveProfile}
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
            authLoading={authLoading}
            authError={authError}
            onGoogleLogin={handleGoogleLogin}
            onOpenProfileSetup={() => {
              if (!profile?.locked) setProfileModalOpen(true);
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
            onRegistrationsChange={(records) => setRegistrations(records)}
          />
        )}
      </main>
    </div>
  );
}
