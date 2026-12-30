import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, LogOut, Sparkles } from 'lucide-react';
import { COHORT_CLASSES } from '../data/competition';
import type { Cohort, Lang, StudentProfile } from '../types';
import type { FirebaseUser } from '../lib/firebase';
import { StitchedBadge, WoodenButton } from './FeltPrimitives';

interface ProfileSetupModalProps {
  open: boolean;
  lang: Lang;
  user: FirebaseUser;
  initialProfile: StudentProfile | null;
  saving?: boolean;
  onSave: (displayName: string, cohort: Cohort, className: string) => Promise<void>;
  onLogout?: () => void;
}

const COHORTS: { id: Cohort; label: { vi: string; en: string }; color: string }[] = [
  { id: 'K32', label: { vi: 'Khối 12', en: 'Grade 12' }, color: 'bg-stage text-cream-light' },
  { id: 'K33', label: { vi: 'Khối 11', en: 'Grade 11' }, color: 'bg-mustard text-espresso' },
  { id: 'K34', label: { vi: 'Khối 10', en: 'Grade 10' }, color: 'bg-terracotta text-cream-light' },
];

export const ProfileSetupModal: React.FC<ProfileSetupModalProps> = ({
  open,
  lang,
  user,
  initialProfile,
  saving = false,
  onSave,
  onLogout,
}) => {
  const [displayName, setDisplayName] = useState(
    initialProfile?.displayName || user.displayName || ''
  );
  const [cohort, setCohort] = useState<Cohort | null>(initialProfile?.cohort ?? null);
  const [className, setClassName] = useState(initialProfile?.className || '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDisplayName(initialProfile?.displayName || user.displayName || '');
    setCohort(initialProfile?.cohort ?? null);
    setClassName(initialProfile?.className || '');
    setError(null);
  }, [open, initialProfile, user]);

  if (!open) return null;

  const classOptions = cohort ? COHORT_CLASSES[cohort] : [];

  const handleCohortChange = (next: Cohort) => {
    setCohort(next);
    if (!COHORT_CLASSES[next].includes(className)) {
      setClassName('');
    }
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError(
        lang === 'vi'
          ? 'Vui lòng nhập đầy đủ tên học sinh.'
          : 'Please enter your full student name.'
      );
      return;
    }
    if (!cohort) {
      setError(
        lang === 'vi'
          ? 'Vui lòng chọn Khóa (K32, K33 hoặc K34).'
          : 'Please pick your cohort (K32, K33, or K34).'
      );
      return;
    }
    if (!className) {
      setError(
        lang === 'vi'
          ? `Vui lòng chọn lớp của bạn thuộc ${cohort}.`
          : `Please pick your class under ${cohort}.`
      );
      return;
    }
    await onSave(displayName.trim(), cohort, className);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stage-deep/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-setup-title"
    >
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-[28px] bg-cream-light p-5 sm:p-7 shadow-felt-deep border-2 border-cream-edge">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Student avatar'}
                  className="w-16 h-16 rounded-2xl object-cover border-4 border-mustard shadow-felt-sm"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <img
                  src="./images/laiberlab-logo.jpg"
                  alt="LaiberLab logo"
                  className="w-16 h-16 rounded-2xl object-cover border-4 border-mustard shadow-felt-sm"
                />
              )}
            </div>
            <div className="space-y-1 min-w-0">
              <StitchedBadge bg="bg-mustard" text="text-espresso" tilt="-rotate-1">
                <Sparkles className="w-3.5 h-3.5 text-terracotta" />
                {lang === 'vi' ? 'Thiết lập 1 lần duy nhất' : 'One-Time Setup'}
              </StitchedBadge>
              <h2
                id="profile-setup-title"
                className="font-display font-bold text-2xl text-espresso leading-tight"
              >
                {lang === 'vi' ? 'Đặt tên, chọn Khóa & Lớp' : 'Set Name, Cohort & Class'}
              </h2>
              <p className="text-xs text-espresso-muted truncate">{user.email}</p>
            </div>
          </div>

          {/* 1. Student Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="student-display-name"
              className="block text-xs font-extrabold uppercase tracking-wider text-espresso-muted"
            >
              {lang === 'vi' ? '1. Tên học sinh *' : '1. Student Name *'}
            </label>
            <input
              id="student-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={lang === 'vi' ? 'Ví dụ: Nguyễn Minh Anh' : 'e.g., Nguyen Minh Anh'}
              className="w-full px-4 py-3 rounded-2xl bg-white border-2 border-cream-edge text-espresso font-semibold text-base focus:outline-none focus:ring-2 focus:ring-terracotta"
              autoFocus
            />
          </div>

          {/* 2. Cohort K32 / K33 / K34 */}
          <div className="space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-espresso-muted">
              {lang === 'vi' ? '2. Chọn Khóa *' : '2. Choose Cohort *'}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {COHORTS.map((item) => {
                const selected = cohort === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleCohortChange(item.id)}
                    className={`felt-btn flex flex-col items-center justify-center py-3.5 px-2 ${
                      selected
                        ? `${item.color} -translate-y-0.5 ring-4 ring-stage/70 -rotate-1`
                        : 'bg-cream-warm text-espresso opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {selected && (
                        <WoodenButton
                          size={13}
                          color={item.id === 'K33' ? '#24646B' : '#E5A931'}
                          threadColor={item.id === 'K33' ? '#FBF7F0' : '#2B231D'}
                        />
                      )}
                      <span className="font-display font-extrabold text-xl">{item.id}</span>
                    </div>
                    <span className="text-[11px] font-bold opacity-85 mt-0.5">
                      {item.label[lang]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Class selection based on Cohort */}
          {cohort && (
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-espresso-muted">
                {lang === 'vi' ? `3. Chọn Lớp thuộc ${cohort} *` : `3. Choose Class (${cohort}) *`}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {classOptions.map((cls) => {
                  const active = className === cls;
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => {
                        setClassName(cls);
                        setError(null);
                      }}
                      className={`felt-btn py-2.5 px-2 text-sm font-extrabold ${
                        active
                          ? 'bg-terracotta text-cream-light ring-2 ring-mustard -rotate-1'
                          : 'bg-cream-light text-espresso'
                      }`}
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Lock notice */}
          <div className="rounded-xl bg-mustard-soft border border-dashed border-mustard px-3.5 py-2.5 text-xs font-semibold text-espresso flex items-start gap-2">
            <Lock className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
            <span>
              {lang === 'vi'
                ? 'Kiểm tra kỹ trước khi lưu: Tên, Khóa và Lớp sẽ được KHÓA CỐ ĐỊNH sau khi xác nhận (chỉ quản trị viên mới đổi lại được).'
                : 'Check carefully: Your Name, Cohort, and Class will be LOCKED after saving.'}
            </span>
          </div>

          {error && (
            <div className="rounded-xl bg-terracotta-soft border border-terracotta text-terracotta-dark px-4 py-2.5 text-xs font-bold">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="felt-btn w-full inline-flex items-center justify-center gap-2.5 py-4 px-6 bg-terracotta text-cream-light font-extrabold text-base -rotate-1"
          >
            <WoodenButton size={18} color="#E5A931" threadColor="#2B231D" />
            <CheckCircle2 className="w-5 h-5" />
            {saving
              ? lang === 'vi'
                ? 'Đang lưu & khóa hồ sơ…'
                : 'Saving & locking…'
              : lang === 'vi'
                ? 'Xác nhận & Khóa hồ sơ'
                : 'Confirm & Lock Profile'}
          </button>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              disabled={saving}
              className="w-full py-2.5 text-xs font-bold text-espresso-muted hover:text-terracotta-dark inline-flex items-center justify-center gap-1.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              <LogOut className="w-3.5 h-3.5" />
              {lang === 'vi'
                ? 'Đăng xuất / Đổi tài khoản Google khác'
                : 'Sign out / Switch Google account'}
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
