import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  Sparkles,
  Users,
} from 'lucide-react';
import { COMPETITION_FACTS } from '../data/competition';
import {
  isFirebaseConfigured,
  saveRegistrationCloud,
  type FirebaseUser,
} from '../lib/firebase';
import { addRegistration } from '../lib/storage';
import type { Lang, RegistrationRecord, StudentProfile } from '../types';
import { FeltStar, StitchedBadge, WoodenButton } from './FeltPrimitives';

interface RegisterViewProps {
  lang: Lang;
  user?: FirebaseUser | null;
  profile?: StudentProfile | null;
  registrations: RegistrationRecord[];
  authLoading?: boolean;
  authError?: string | null;
  onGoogleLogin?: () => void;
  onOpenProfileSetup?: () => void;
  onRegistered: (allRecords: RegistrationRecord[]) => void;
  onStartExam: () => void;
}

export const RegisterView: React.FC<RegisterViewProps> = ({
  lang,
  user = null,
  profile = null,
  registrations,
  authLoading = false,
  authError = null,
  onGoogleLogin,
  onOpenProfileSetup,
  onRegistered,
  onStartExam,
}) => {
  const [preferredLang, setPreferredLang] = useState<Lang>(lang);
  const [consent, setConsent] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justRegistered, setJustRegistered] = useState(false);

  // Flatten all registered students into a clean individual list
  const registeredStudents = useMemo(() => {
    const list: {
      id: string;
      fullName: string;
      cohort?: string;
      className: string;
      preferredLang: Lang;
      ownerUid?: string;
      email: string;
      createdAt: string;
    }[] = [];
    for (const rec of registrations) {
      for (const m of rec.members) {
        list.push({
          id: `${rec.id}-${m.email || m.fullName}`,
          fullName: m.fullName,
          cohort: m.cohort,
          className: m.className,
          preferredLang: m.preferredLang,
          ownerUid: rec.ownerUid,
          email: m.email,
          createdAt: rec.createdAt,
        });
      }
    }
    return list;
  }, [registrations]);

  const myRegistration = useMemo(() => {
    if (!user) return null;
    return (
      registrations.find(
        (r) =>
          (r.ownerUid && r.ownerUid === user.uid) ||
          (user.email &&
            r.members.some(
              (m) => m.email.toLowerCase() === user.email!.toLowerCase()
            ))
      ) ?? null
    );
  }, [registrations, user]);

  const handleQuickRegister = () => {
    setErrorMsg(null);
    if (!user) {
      onGoogleLogin?.();
      return;
    }
    if (!profile?.displayName || !profile?.cohort || !profile?.className) {
      onOpenProfileSetup?.();
      return;
    }
    if (!consent) {
      setErrorMsg(
        lang === 'vi'
          ? 'Vui lòng tích xác nhận tự nguyện & đồng ý phụ huynh trước khi đăng ký.'
          : 'Please confirm voluntary participation & parental consent.'
      );
      return;
    }
    if (myRegistration) {
      return;
    }

    const record: RegistrationRecord = {
      id: `AOB-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      type: 'individual',
      schoolName: 'THPT',
      province: 'Việt Nam',
      parentConsent: true,
      dataConsent: true,
      status: 'pending',
      ownerUid: user.uid,
      ownerEmail: user.email ?? undefined,
      members: [
        {
          fullName: profile.displayName,
          dob: '',
          cohort: profile.cohort,
          className: profile.className,
          idNumber: '',
          email: user.email || '',
          phone: '',
          preferredLang,
          role: 'leader',
        },
      ],
    };

    const all = addRegistration(record);
    if (isFirebaseConfigured && user) {
      saveRegistrationCloud(record, user).catch((err) =>
        console.warn('Firestore save registration skipped:', err)
      );
    }
    onRegistered(all);
    setJustRegistered(true);
  };

  return (
    <section className="felt-surface-cream min-h-[calc(100vh-72px)] py-10 lg:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Banner */}
        <div className="bg-stage text-cream-light rounded-[28px] p-6 sm:p-8 shadow-felt-deep stitched-card-light flex flex-col md:flex-row items-center gap-6 justify-between">
          <div className="space-y-2.5 max-w-xl">
            <StitchedBadge bg="bg-mustard" text="text-espresso" tilt="-rotate-1">
              <FeltStar size={14} color="#D25A43" stitch="#FBF7F0" />
              {lang === 'vi'
                ? 'Miễn phí 100% · Tối đa 500 suất/trường'
                : '100% Free · Up to 500 Seats/School'}
            </StitchedBadge>
            <h1 className="font-display font-bold text-3xl sm:text-4xl">
              {lang === 'vi'
                ? 'Đăng ký tham gia AI or Behind'
                : 'Join AI or Behind'}
            </h1>
            <p className="text-sm text-cream-light/85 leading-relaxed">
              {lang === 'vi'
                ? 'Chỉ cần đăng nhập Google, chốt tên + Khóa + Lớp rồi bấm 1 nút là có tên ngay trong danh sách đã đăng ký của trường!'
                : 'Sign in with Google, lock your name + cohort + class, and click once to appear in the registered roster!'}
            </p>
          </div>
          <img
            src="./images/student-team-puppets.jpg"
            alt="Học sinh búp bê vải nỉ"
            className="w-44 h-32 rounded-2xl object-cover border-4 border-cream-light shadow-felt shrink-0"
          />
        </div>

        {/* 1-Click Registration Card */}
        <div className="bg-cream-light rounded-[28px] p-6 sm:p-8 shadow-felt stitched-card space-y-6">
          {!user ? (
            <div className="text-center space-y-5 py-2">
              <h2 className="font-display font-bold text-2xl text-espresso">
                {lang === 'vi'
                  ? 'Đăng nhập bằng Google học sinh để đăng ký'
                  : 'Sign in with Google to register'}
              </h2>
              <button
                type="button"
                disabled={authLoading}
                onClick={onGoogleLogin}
                className="felt-btn inline-flex items-center gap-3 px-8 py-4 bg-terracotta text-cream-light font-extrabold text-base -rotate-1"
              >
                <WoodenButton size={20} color="#E5A931" threadColor="#2B231D" />
                {authLoading
                  ? lang === 'vi'
                    ? 'Đang mở Google…'
                    : 'Opening Google…'
                  : lang === 'vi'
                    ? 'Đăng nhập bằng Google'
                    : 'Sign in with Google'}
              </button>
              {authError && (
                <div className="max-w-xl mx-auto rounded-2xl bg-terracotta-soft border-2 border-terracotta text-terracotta-dark px-4 py-3 text-xs sm:text-sm font-bold text-left leading-relaxed">
                  {authError}
                </div>
              )}
              <p className="text-[11px] text-espresso-muted">
                {lang === 'vi'
                  ? 'Mẹo: Nếu mở từ Zalo/Messenger/TikTok, hãy chọn Mở bằng Chrome hoặc Safari.'
                  : 'Tip: If opened inside Zalo/Messenger, switch to Chrome or Safari.'}
              </p>
            </div>
          ) : !profile?.displayName || !profile?.cohort || !profile?.className ? (
            <div className="text-center space-y-4 py-2">
              <h2 className="font-display font-bold text-2xl text-espresso">
                {lang === 'vi'
                  ? 'Đặt tên, chọn Khóa & Lớp trước khi bấm đăng ký'
                  : 'Set your name, cohort & class first'}
              </h2>
              <button
                type="button"
                onClick={onOpenProfileSetup}
                className="felt-btn inline-flex items-center gap-2.5 px-7 py-3.5 bg-mustard text-espresso font-extrabold text-base -rotate-1"
              >
                <WoodenButton size={18} color="#24646B" threadColor="#FBF7F0" />
                {lang === 'vi' ? 'Chọn tên, Khóa & Lớp ngay' : 'Set Name, Cohort & Class'}
              </button>
            </div>
          ) : myRegistration ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-sage-soft border-2 border-dashed border-sage rounded-2xl p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-sage-dark shrink-0 mt-0.5" />
                <div>
                  <div className="font-display font-bold text-xl text-espresso">
                    {justRegistered
                      ? lang === 'vi'
                        ? 'Đăng ký thành công! Bạn đã có tên trong danh sách.'
                        : 'Registered! You are now on the roster.'
                      : lang === 'vi'
                        ? 'Bạn đã đăng ký tham gia rồi!'
                        : 'You are already registered!'}
                  </div>
                  <div className="text-sm text-espresso-muted mt-1 flex flex-wrap items-center gap-2">
                    <strong className="text-espresso">{profile.displayName}</strong>
                    <span className="px-2 py-0.5 rounded-lg bg-terracotta text-cream-light text-xs font-extrabold">
                      {profile.cohort} · {profile.className}
                    </span>
                    <span className="font-mono text-xs text-stage font-bold">
                      {myRegistration.id}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onStartExam}
                className="felt-btn inline-flex items-center justify-center gap-2 px-5 py-3 bg-terracotta text-cream-light font-extrabold text-sm shrink-0"
              >
                {lang === 'vi' ? 'Thi thử ngay' : 'Mock Exam'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream/80 border-2 border-dashed border-cream-edge p-4">
                <div className="flex items-center gap-3">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={profile.displayName}
                      className="w-12 h-12 rounded-2xl object-cover border-2 border-mustard"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <WoodenButton size={32} color="#24646B" threadColor="#FBF7F0" />
                  )}
                  <div>
                    <div className="font-display font-bold text-lg text-espresso flex flex-wrap items-center gap-2">
                      {profile.displayName}
                      <span className="px-2 py-0.5 rounded-lg bg-terracotta text-cream-light text-xs font-extrabold">
                        {profile.cohort} · {profile.className}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-stage text-cream-light text-[10px] font-bold">
                        <Lock className="w-2.5 h-2.5" />
                        {lang === 'vi' ? 'Đã khóa' : 'Locked'}
                      </span>
                    </div>
                    <div className="text-xs text-espresso-muted">{user.email}</div>
                  </div>
                </div>

                {/* Preferred Language */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-espresso-muted">
                    {lang === 'vi' ? 'Ngôn ngữ thi:' : 'Exam language:'}
                  </span>
                  <div className="flex gap-1 bg-cream-warm p-1 rounded-xl">
                    {(['vi', 'en'] as Lang[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setPreferredLang(code)}
                        className={`px-3 py-1 rounded-lg text-xs font-extrabold uppercase ${
                          preferredLang === code
                            ? 'bg-stage text-cream-light'
                            : 'text-espresso-muted hover:text-espresso'
                        }`}
                      >
                        {code === 'vi' ? 'VI' : 'EN'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl bg-mustard-soft/75 border border-dashed border-mustard p-3.5 text-xs sm:text-sm text-espresso cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-stage"
                />
                <span>
                  {lang === 'vi'
                    ? 'Tôi đăng ký tham gia tự nguyện, miễn phí 100%, đã được cha mẹ/người giám hộ đồng ý (nếu dưới 18 tuổi) và đồng ý lưu thông tin phục vụ cuộc thi.'
                    : 'I join voluntarily (100% free) with parent/guardian consent (if under 18) and agree to data processing for the competition.'}
                </span>
              </label>

              {errorMsg && (
                <div className="rounded-xl bg-terracotta-soft border border-terracotta text-terracotta-dark px-4 py-2.5 text-xs font-bold">
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3">
                <button
                  type="button"
                  onClick={handleQuickRegister}
                  className="felt-btn inline-flex items-center gap-2.5 px-9 py-4 bg-terracotta text-cream-light font-extrabold text-base -rotate-1"
                >
                  <WoodenButton size={20} color="#E5A931" threadColor="#2B231D" />
                  <ClipboardCheck className="w-5 h-5" />
                  {lang === 'vi' ? 'Ấn để Đăng ký ngay' : 'Register Now'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Registered Students List */}
        <div className="bg-cream-light rounded-[28px] p-6 sm:p-8 shadow-felt stitched-card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display font-bold text-2xl text-espresso flex items-center gap-2.5">
              <Users className="w-6 h-6 text-terracotta" />
              {lang === 'vi'
                ? 'Danh sách học sinh đã đăng ký'
                : 'Registered Students'}
            </h2>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-stage text-cream-light text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5 text-mustard" />
              {registeredStudents.length} / {COMPETITION_FACTS.maxPerSchool}
            </span>
          </div>

          {registeredStudents.length === 0 ? (
            <div className="text-center py-10 text-sm text-espresso-muted rounded-2xl bg-cream/60 border-2 border-dashed border-cream-edge">
              {lang === 'vi'
                ? 'Chưa có học sinh nào đăng ký. Hãy là người đầu tiên bấm nút Đăng ký!'
                : 'No students registered yet. Be the first to click Register!'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm min-w-[460px]">
                <thead>
                  <tr className="border-b-2 border-dashed border-espresso/15 text-[11px] uppercase tracking-wider text-espresso-muted">
                    <th className="py-2.5 pr-3 w-12">STT</th>
                    <th className="py-2.5 px-3">{lang === 'vi' ? 'Họ và tên' : 'Student Name'}</th>
                    <th className="py-2.5 px-3">{lang === 'vi' ? 'Khóa' : 'Cohort'}</th>
                    <th className="py-2.5 px-3">{lang === 'vi' ? 'Lớp' : 'Class'}</th>
                    <th className="py-2.5 px-3 text-center">{lang === 'vi' ? 'Ngôn ngữ' : 'Lang'}</th>
                    <th className="py-2.5 pl-3 text-right">{lang === 'vi' ? 'Trạng thái' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dashed divide-espresso/10">
                  {registeredStudents.map((s, idx) => (
                    <tr key={s.id} className="hover:bg-cream/55">
                      <td className="py-3 pr-3 font-mono font-bold text-espresso-muted">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 font-bold text-espresso">
                        {s.fullName}
                      </td>
                      <td className="py-3 px-3">
                        {s.cohort ? (
                          <span className="px-2 py-0.5 rounded-lg bg-mustard-soft text-espresso text-xs font-extrabold">
                            {s.cohort}
                          </span>
                        ) : (
                          <span className="text-xs text-espresso-muted">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-bold text-stage">{s.className}</td>
                      <td className="py-3 px-3 text-center text-xs font-bold uppercase text-espresso-muted">
                        {s.preferredLang}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sage-soft text-sage-dark text-xs font-bold whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {lang === 'vi' ? 'Đã đăng ký' : 'Registered'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
