import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Search,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { COMPETITION_FACTS } from '../data/competition';
import {
  deleteRegistrationCloud,
  isFirebaseConfigured,
  updateRegistrationStatusCloud,
  type FirebaseUser,
} from '../lib/firebase';
import { exportBM01Csv } from '../lib/storage';
import type { ExamAttempt, Lang, RegistrationRecord, StudentProfile } from '../types';
import { ConfirmModal } from './ConfirmModal';
import { StitchedBadge, WoodenButton } from './FeltPrimitives';

interface AdminViewProps {
  lang: Lang;
  user?: FirebaseUser | null;
  registrations: RegistrationRecord[];
  attempts: ExamAttempt[];
  profiles?: StudentProfile[];
  loading?: boolean;
  onNotice?: (msg: string) => void;
  onRegistrationsChange: (records: RegistrationRecord[]) => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  lang,
  user = null,
  registrations,
  attempts,
  profiles = [],
  loading = false,
  onNotice,
  onRegistrationsChange,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'verified' | 'qualified'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    | { type: 'delete'; record: RegistrationRecord }
    | { type: 'clearAll' }
    | null
  >(null);
  const [visibleAttempts, setVisibleAttempts] = useState(20);

  const totalStudents = useMemo(
    () => registrations.reduce((sum, r) => sum + r.members.length, 0),
    [registrations]
  );
  const teamCount = useMemo(
    () => registrations.filter((r) => r.type === 'team').length,
    [registrations]
  );
  const passedAttempts = useMemo(
    () => attempts.filter((a) => a.passed).length,
    [attempts]
  );
  const seatPercent = Math.min(100, Math.round((totalStudents / COMPETITION_FACTS.maxPerSchool) * 100));

