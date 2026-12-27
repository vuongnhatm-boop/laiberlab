import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AdminView } from './components/AdminView';
import { ExamView } from './components/ExamView';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { RegisterView } from './components/RegisterView';
import {
  fetchAttemptsCloud,
  fetchRegistrationsCloud,
  formatAuthError,
  handleGoogleRedirectResult,
  isFirebaseConfigured,
  saveAttemptCloud,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  type FirebaseUser,
} from './lib/firebase';
import { loadAttempts, loadRegistrations, saveRegistrations } from './lib/storage';
import type { ActiveTab, ExamAttempt, Lang, RegistrationRecord, TrackId } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [lang, setLang] = useState<Lang>('vi');
  const [examTrack, setExamTrack] = useState<TrackId>('genai');
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>(() =>
    loadRegistrations()
  );
  const [attempts, setAttempts] = useState<ExamAttempt[]>(() => loadAttempts());
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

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
      if (!isFirebaseConfigured || !nextUser) return;
      try {
        const [cloudRegs, cloudAtts] = await Promise.all([
          fetchRegistrationsCloud(),
          fetchAttemptsCloud(),
        ]);
        if (cloudRegs.length > 0) {
          setRegistrations(cloudRegs);
          saveRegistrations(cloudRegs);
        }
        if (cloudAtts.length > 0) {
          setAttempts(cloudAtts);
        }
      } catch (err) {
        console.warn('Firestore sync skipped:', err);
      }
    });
    return unsub;
  }, []);

  const handleGoogleLogin = async () => {
    if (!isFirebaseConfigured) {
      setNotice(
        lang === 'vi'
          ? 'Chưa gắn biến môi trường Firebase (VITE_FIREBASE_*) trên Vercel hoặc .env.local. Hãy xem hướng dẫn trong .env.example & firestore.rules để bật Google Sign-In live.'
          : 'Firebase env vars (VITE_FIREBASE_*) are not set yet. Add them in Vercel Project Settings or .env.local to enable live Google Sign-In.'
      );
      return;
    }
    setAuthLoading(true);
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        setNotice(
          lang === 'vi'
            ? `Đã đăng nhập Google: ${signedIn.displayName || signedIn.email}`
            : `Signed in as ${signedIn.displayName || signedIn.email}`
        );
      } else {
        setNotice(
          lang === 'vi'
            ? 'Đang chuyển sang trang đăng nhập Google…'
            : 'Redirecting to Google sign-in…'
        );
      }
    } catch (err) {
      setNotice(formatAuthError(err, lang));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOutUser();
    setNotice(lang === 'vi' ? 'Đã đăng xuất khỏi tài khoản Google.' : 'Signed out of Google.');
  };

  const handleStartExam = (track: TrackId) => {
    setExamTrack(track);
    setActiveTab('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAttemptSaved = (attempt: ExamAttempt) => {
    setAttempts(loadAttempts());
    if (isFirebaseConfigured && user) {
      saveAttemptCloud(attempt, user).catch((err) =>
        console.warn('Failed to save attempt to Firestore:', err)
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
        authLoading={authLoading}
        onGoogleLogin={handleGoogleLogin}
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
            onGoogleLogin={handleGoogleLogin}
            onRegistered={(records) => setRegistrations(records)}
            onStartExam={() => handleStartExam('genai')}
          />
        )}

        {activeTab === 'admin' && (
          <AdminView
            lang={lang}
            user={user}
            registrations={registrations}
            attempts={attempts}
            onRegistrationsChange={(records) => setRegistrations(records)}
          />
        )}
      </main>
    </div>
  );
}
