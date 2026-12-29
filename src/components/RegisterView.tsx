import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { COHORT_CLASSES, COMPETITION_FACTS } from '../data/competition';
import { isFirebaseConfigured, saveRegistrationCloud, type FirebaseUser } from '../lib/firebase';
import { addRegistration } from '../lib/storage';
import type { Cohort, Lang, RegistrationMember, RegistrationRecord, StudentProfile } from '../types';
import { FeltStar, StitchedBadge, WoodenButton } from './FeltPrimitives';

interface RegisterViewProps {
  lang: Lang;
  user?: FirebaseUser | null;
  profile?: StudentProfile | null;
  authLoading?: boolean;
  authError?: string | null;
  onGoogleLogin?: () => void;
  onEditProfile?: () => void;
  onRegistered: (allRecords: RegistrationRecord[]) => void;
  onStartExam: () => void;
}

const emptyMember = (role: 'leader' | 'member', preferredLang: Lang): RegistrationMember => ({
  fullName: '',
  dob: '',
  className: '',
  idNumber: '',
  email: '',
  phone: '',
  preferredLang,
  role,
});

export const RegisterView: React.FC<RegisterViewProps> = ({
  lang,
  user = null,
  profile = null,
  authLoading = false,
  authError = null,
  onGoogleLogin,
  onEditProfile,
  onRegistered,
  onStartExam,
}) => {
  const [type, setType] = useState<'team' | 'individual'>('team');
  const [teamName, setTeamName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [province, setProvince] = useState('');
  const [advisorName, setAdvisorName] = useState('');
  const [advisorPhone, setAdvisorPhone] = useState('');
  const [members, setMembers] = useState<RegistrationMember[]>([
    emptyMember('leader', lang),
    emptyMember('member', lang),
    emptyMember('member', lang),
  ]);
  const [parentConsent, setParentConsent] = useState(false);
  const [dataConsent, setDataConsent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<RegistrationRecord | null>(null);

  React.useEffect(() => {
    if (!user) return;
    setMembers((prev) =>
      prev.map((m, i) =>
        i === 0
          ? {
              ...m,
              fullName: profile?.displayName || m.fullName || user.displayName || '',
              email: user.email || m.email || '',
              cohort: profile?.cohort || m.cohort || 'K33',
              className: profile?.className || m.className || '',
            }
          : m
      )
    );
  }, [user, profile]);

  const switchType = (next: 'team' | 'individual') => {
    setType(next);
    setErrorMsg(null);
    if (next === 'individual') {
      setMembers([members[0] ? { ...members[0], role: 'leader' } : emptyMember('leader', lang)]);
    } else if (members.length < 3) {
      const nextList = [...members];
      while (nextList.length < 3) nextList.push(emptyMember('member', lang));
      setMembers(nextList);
    }
  };

  const updateMember = (idx: number, patch: Partial<RegistrationMember>) => {
    setMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  };

  const addMemberSlot = () => {
    if (members.length >= COMPETITION_FACTS.teamSizeMax) return;
    setMembers((prev) => [...prev, emptyMember('member', lang)]);
  };

  const removeMemberSlot = (idx: number) => {
    if (members.length <= COMPETITION_FACTS.teamSizeMin) return;
    setMembers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!schoolName.trim() || !province.trim()) {
      setErrorMsg(
        lang === 'vi'
          ? 'Vui lòng điền tên Trường THPT và Tỉnh/Thành phố.'
          : 'Please enter your high school name and province/city.'
      );
      return;
    }
    if (type === 'team' && !teamName.trim()) {
      setErrorMsg(lang === 'vi' ? 'Vui lòng đặt tên nhóm dự thi.' : 'Please enter a team name.');
      return;
    }
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      if (!m.fullName.trim() || !m.className.trim() || !m.email.trim()) {
        setErrorMsg(
          lang === 'vi'
            ? `Vui lòng nhập đầy đủ Họ tên, Lớp và Email của thành viên #${i + 1}.`
            : `Please fill Full Name, Class, and Email for member #${i + 1}.`
        );
        return;
      }
    }
    if (!parentConsent || !dataConsent) {
      setErrorMsg(
        lang === 'vi'
          ? 'Theo Điều 2 & Điều 7 Thể lệ, cần xác nhận phụ huynh đồng ý và đồng ý xử lý dữ liệu cá nhân.'
          : 'Under Articles 2 & 7, both parent consent and data-privacy consent are required.'
      );
      return;
    }

    const record: RegistrationRecord = {
      id: `AOB-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      type,
      teamName: type === 'team' ? teamName.trim() : undefined,
      schoolName: schoolName.trim(),
      province: province.trim(),
      advisorName: advisorName.trim() || undefined,
      advisorPhone: advisorPhone.trim() || undefined,
      parentConsent,
      dataConsent,
      status: 'pending',
      members,
      ownerUid: user?.uid,
      ownerEmail: user?.email ?? undefined,
    };

    const all = addRegistration(record);
    if (isFirebaseConfigured && user) {
      saveRegistrationCloud(record, user).catch((err) =>
        console.warn('Firestore save registration skipped:', err)
      );
    }
    onRegistered(all);
    setSubmitted(record);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (submitted) {
    return (
      <section className="felt-surface-cream min-h-[calc(100vh-72px)] py-12 lg:py-16">
        <div className="max-w-2xl mx-auto px-4">
          <div className="relative bg-cream-light rounded-[28px] p-8 sm:p-10 shadow-felt stitched-card text-center space-y-5">
            <img
              src="./images/certificate-owl.jpg"
              alt="Xác nhận đăng ký thành công"
              className="w-28 h-28 mx-auto rounded-full object-cover border-4 border-mustard shadow-felt-sm"
            />
            <StitchedBadge bg="bg-sage" text="text-cream-light" tilt="-rotate-1">
              <CheckCircle2 className="w-4 h-4" />
              {lang === 'vi' ? 'Đăng ký giữ suất thành công!' : 'Registration Saved!'}
            </StitchedBadge>
            <h1 className="font-display font-bold text-3xl text-espresso">
              {submitted.type === 'team' ? submitted.teamName : submitted.members[0].fullName}
            </h1>
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-stage text-mustard font-mono font-bold text-lg shadow-felt-sm">
              {submitted.id}
            </div>
            <p className="text-sm text-espresso-muted leading-relaxed">
              {lang === 'vi'
                ? `Đã ghi nhận ${submitted.members.length} học sinh trường ${submitted.schoolName}. Nhà trường sẽ rà soát, xuất biểu mẫu BM01 và gửi BTC trước 10/01/2027.`
                : `Recorded ${submitted.members.length} student(s) from ${submitted.schoolName}. Your school will export Form BM01 and submit by Jan 10, 2027.`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={onStartExam}
                className="felt-btn inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-terracotta text-cream-light font-bold text-sm shadow-felt-btn-terracotta"
              >
                {lang === 'vi' ? 'Làm bài thi thử ngay' : 'Start Mock Exam Now'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setSubmitted(null);
                  setTeamName('');
                  setParentConsent(false);
                  setDataConsent(false);
                  setMembers(
                    type === 'team'
                      ? [emptyMember('leader', lang), emptyMember('member', lang), emptyMember('member', lang)]
                      : [emptyMember('leader', lang)]
                  );
                }}
                className="felt-btn px-5 py-3 rounded-2xl bg-cream-warm text-espresso font-bold text-sm"
              >
                {lang === 'vi' ? 'Đăng ký thêm đội khác' : 'Register Another'}
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="felt-surface-cream min-h-[calc(100vh-72px)] py-10 lg:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="bg-stage text-cream-light rounded-[28px] p-6 sm:p-8 shadow-felt-deep stitched-card-light flex flex-col md:flex-row items-center gap-6 justify-between">
          <div className="space-y-2.5 max-w-xl">
            <StitchedBadge bg="bg-mustard" text="text-espresso" tilt="-rotate-1">
              <FeltStar size={14} color="#D25A43" stitch="#FBF7F0" />
              {lang === 'vi' ? 'Miễn phí 100% · Tối đa 500 suất/trường' : '100% Free · Up to 500 Seats/School'}
            </StitchedBadge>
            <h1 className="font-display font-bold text-3xl sm:text-4xl">
              {lang === 'vi' ? 'Phiếu đăng ký dự thi AI or Behind' : 'AI or Behind Student Registration'}
            </h1>
            <p className="text-sm text-cream-light/85 leading-relaxed">
              {lang === 'vi'
                ? 'Học sinh có thể đăng ký theo nhóm 3–5 bạn cùng trường (sẵn sàng Vòng 2) hoặc đăng ký cá nhân để thầy cô hỗ trợ ghép đội. Dữ liệu sẵn sàng xuất biểu mẫu BM01.'
                : 'Register as a team of 3–5 classmates (ready for Round 2) or solo for teacher-assisted team pairing. Exports directly to BM01 format.'}
            </p>
          </div>
          <img
            src="./images/student-team-puppets.jpg"
            alt="Nhóm học sinh búp bê vải nỉ"
            className="w-48 h-36 rounded-2xl object-cover border-4 border-cream-light shadow-felt shrink-0"
          />
        </div>

        {/* Google-first registration flow */}
        {!user && onGoogleLogin ? (
          <div className="bg-cream-light rounded-[28px] p-6 sm:p-10 shadow-felt stitched-card border-2 border-cream-edge text-center space-y-6">
            <div className="max-w-xl mx-auto space-y-2.5">
              <StitchedBadge bg="bg-terracotta" text="text-cream-light" tilt="-rotate-1">
                {lang === 'vi' ? 'Bước 1 / 3 · Xác thực tài khoản' : 'Step 1 / 3 · Verify Account'}
              </StitchedBadge>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-espresso">
                {lang === 'vi'
                  ? 'Đăng nhập bằng Google học sinh trước nhé!'
                  : 'Sign in with your student Google account first!'}
              </h2>
              <p className="text-sm text-espresso-muted leading-relaxed">
                {lang === 'vi'
                  ? 'Sau khi đăng nhập Google, bạn sẽ đặt tên học sinh và chọn Khóa (K32, K33 hoặc K34) để hệ thống tự điền thông tin và lưu đơn an toàn lên Firebase.'
                  : 'Right after Google Sign-In, you will set your student name and pick your cohort (K32, K33, or K34) before completing registration.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto text-left">
              {[
                { step: '01', label: lang === 'vi' ? 'Đăng nhập Google' : 'Google Sign-In', desc: lang === 'vi' ? 'Tài khoản học sinh' : 'Student account' },
                { step: '02', label: lang === 'vi' ? 'Đặt tên & Chọn K' : 'Name & Cohort', desc: 'K32 · K33 · K34' },
                { step: '03', label: lang === 'vi' ? 'Gửi phiếu dự thi' : 'Submit Roster', desc: lang === 'vi' ? 'Cá nhân hoặc Nhóm 3–5' : 'Solo or Team 3–5' },
              ].map((s) => (
                <div key={s.step} className="rounded-2xl bg-cream/75 border-2 border-dashed border-cream-edge p-4">
                  <div className="font-display font-bold text-lg text-terracotta">{s.step}</div>
                  <div className="font-bold text-sm text-espresso">{s.label}</div>
                  <div className="text-xs text-espresso-muted mt-0.5">{s.desc}</div>
                </div>
              ))}
            </div>

            <div>
              <button
                type="button"
                disabled={authLoading}
                onClick={onGoogleLogin}
                className="felt-btn inline-flex items-center gap-3 px-8 py-4 bg-terracotta text-cream-light font-extrabold text-base -rotate-1"
              >
                <WoodenButton size={20} color="#E5A931" threadColor="#2B231D" />
                {authLoading
                  ? lang === 'vi'
                    ? 'Đang mở cửa sổ Google…'
                    : 'Opening Google…'
                  : lang === 'vi'
                    ? 'Đăng nhập bằng Google để đăng ký'
                    : 'Sign in with Google to Register'}
              </button>
              {authError && (
                <div className="mt-4 max-w-xl mx-auto rounded-2xl bg-terracotta-soft border-2 border-terracotta text-terracotta-dark px-4 py-3 text-xs sm:text-sm font-bold text-left leading-relaxed">
                  {authError}
                </div>
              )}
              <p className="mt-3 text-[11px] text-espresso-muted">
                {lang === 'vi'
                  ? 'Mẹo: Nếu đang mở link từ Zalo/Messenger/TikTok, hãy bấm dấu 3 chấm → Mở bằng Chrome hoặc Safari.'
                  : 'Tip: If opened inside Zalo/Messenger, switch to Chrome or Safari.'}
              </p>
            </div>
          </div>
        ) : (
          <>
            {user && (
              <div className="bg-mustard-soft border-2 border-dashed border-mustard rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm text-espresso">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={profile?.displayName ?? user.displayName ?? 'Google'}
                      className="w-10 h-10 rounded-xl object-cover border-2 border-espresso/20"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <WoodenButton size={28} color="#24646B" threadColor="#FBF7F0" />
                  )}
                  <div>
                    <div className="font-extrabold flex items-center gap-2">
                      <span>{profile?.displayName || user.displayName || user.email}</span>
                      {profile?.cohort && (
                        <span className="px-2 py-0.5 rounded-lg bg-terracotta text-cream-light text-xs font-extrabold">
                          {profile.cohort}{profile.className ? ` · ${profile.className}` : ''}
                        </span>
                      )}
                      {profile?.locked && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-stage text-cream-light text-[10px] font-bold">
                          <Lock className="w-3 h-3" />
                          {lang === 'vi' ? 'Đã khóa' : 'Locked'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-espresso-muted">{user.email}</div>
                  </div>
                </div>
                {onEditProfile && !profile?.locked && (
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className="felt-btn px-4 py-2 bg-cream-light text-espresso text-xs font-extrabold"
                  >
                    {lang === 'vi' ? 'Chọn tên, Khóa & Lớp' : 'Set Name, Cohort & Class'}
                  </button>
                )}
              </div>
            )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-cream-light rounded-[28px] p-6 sm:p-8 shadow-felt stitched-card space-y-7">
          {/* Registration Type Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => switchType('team')}
              className={`p-4 rounded-2xl border-2 text-left flex items-start gap-3 transition-all ${
                type === 'team' ? 'bg-mustard-soft border-mustard shadow-felt-sm' : 'bg-cream/40 border-cream-edge'
              }`}
            >
              <Users className="w-6 h-6 text-terracotta shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-espresso">
                  {lang === 'vi' ? 'Đăng ký theo Nhóm (3–5 học sinh)' : 'Team Registration (3–5 students)'}
                </div>
                <div className="text-xs text-espresso-muted mt-0.5">
                  {lang === 'vi' ? 'Khuyến nghị · Sẵn sàng lập đội dự Vòng loại Quốc gia' : 'Recommended · Ready for National Qualifier'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => switchType('individual')}
              className={`p-4 rounded-2xl border-2 text-left flex items-start gap-3 transition-all ${
                type === 'individual' ? 'bg-sage-soft border-sage shadow-felt-sm' : 'bg-cream/40 border-cream-edge'
              }`}
            >
              <User className="w-6 h-6 text-stage shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-espresso">
                  {lang === 'vi' ? 'Đăng ký Cá nhân' : 'Individual Registration'}
                </div>
                <div className="text-xs text-espresso-muted mt-0.5">
                  {lang === 'vi' ? 'Thi Vòng 1 cá nhân, nhà trường hỗ trợ ghép nhóm sau' : 'Solo School Round, paired into a team later'}
                </div>
              </div>
            </button>
          </div>

          {/* School & Team Info */}
          <div className="space-y-4">
            <h2 className="font-display font-bold text-xl text-espresso flex items-center gap-2">
              <WoodenButton size={18} color="#24646B" threadColor="#FBF7F0" />
              {lang === 'vi' ? 'Thông tin trường & nhóm' : 'School & Team Details'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {type === 'team' && (
                <div>
                  <label className="block text-xs font-bold text-espresso-muted mb-1">
                    {lang === 'vi' ? 'Tên nhóm dự thi *' : 'Team Name *'}
                  </label>
                  <input
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder={lang === 'vi' ? 'VD: Prompt Builders 11A1' : 'e.g. Prompt Builders 11A1'}
                    className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-espresso-muted mb-1">
                  {lang === 'vi' ? 'Trường THPT *' : 'High School *'}
                </label>
                <input
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder={lang === 'vi' ? 'VD: THPT Chuyên...' : 'e.g. High School name'}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-espresso-muted mb-1">
                  {lang === 'vi' ? 'Tỉnh / Thành phố *' : 'Province / City *'}
                </label>
                <input
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  placeholder={lang === 'vi' ? 'VD: Hà Nội' : 'e.g. Hanoi'}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-espresso-muted mb-1">
                  {lang === 'vi' ? 'Giáo viên phụ trách (tùy chọn)' : 'Advisor Teacher (optional)'}
                </label>
                <input
                  value={advisorName}
                  onChange={(e) => setAdvisorName(e.target.value)}
                  placeholder={lang === 'vi' ? 'Họ tên thầy/cô' : 'Teacher name'}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-espresso-muted mb-1">
                  {lang === 'vi' ? 'SĐT Giáo viên (tùy chọn)' : 'Advisor Phone (optional)'}
                </label>
                <input
                  value={advisorPhone}
                  onChange={(e) => setAdvisorPhone(e.target.value)}
                  placeholder="09xxxxxxxx"
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage"
                />
              </div>
            </div>
          </div>

          {/* Members */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-xl text-espresso flex items-center gap-2">
                <WoodenButton size={18} color="#D25A43" threadColor="#FBF7F0" />
                {lang === 'vi'
                  ? `Danh sách thí sinh (${members.length})`
                  : `Student Roster (${members.length})`}
              </h2>
              {type === 'team' && members.length < COMPETITION_FACTS.teamSizeMax && (
                <button
                  type="button"
                  onClick={addMemberSlot}
                  className="felt-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sage text-cream-light text-xs font-bold"
                >
                  <Plus className="w-4 h-4" />
                  {lang === 'vi' ? 'Thêm thành viên (tối đa 5)' : 'Add Member (max 5)'}
                </button>
              )}
            </div>

            <div className="space-y-4">
              {members.map((m, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-cream/60 border-2 border-dashed border-cream-edge p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-bold text-sm text-stage">
                      <span className="w-6 h-6 rounded-full bg-stage text-cream-light text-xs flex items-center justify-center">
                        {idx + 1}
                      </span>
                      {idx === 0
                        ? lang === 'vi'
                          ? type === 'team'
                            ? 'Nhóm trưởng'
                            : 'Thông tin thí sinh'
                          : 'Team Leader'
                        : lang === 'vi'
                        ? `Thành viên ${idx + 1}`
                        : `Member ${idx + 1}`}
                    </span>
                    {type === 'team' && members.length > COMPETITION_FACTS.teamSizeMin && (
                      <button
                        type="button"
                        onClick={() => removeMemberSlot(idx)}
                        className="text-xs text-terracotta hover:underline inline-flex items-center gap-1 font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {lang === 'vi' ? 'Xóa' : 'Remove'}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pb-1">
                    <span className="text-xs font-bold text-espresso-muted mr-1">
                      {lang === 'vi' ? 'Khóa:' : 'Cohort:'}
                    </span>
                    {(['K32', 'K33', 'K34'] as Cohort[]).map((c) => {
                      const activeCohort = (idx === 0 && profile?.locked ? profile.cohort : m.cohort) ?? 'K33';
                      const active = activeCohort === c;
                      const memberLocked = idx === 0 && Boolean(profile?.locked);
                      return (
                        <button
                          key={c}
                          type="button"
                          disabled={memberLocked}
                          onClick={() => updateMember(idx, { cohort: c, className: '' })}
                          className={`felt-btn px-3.5 py-1 text-xs font-extrabold ${
                            active
                              ? 'bg-terracotta text-cream-light'
                              : 'bg-cream-light text-espresso'
                          } ${memberLocked ? 'opacity-80 cursor-not-allowed' : ''}`}
                        >
                          {c}
                        </button>
                      );
                    })}
                    {idx === 0 && profile?.locked && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-espresso-muted ml-1">
                        <Lock className="w-3 h-3 text-terracotta" />
                        {lang === 'vi' ? 'Hồ sơ đã khóa cố định' : 'Locked profile'}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <input
                      value={m.fullName}
                      disabled={idx === 0 && Boolean(profile?.locked)}
                      onChange={(e) => updateMember(idx, { fullName: e.target.value })}
                      placeholder={lang === 'vi' ? 'Họ và tên *' : 'Full Name *'}
                      className="px-3.5 py-2.5 rounded-xl bg-cream-light border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage disabled:bg-cream-warm disabled:text-espresso-muted disabled:cursor-not-allowed"
                    />
                    <select
                      value={m.className}
                      disabled={idx === 0 && Boolean(profile?.locked)}
                      onChange={(e) => updateMember(idx, { className: e.target.value })}
                      className="px-3.5 py-2.5 rounded-xl bg-cream-light border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage disabled:bg-cream-warm disabled:text-espresso-muted disabled:cursor-not-allowed"
                    >
                      <option value="">{lang === 'vi' ? 'Chọn lớp *' : 'Select class *'}</option>
                      {COHORT_CLASSES[(idx === 0 && profile?.locked ? profile.cohort : m.cohort) ?? 'K33'].map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={m.dob}
                      onChange={(e) => updateMember(idx, { dob: e.target.value })}
                      className="px-3.5 py-2.5 rounded-xl bg-cream-light border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage"
                    />
                    <input
                      value={m.email}
                      disabled={idx === 0 && Boolean(user?.email)}
                      onChange={(e) => updateMember(idx, { email: e.target.value })}
                      placeholder="Email *"
                      type="email"
                      className="px-3.5 py-2.5 rounded-xl bg-cream-light border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage disabled:bg-cream-warm disabled:text-espresso-muted disabled:cursor-not-allowed"
                    />
                    <input
                      value={m.phone}
                      onChange={(e) => updateMember(idx, { phone: e.target.value })}
                      placeholder={lang === 'vi' ? 'Số điện thoại' : 'Phone number'}
                      className="px-3.5 py-2.5 rounded-xl bg-cream-light border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage"
                    />
                    <select
                      value={m.preferredLang}
                      onChange={(e) => updateMember(idx, { preferredLang: e.target.value as Lang })}
                      className="px-3.5 py-2.5 rounded-xl bg-cream-light border border-cream-edge text-sm font-medium focus:outline-none focus:ring-2 focus:ring-stage"
                    >
                      <option value="vi">{lang === 'vi' ? 'Thi bằng Tiếng Việt' : 'Exam in Vietnamese'}</option>
                      <option value="en">{lang === 'vi' ? 'Thi bằng Tiếng Anh' : 'Exam in English'}</option>
                    </select>
                    <input
                      value={m.idNumber}
                      onChange={(e) => updateMember(idx, { idNumber: e.target.value })}
                      placeholder={lang === 'vi' ? 'Số CCCD / Mã thẻ HS (tùy chọn)' : 'Student ID / National ID (optional)'}
                      className="sm:col-span-2 lg:col-span-3 px-3.5 py-2 rounded-xl bg-cream-light border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mandatory Official Consents */}
          <div className="rounded-2xl bg-sage-soft/75 border-2 border-dashed border-sage/50 p-5 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-stage">
              <ShieldCheck className="w-5 h-5" />
              {lang === 'vi' ? 'Cam kết bắt buộc theo Thể lệ BTC' : 'Required Official Charter Consents'}
            </div>
            <label className="flex items-start gap-3 text-xs sm:text-sm text-espresso cursor-pointer">
              <input
                type="checkbox"
                checked={parentConsent}
                onChange={(e) => setParentConsent(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-stage rounded"
              />
              <span>
                {lang === 'vi'
                  ? 'Thí sinh tham gia hoàn toàn tự nguyện và đã có sự đồng ý rõ ràng của cha mẹ/người giám hộ (đối với học sinh dưới 18 tuổi).'
                  : 'Participation is fully voluntary with explicit parent/guardian consent (for students under 18).'}
              </span>
            </label>
            <label className="flex items-start gap-3 text-xs sm:text-sm text-espresso cursor-pointer">
              <input
                type="checkbox"
                checked={dataConsent}
                onChange={(e) => setDataConsent(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-stage rounded"
              />
              <span>
                {lang === 'vi'
                  ? 'Đồng ý cung cấp thông tin để nhà trường lập danh sách BM01 phục vụ tổ chức Cuộc thi (cam kết không dùng cho tiếp thị hay quảng cáo).'
                  : 'Consent to share info for school BM01 roster preparation solely for competition organization (never used for marketing).'}
              </span>
            </label>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-terracotta-soft border border-terracotta text-terracotta-dark text-sm font-semibold px-4 py-3">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <p className="text-xs text-espresso-muted max-w-md">
              {lang === 'vi'
                ? 'Lưu ý: Cổng nội bộ lưu dữ liệu ngay trên trình duyệt để thầy cô xuất file BM01 CSV.'
                : 'Note: Stored locally in browser so teachers can immediately export the BM01 CSV roster.'}
            </p>
            <button
              type="submit"
              className="felt-btn inline-flex items-center gap-2.5 px-8 py-4 bg-terracotta text-cream-light font-extrabold text-base -rotate-1"
            >
              <WoodenButton size={19} color="#E5A931" threadColor="#2B231D" />
              <ClipboardCheck className="w-5 h-5" />
              {lang === 'vi' ? 'Gửi đăng ký giữ suất' : 'Submit Registration'}
            </button>
          </div>
        </form>
          </>
        )}
      </div>
    </section>
  );
};