  const filtered = useMemo(() => {
    return registrations.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        r.id.toLowerCase().includes(q) ||
        (r.teamName ?? '').toLowerCase().includes(q) ||
        r.schoolName.toLowerCase().includes(q) ||
        r.members.some(
          (m) =>
            m.fullName.toLowerCase().includes(q) ||
            m.className.toLowerCase().includes(q) ||
            m.phone.toLowerCase().includes(q) ||
            m.email.toLowerCase().includes(q)
        )
      );
    });
  }, [registrations, query, statusFilter]);

  const setStatus = async (id: string, status: RegistrationRecord['status']) => {
    setBusyId(id);
    try {
      await updateRegistrationStatusCloud(id, status);
      onRegistrationsChange(registrations.map((r) => (r.id === id ? { ...r, status } : r)));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      onNotice?.(
        lang === 'vi'
          ? `Không cập nhật được trạng thái trên Firestore: ${msg}`
          : `Failed to update status on Firestore: ${msg}`
      );
    } finally {
      setBusyId(null);
    }
  };

  const removeRecord = (rec: RegistrationRecord) => {
    setConfirmAction({ type: 'delete', record: rec });
  };

  const clearAllRecords = () => {
    setConfirmAction({ type: 'clearAll' });
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    if (confirmAction.type === 'delete') {
      const rec = confirmAction.record;
      setBusyId(rec.id);
      try {
        await deleteRegistrationCloud(rec.id);
        onRegistrationsChange(registrations.filter((r) => r.id !== rec.id));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        onNotice?.(
          lang === 'vi'
            ? `Không xóa được đơn trên Firestore: ${msg}`
            : `Failed to delete record on Firestore: ${msg}`
        );
      } finally {
        setBusyId(null);
        setConfirmAction(null);
      }
      return;
    }

    setClearing(true);
    try {
      const results = await Promise.allSettled(
        registrations.map(async (rec) => {
          await deleteRegistrationCloud(rec.id);
          return rec.id;
        })
      );
      const deletedIds = new Set(
        results
          .filter((r): r is PromiseFulfilledResult<string> => r.status === 'fulfilled')
          .map((r) => r.value)
      );
      const failedCount = results.length - deletedIds.size;
      if (deletedIds.size > 0) {
        onRegistrationsChange(registrations.filter((r) => !deletedIds.has(r.id)));
      }
      if (failedCount > 0) {
        onNotice?.(
          lang === 'vi'
            ? `Đã xóa ${deletedIds.size}/${results.length} hồ sơ; ${failedCount} hồ sơ lỗi trên Firestore.`
            : `Deleted ${deletedIds.size}/${results.length} records; ${failedCount} failed on Firestore.`
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      onNotice?.(
        lang === 'vi'
          ? `Không xóa được toàn bộ trên Firestore: ${msg}`
          : `Failed to clear all on Firestore: ${msg}`
      );
    } finally {
      setClearing(false);
      setConfirmAction(null);
    }
  };

  return (
    <section className="felt-surface-cream min-h-[calc(100vh-72px)] py-10 lg:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <StitchedBadge bg="bg-stage" text="text-cream-light" tilt="-rotate-1">
              <ShieldCheck className="w-3.5 h-3.5 text-mustard" />
              {lang === 'vi' ? 'Bảng quản trị giáo viên phụ trách' : 'Teacher / School BTC Dashboard'}
            </StitchedBadge>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-espresso mt-2">
              {lang === 'vi' ? 'Quản lý danh sách & Xuất BM01' : 'Roster Management & BM01 Export'}
            </h1>
            <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border border-dashed bg-cream-light border-espresso/25 text-espresso-muted">
              <span
                className={`w-2 h-2 rounded-full ${
                  isFirebaseConfigured ? 'bg-sage' : 'bg-mustard'
                }`}
              />
              {isFirebaseConfigured
                ? lang === 'vi'
                  ? `Firebase Cloud đang bật${user ? ` · ${user.email}` : ' (hãy đăng nhập Google Admin)'}`
                  : `Firebase Cloud active${user ? ` · ${user.email}` : ' (sign in as Admin)'}`
                : lang === 'vi'
                  ? 'Cloud Firestore chưa kết nối · Thiếu biến môi trường VITE_FIREBASE_*'
                  : 'Cloud Firestore disconnected · VITE_FIREBASE_* env vars missing'}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <button
              onClick={clearAllRecords}
              disabled={registrations.length === 0 || clearing || busyId !== null}
              className="felt-btn inline-flex items-center gap-2 px-4 py-3.5 bg-cream-light text-terracotta-dark font-extrabold text-sm"
            >
              <Trash2 className="w-4 h-4" />
              {clearing
                ? lang === 'vi'
                  ? 'Đang xóa…'
                  : 'Clearing…'
                : lang === 'vi'
                  ? 'Xóa danh sách'
                  : 'Clear All'}
            </button>
            <button
              onClick={() => exportBM01Csv(registrations)}
              disabled={registrations.length === 0}
              className="felt-btn inline-flex items-center gap-2.5 px-6 py-3.5 bg-terracotta text-cream-light font-extrabold text-sm -rotate-1"
            >
              <WoodenButton size={17} color="#E5A931" threadColor="#2B231D" />
              <Download className="w-4 h-4" />
              {lang === 'vi' ? 'Xuất CSV chuẩn BM01 (Excel)' : 'Export BM01 CSV (Excel)'}
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-cream-light rounded-2xl p-5 shadow-felt-sm stitched-card space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-espresso-muted uppercase">
                {lang === 'vi' ? 'Tổng thí sinh' : 'Total Students'}
              </span>
              <Users className="w-4 h-4 text-stage" />
            </div>
            <div className="font-display font-bold text-3xl text-espresso tabular-nums">
              {totalStudents} <span className="text-base text-espresso-muted font-medium">/ {COMPETITION_FACTS.maxPerSchool}</span>
            </div>
            <div className="h-2 rounded-full bg-cream-warm overflow-hidden">
              <div
                className="h-full bg-stage rounded-full"
                style={{ width: `${seatPercent === 0 ? 0 : Math.max(4, seatPercent)}%` }}
              />
            </div>
          </div>

          <div className="bg-cream-light rounded-2xl p-5 shadow-felt-sm stitched-card space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-espresso-muted uppercase">
                {lang === 'vi' ? 'Nhóm đủ 3–5 HS' : 'Full Teams (3–5)'}
              </span>
              <WoodenButton size={16} color="#E5A931" threadColor="#2B231D" />
            </div>
            <div className="font-display font-bold text-3xl text-terracotta tabular-nums">
              {teamCount} <span className="text-base text-espresso-muted font-medium">/ 15</span>
            </div>
            <div className="text-[11px] text-espresso-muted">
              {lang === 'vi' ? 'Chỉ tiêu tối đa dự Vòng 2/trường' : 'Max Round 2 teams/school'}
            </div>
          </div>

          <div className="bg-cream-light rounded-2xl p-5 shadow-felt-sm stitched-card space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-espresso-muted uppercase">
                {lang === 'vi' ? 'Lượt thi thử đã lưu' : 'Mock Attempts'}
              </span>
              <CheckCircle2 className="w-4 h-4 text-sage" />
            </div>
            <div className="font-display font-bold text-3xl text-espresso tabular-nums">{attempts.length}</div>
            <div className="text-[11px] text-espresso-muted">
              {lang === 'vi' ? `${passedAttempts} lượt đạt ≥ 700/1000 điểm` : `${passedAttempts} passed ≥ 700/1000`}
            </div>
          </div>

          <div className="bg-stage text-cream-light rounded-2xl p-5 shadow-felt-sm stitched-card-light space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-mustard uppercase">
                {lang === 'vi' ? 'Hạn nộp BM01' : 'BM01 Deadline'}
              </span>
              <Trophy className="w-4 h-4 text-mustard" />
            </div>
            <div className="font-display font-bold text-2xl text-cream-light">10/01/2027</div>
            <div className="text-[11px] text-cream-light/75">
              {lang === 'vi' ? 'Gửi tới Aiorbehind@iigvietnam.edu.vn' : 'Email Aiorbehind@iigvietnam.edu.vn'}
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="bg-cream-light rounded-[26px] p-5 sm:p-6 shadow-felt stitched-card space-y-5">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-espresso-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={lang === 'vi' ? 'Tìm kiếm thí sinh' : 'Search registrations'}
                placeholder={lang === 'vi' ? 'Tìm theo mã, tên, lớp, SĐT Zalo...' : 'Search ID, name, class, phone...'}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cream/60 border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage"
              />
            </div>

            <div
              className="flex flex-wrap gap-1.5 bg-cream-warm p-1 rounded-full"
              role="group"
              aria-label={lang === 'vi' ? 'Lọc theo trạng thái' : 'Filter by status'}
            >
              {(
                [
                  ['all', { vi: 'Tất cả', en: 'All' }],
                  ['pending', { vi: 'Chờ duyệt', en: 'Pending' }],
                  ['verified', { vi: 'Đã duyệt', en: 'Verified' }],
                  ['qualified', { vi: 'Đủ ĐK V2', en: 'Round 2' }],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={statusFilter === key}
                  onClick={() => setStatusFilter(key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stage ${
                    statusFilter === key ? 'bg-stage text-cream-light' : 'text-espresso-muted hover:text-espresso'
                  }`}
                >
                  {label[lang]}
                </button>
              ))}
            </div>
          </div>

          {/* Registrations Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b-2 border-dashed border-espresso/15 text-[11px] uppercase tracking-wider text-espresso-muted">
                  <th className="py-3 pr-3">{lang === 'vi' ? 'Mã / Hình thức' : 'ID / Type'}</th>
                  <th className="py-3 px-3">{lang === 'vi' ? 'Học sinh / Khóa / Lớp' : 'Student / Cohort / Class'}</th>
                  <th className="py-3 px-3">{lang === 'vi' ? 'SĐT Zalo / Email' : 'Zalo Phone / Email'}</th>
                  <th className="py-3 px-3">{lang === 'vi' ? 'Trạng thái' : 'Status'}</th>
                  <th className="py-3 pl-3 text-right">{lang === 'vi' ? 'Thao tác' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-espresso/10 text-sm">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-espresso-muted">
                      {lang === 'vi' ? 'Chưa có hồ sơ đăng ký phù hợp.' : 'No matching registrations found.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((rec) => (
                    <tr key={rec.id} className="hover:bg-cream/50 align-top">
                      <td className="py-4 pr-3">
                        <div className="font-mono font-bold text-xs text-stage">{rec.id}</div>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rec.type === 'team' ? 'bg-mustard-soft text-espresso' : 'bg-denim-soft text-denim-dark'
                          }`}
                        >
                          {rec.type === 'team'
                            ? `${lang === 'vi' ? 'Nhóm' : 'Team'} (${rec.members.length} ${lang === 'vi' ? 'HS' : 'students'})`
                            : lang === 'vi'
                            ? 'Cá nhân'
                            : 'Solo'}
                        </span>
                      </td>
                      <td className="py-4 px-3">
                        {rec.teamName && (
                          <div className="font-bold text-espresso mb-1">{rec.teamName}</div>
                        )}
                        <ul className="space-y-0.5 text-xs text-espresso-muted">
                          {rec.members.map((m, i) => (
                            <li key={i}>
                              <strong className="text-espresso">{m.fullName}</strong>{' '}
                              {m.cohort && (
                                <span className="inline-block px-1.5 py-0.2 rounded bg-terracotta-dark text-cream-light text-[10px] font-bold mr-1">
                                  {m.cohort}
                                </span>
                              )}
                              ({m.className}) · {m.preferredLang.toUpperCase()}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="py-4 px-3 text-xs text-espresso-muted space-y-1">
                        {rec.members.map((m, i) => (
                          <div key={i} className="space-y-0.5">
                            {m.phone ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <a
                                  href={`tel:${m.phone}`}
                                  className="font-mono font-bold text-espresso hover:text-terracotta"
                                >
                                  {m.phone}
                                </a>
                                <a
                                  href={`https://zalo.me/${m.phone.replace(/\D/g, '')}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-1.5 py-0.5 rounded bg-stage text-cream-light text-[10px] font-bold hover:opacity-90"
                                >
                                  Zalo
                                </a>
                              </div>
                            ) : (
                              <span className="italic text-espresso-muted">—</span>
                            )}
                            {m.email && <div className="text-[11px] truncate max-w-[200px]">{m.email}</div>}
                          </div>
                        ))}
                      </td>
                      <td className="py-4 px-3">
                        <select
                          value={rec.status}
                          disabled={busyId !== null || clearing}
                          aria-label={lang === 'vi' ? `Trạng thái đơn ${rec.id}` : `Status for ${rec.id}`}
                          onChange={(e) => setStatus(rec.id, e.target.value as RegistrationRecord['status'])}
                          className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border ${
                            rec.status === 'qualified'
                              ? 'bg-sage-soft border-sage text-sage-dark'
                              : rec.status === 'verified'
                              ? 'bg-mustard-soft border-mustard text-espresso'
                              : 'bg-cream border-cream-edge text-espresso-muted'
                          }`}
                        >
                          <option value="pending">{lang === 'vi' ? 'Chờ duyệt' : 'Pending'}</option>
                          <option value="verified">{lang === 'vi' ? 'Đã duyệt' : 'Verified'}</option>
                          <option value="qualified">{lang === 'vi' ? 'Đủ ĐK Vòng 2' : 'Round 2 Ready'}</option>
                        </select>
                      </td>
                      <td className="py-4 pl-3 text-right">
                        <button
                          onClick={() => removeRecord(rec)}
                          disabled={busyId !== null || clearing}
                          aria-label={lang === 'vi' ? `Xóa đơn ${rec.id}` : `Delete record ${rec.id}`}
                          className="p-2 rounded-lg text-terracotta hover:bg-terracotta-soft transition-colors disabled:opacity-50"
                          title={lang === 'vi' ? 'Xóa hồ sơ' : 'Delete record'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Signed-in Student Accounts Synced on Firestore */}
        <div className="bg-cream-light rounded-[26px] p-5 sm:p-6 shadow-felt stitched-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-xl text-espresso">
              {lang === 'vi'
                ? 'Tài khoản học sinh đã đăng nhập trên máy chủ'
                : 'Synced Student Accounts on Server'}
            </h2>
            <span className="px-3 py-1 rounded-full bg-stage text-cream-light text-xs font-extrabold">
              {profiles.length}{' '}
              {lang === 'vi'
                ? 'tài khoản'
                : profiles.length === 1
                ? 'account'
                : 'accounts'}
            </span>
          </div>
          {profiles.length === 0 ? (
            <p className="text-sm text-espresso-muted">
              {lang === 'vi'
                ? 'Chưa có tài khoản học sinh nào đồng bộ trên Firestore.'
                : 'No student accounts synced to Firestore yet.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[540px]">
                <thead>
                  <tr className="border-b-2 border-dashed border-espresso/15 text-[11px] uppercase text-espresso-muted">
                    <th className="py-2 pr-3">{lang === 'vi' ? 'Học sinh' : 'Student'}</th>
                    <th className="py-2 px-3">Email</th>
                    <th className="py-2 px-3">{lang === 'vi' ? 'Khóa / Lớp' : 'Cohort / Class'}</th>
                    <th className="py-2 pl-3 text-right">{lang === 'vi' ? 'Đăng nhập gần nhất' : 'Last Login'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dashed divide-espresso/10">
                  {profiles.map((p) => (
                    <tr key={p.uid}>
                      <td className="py-2.5 pr-3 font-bold text-espresso">{p.displayName}</td>
                      <td className="py-2.5 px-3 text-espresso-muted">{p.email}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded bg-terracotta-dark text-cream-light text-[10px] font-extrabold">
                          {p.cohort} · {p.className}
                        </span>
                      </td>
                      <td className="py-2.5 pl-3 text-right text-xs text-espresso-muted">
                        {p.lastLoginAt || p.updatedAt
                          ? new Date(p.lastLoginAt || p.updatedAt).toLocaleString(
                              lang === 'vi' ? 'vi-VN' : 'en-US'
                            )
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Mock Exam Attempts */}
        <div className="bg-cream-light rounded-[26px] p-5 sm:p-6 shadow-felt stitched-card space-y-4">
          <h2 className="font-display font-bold text-xl text-espresso">
            {loading
              ? lang === 'vi'
                ? 'Đang tải lịch sử thi thử…'
                : 'Loading mock exam history…'
              : lang === 'vi'
                ? 'Lịch sử thi thử trên máy chủ (Cloud Firestore)'
                : 'Mock Exam History (Cloud Firestore)'}
          </h2>
          {attempts.length === 0 ? (
            <p className="text-sm text-espresso-muted">
              {lang === 'vi'
                ? 'Chưa có lượt thi thử nào. Học sinh vào tab “Thi thử AI” để luyện tập và lưu điểm tại đây!'
                : 'No mock exam attempts yet. Students can take a test in “Mock Exam” to record scores here!'}
            </p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {attempts.slice(0, visibleAttempts).map((a) => (
                  <div
                    key={a.id}
                    className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                      a.disqualified
                        ? 'bg-terracotta-soft border-terracotta'
                        : 'bg-cream/70 border-cream-edge'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-espresso">
                        {a.studentName}{' '}
                        {a.cohort && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-mustard-soft text-espresso ml-1">
                            {a.cohort}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-espresso-muted">
                        {a.className} · {a.track === 'genai' ? 'Gen AI' : 'AI–ITS'} ·{' '}
                        {a.mode === 'exam'
                          ? lang === 'vi'
                            ? 'Thi thật'
                            : 'Mock'
                          : lang === 'vi'
                            ? 'Luyện'
                            : 'Practice'}
                      </div>
                      {a.disqualified && (
                        <div className="text-[10px] font-extrabold text-terracotta-dark mt-0.5">
                          {lang === 'vi'
                            ? `BỊ HỦY (${a.violations ?? 2}/2 vi phạm)`
                            : `VOIDED (${a.violations ?? 2}/2 violations)`}
                        </div>
                      )}
                      <div className="text-[11px] text-espresso-muted mt-0.5">
                        {new Date(a.completedAt).toLocaleString(
                          lang === 'vi' ? 'vi-VN' : 'en-US'
                        )}
                      </div>
                    </div>
                    <div
                      className={`px-3 py-1.5 rounded-xl font-display font-bold text-lg tabular-nums shrink-0 ${
                        a.disqualified
                          ? 'bg-espresso text-mustard'
                          : a.passed
                            ? 'bg-sage text-cream-light'
                            : 'bg-terracotta-soft text-terracotta-dark'
                      }`}
                    >
                      {a.scoreOutOf1000}
                    </div>
                  </div>
                ))}
              </div>
              {attempts.length > 20 && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-dashed border-espresso/15">
                  <span className="text-xs font-semibold text-espresso-muted">
                    {lang === 'vi'
                      ? `Hiển thị ${Math.min(visibleAttempts, attempts.length)} / ${attempts.length} lượt gần nhất`
                      : `Showing ${Math.min(visibleAttempts, attempts.length)} / ${attempts.length} most recent attempts`}
                  </span>
                  <div className="flex items-center gap-2">
                    {visibleAttempts > 20 && (
                      <button
                        type="button"
                        onClick={() => setVisibleAttempts(20)}
                        className="px-3.5 py-1.5 rounded-xl bg-cream-warm text-espresso text-xs font-bold hover:opacity-90"
                      >
                        {lang === 'vi' ? 'Thu gọn' : 'Show less'}
                      </button>
                    )}
                    {visibleAttempts < attempts.length && (
                      <button
                        type="button"
                        onClick={() => setVisibleAttempts((prev) => prev + 20)}
                        className="felt-btn px-4 py-1.5 bg-stage text-cream-light text-xs font-bold"
                      >
                        {lang === 'vi'
                          ? `Xem thêm (${Math.min(20, attempts.length - visibleAttempts)})`
                          : `Show more (${Math.min(20, attempts.length - visibleAttempts)})`}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmAction !== null}
        title={
          confirmAction?.type === 'clearAll'
            ? lang === 'vi'
              ? 'Xóa toàn bộ danh sách đăng ký?'
              : 'Clear all registrations?'
            : lang === 'vi'
              ? 'Xóa vĩnh viễn đơn đăng ký?'
              : 'Delete registration permanently?'
        }
        description={
          confirmAction?.type === 'clearAll'
            ? lang === 'vi'
              ? `Hành động này sẽ xóa toàn bộ ${registrations.length} đơn đăng ký trên máy chủ Cloud Firestore để làm mới.`
              : `This will permanently delete all ${registrations.length} registrations on Cloud Firestore.`
            : confirmAction?.type === 'delete'
              ? lang === 'vi'
                ? `Xóa vĩnh viễn đơn đăng ký của "${confirmAction.record.members[0]?.fullName || confirmAction.record.id}" (${confirmAction.record.id}) trên máy chủ Firestore?`
                : `Permanently delete registration for "${confirmAction.record.members[0]?.fullName || confirmAction.record.id}" (${confirmAction.record.id}) from Firestore?`
              : ''
        }
        confirmLabel={
          clearing || busyId !== null
            ? lang === 'vi'
              ? 'Đang xóa…'
              : 'Deleting…'
            : confirmAction?.type === 'clearAll'
              ? lang === 'vi'
                ? 'Xóa toàn bộ'
                : 'Clear All'
              : lang === 'vi'
                ? 'Xóa đơn'
                : 'Delete'
        }
        cancelLabel={lang === 'vi' ? 'Hủy' : 'Cancel'}
        danger
        busy={clearing || busyId !== null}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          if (!clearing && busyId === null) setConfirmAction(null);
        }}
      />
    </section>
  );
};
