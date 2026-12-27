import React, { useEffect, useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import type { Cohort, Lang, StudentProfile } from '../types';
import type { FirebaseUser } from '../lib/firebase';
import { StitchedBadge, WoodenButton } from './FeltPrimitives';

interface ProfileSetupModalProps {
  open: boolean;
  lang: Lang;
  user: FirebaseUser;
  initialProfile: StudentProfile | null;
  saving?: boolean;
  onSave: (displayName: string, cohort: Cohort) => Promise<void>;
  onClose?: () => void;
}

const COHORTS: { id: Cohort; label: { vi: string; en: string }; color: string }[] = [
  { id: 'K32', label: { vi: 'Khóa 32', en: 'Cohort 32' }, color: 'bg-stage text-cream-light' },
  { id: 'K33', label: { vi: 'Khóa 33', en: 'Cohort 33' }, color: 'bg-mustard text-espresso' },
  { id: 'K34', label: { vi: 'Khóa 34', en: 'Cohort 34' }, color: 'bg-terracotta text-cream-light' },
];

export const ProfileSetupModal: React.FC<ProfileSetupModalProps> = ({
  open,
  lang,
  user,
  initialProfile,
  saving = false,
  onSave,
  onClose,
}) => {
  const [displayName, setDisplayName] = useState(
    initialProfile?.displayName || user.displayName || ''
  );
  const [cohort, setCohort] = useState<Cohort | null>(initialProfile?.cohort ?? null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDisplayName(initialProfile?.displayName || user.displayName || '');
    setCohort(initialProfile?.cohort ?? null);
    setError(null);
  }, [open, initialProfile, user]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError(
        lang === 'vi'
          ? 'Vui lòng nhập tên học sinh của bạn.'
          : 'Please enter your student name.'
      );
      return;
    }
    if (!cohort) {
      setError(
        lang === 'vi'
          ? 'Vui lòng chọn khóa của bạn (K32, K33 hoặc K34).'
          : 'Please pick your cohort (K32, K33, or K34).'
      );
      return;
    }
    await onSave(displayName.trim(), cohort);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stage-deep/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-setup-title"
    >
      <div className="relative w-full max-w-lg rounded-[28px] bg-cream-light p-6 sm:p-8 shadow-felt-deep stitched-card border-2 border-cream-edge">
        {initialProfile && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl bg-cream-warm text-espresso hover:bg-mustard-soft transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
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
                  src="./images/ai-robot-puppet.jpg"
                  alt="Mascot"
                  className="w-16 h-16 rounded-2xl object-cover border-4 border-mustard shadow-felt-sm"
                />
              )}
            </div>
            <div className="space-y-1 min-w-0">
              <StitchedBadge bg="bg-mustard" text="text-espresso" tilt="-rotate-1">
                <Sparkles className="w-3.5 h-3.5 text-terracotta" />
                {initialProfile
                  ? lang === 'vi'
                    ? 'Cập nhật hồ sơ'
                    : 'Update Profile'
                  : lang === 'vi'
                    ? 'Bước cuối cùng!'
                    : 'One Last Step!'}
              </StitchedBadge>
              <h2
                id="profile-setup-title"
                className="font-display font-bold text-2xl text-espresso leading-tight"
              >
                {lang === 'vi' ? 'Đặt tên & Chọn Khóa (K)' : 'Set Name & Pick Cohort'}
              </h2>
              <p className="text-xs text-espresso-muted truncate">{user.email}</p>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="student-display-name"
              className="block text-xs font-extrabold uppercase tracking-wider text-espresso-muted"
            >
              {lang === 'vi' ? 'Tên học sinh *' : 'Student Name *'}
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

          <div className="space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-espresso-muted">
              {lang === 'vi' ? 'Chọn Khóa của bạn *' : 'Choose Your Cohort *'}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {COHORTS.map((item) => {
                const selected = cohort === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCohort(item.id)}
                    className={`felt-btn flex flex-col items-center justify-center py-4 px-2 ${
                      selected
                        ? `${item.color} -translate-y-1 ring-4 ring-mustard/60 -rotate-1`
                        : 'bg-cream-warm text-espresso opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {selected && (
                        <WoodenButton
                          size={14}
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
                ? 'Đang lưu…'
                : 'Saving…'
              : lang === 'vi'
                ? 'Lưu tên & Khóa để bắt đầu'
                : 'Save Name & Cohort'}
          </button>
        </form>
      </div>
    </div>
  );
};
