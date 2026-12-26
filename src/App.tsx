import { useState } from 'react';
import { AdminView } from './components/AdminView';
import { ExamView } from './components/ExamView';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { RegisterView } from './components/RegisterView';
import { loadAttempts, loadRegistrations } from './lib/storage';
import type { ActiveTab, ExamAttempt, Lang, RegistrationRecord, TrackId } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [lang, setLang] = useState<Lang>('vi');
  const [examTrack, setExamTrack] = useState<TrackId>('genai');
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>(() =>
    loadRegistrations()
  );
  const [attempts, setAttempts] = useState<ExamAttempt[]>(() => loadAttempts());

  const handleStartExam = (track: TrackId) => {
    setExamTrack(track);
    setActiveTab('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream text-espresso">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        lang={lang}
        onLangChange={setLang}
        registrationCount={registrations.length}
      />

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
            onAttemptSaved={() => setAttempts(loadAttempts())}
            onGoRegister={() => {
              setActiveTab('register');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'register' && (
          <RegisterView
            lang={lang}
            onRegistered={(records) => setRegistrations(records)}
            onStartExam={() => handleStartExam('genai')}
          />
        )}

        {activeTab === 'admin' && (
          <AdminView
            lang={lang}
            registrations={registrations}
            attempts={attempts}
            onRegistrationsChange={(records) => setRegistrations(records)}
          />
        )}
      </main>
    </div>
  );
}
