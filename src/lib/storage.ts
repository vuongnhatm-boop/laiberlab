import type { ExamQuestion, Lang, RegistrationRecord, StudentProfile, UserAnswer } from '../types';

const PROFILES_KEY = 'aob_student_profiles_v2';
const SESSION_COOKIE_NAME = 'aob_student_session';
// 400 days — maximum cookie lifetime honored by modern browsers (Chrome/Edge/Safari)
const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

export function saveProfileBackupLocal(profile: StudentProfile): void {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, StudentProfile>) : {};
    map[profile.uid] = profile;
    localStorage.setItem(PROFILES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadProfileBackupLocal(uid: string): StudentProfile | null {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, StudentProfile>;
    return map[uid] ?? null;
  } catch {
    return null;
  }
}

export function saveSessionCookie(profile: StudentProfile): void {
  saveProfileBackupLocal(profile);
  try {
    const payload = encodeURIComponent(JSON.stringify(profile));
    const expires = new Date(Date.now() + SESSION_COOKIE_MAX_AGE * 1000).toUTCString();
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${SESSION_COOKIE_NAME}=${payload}; Max-Age=${SESSION_COOKIE_MAX_AGE}; Expires=${expires}; Path=/; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie restrictions
  }
}

export function loadSessionCookie(): StudentProfile | null {
  try {
    const prefix = `${SESSION_COOKIE_NAME}=`;
    const entry = document.cookie
      .split('; ')
      .find((row) => row.startsWith(prefix));
    if (!entry) return null;
    return JSON.parse(decodeURIComponent(entry.slice(prefix.length))) as StudentProfile;
  } catch {
    return null;
  }
}

export function clearProfileBackupsLocal(): void {
  try {
    localStorage.removeItem(PROFILES_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export function clearSessionCookie(): void {
  clearProfileBackupsLocal();
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${SESSION_COOKIE_NAME}=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
  } catch {
    // Ignore
  }
}

export function isQuestionAnswered(question: ExamQuestion, answer?: UserAnswer): boolean {
  if (!answer) return false;
  switch (question.type) {
    case 'single':
    case 'visual':
    case 'multi':
      return (answer.selectedIds?.length ?? 0) > 0;
    case 'true_false':
      return (question.statements ?? []).every(
        (s) => typeof answer.trueFalseMap?.[s.id] === 'boolean'
      );
    case 'order':
      return Boolean(
        answer.touched &&
          (answer.orderedIds?.length ?? 0) === (question.orderedSteps?.length ?? 0)
      );
    case 'match':
      return (question.matchPairs ?? []).every((p) => Boolean(answer.matchMap?.[p.id]));
    default:
      return false;
  }
}

export function scoreQuestion(question: ExamQuestion, answer?: UserAnswer): number {
  if (!answer) return 0;
  switch (question.type) {
    case 'single':
    case 'visual': {
      const selected = answer.selectedIds ?? [];
      const correct = question.correctIds ?? [];
      return selected.length === 1 && selected[0] === correct[0] ? 1 : 0;
    }
    case 'multi': {
      const selected = Array.from(new Set(answer.selectedIds ?? []));
      const correctSet = new Set(question.correctIds ?? []);
      if (correctSet.size === 0 || selected.length === 0) return 0;
      const rightPicked = selected.filter((id) => correctSet.has(id)).length;
      const wrongPicked = selected.length - rightPicked;
      // Blueprint Mục 9.3:
      // M2 (2 correct): both right = 1; 1 right + 0 wrong = 0.5; any wrong = 0
      if (correctSet.size === 2) {
        if (wrongPicked > 0) return 0;
        return rightPicked === 2 ? 1 : rightPicked === 1 ? 0.5 : 0;
      }
      // M3+ (3+ correct): each right = 1/N, minus wrong, floor 0
      return Math.max(0, (rightPicked - wrongPicked) / correctSet.size);
    }
    case 'true_false': {
      const stmts = question.statements ?? [];
      if (stmts.length === 0) return 0;
      const right = stmts.filter((s) => answer.trueFalseMap?.[s.id] === s.correct).length;
      return right / stmts.length;
    }
    case 'order': {
      const expected = (question.orderedSteps ?? []).map((s) => s.id);
      const actual = answer.orderedIds ?? [];
      if (expected.length === 0 || actual.length !== expected.length || !answer.touched) return 0;
      const exactMatches = expected.filter((id, idx) => actual[idx] === id).length;
      if (exactMatches === expected.length) return 1;
      // In any non-identity permutation of distinct IDs, minimum mismatch is a 2-element swap (N - 2)
      return expected.length >= 3 && exactMatches >= expected.length - 2 ? 0.5 : 0;
    }
    case 'match': {
      const pairs = question.matchPairs ?? [];
      if (pairs.length === 0) return 0;
      const right = pairs.filter((p) => answer.matchMap?.[p.id] === p.id).length;
      return right / pairs.length;
    }
    default:
      return 0;
  }
}

export interface QuestionMistakeAnalysis {
  status: 'correct' | 'partial' | 'wrong' | 'unanswered';
  earned: number;
  wrongSelectedIds: string[];
  missedIds: string[];
  wrongStatementIds: string[];
  wrongPairIds: string[];
  wrongOrderIndices: number[];
}

export function analyzeQuestionMistake(
  question: ExamQuestion,
  answer?: UserAnswer
): QuestionMistakeAnalysis {
  if (!isQuestionAnswered(question, answer)) {
    return {
      status: 'unanswered',
      earned: 0,
      wrongSelectedIds: [],
      missedIds:
        question.type === 'single' || question.type === 'visual' || question.type === 'multi'
          ? [...(question.correctIds ?? [])]
          : [],
      wrongStatementIds: (question.statements ?? []).map((s) => s.id),
      wrongPairIds: (question.matchPairs ?? []).map((p) => p.id),
      wrongOrderIndices: (question.orderedSteps ?? []).map((_, idx) => idx),
    };
  }

  const earned = scoreQuestion(question, answer);
  const status: QuestionMistakeAnalysis['status'] =
    earned >= 0.99 ? 'correct' : earned > 0 ? 'partial' : 'wrong';

  if (question.type === 'single' || question.type === 'visual' || question.type === 'multi') {
    const selected = answer?.selectedIds ?? [];
    const correctSet = new Set(question.correctIds ?? []);
    const selectedSet = new Set(selected);
    return {
      status,
      earned,
      wrongSelectedIds: selected.filter((id) => !correctSet.has(id)),
      missedIds: (question.correctIds ?? []).filter((id) => !selectedSet.has(id)),
      wrongStatementIds: [],
      wrongPairIds: [],
      wrongOrderIndices: [],
    };
  }

  if (question.type === 'true_false') {
    return {
      status,
      earned,
      wrongSelectedIds: [],
      missedIds: [],
      wrongStatementIds: (question.statements ?? [])
        .filter((s) => answer?.trueFalseMap?.[s.id] !== s.correct)
        .map((s) => s.id),
      wrongPairIds: [],
      wrongOrderIndices: [],
    };
  }

  if (question.type === 'match') {
    return {
      status,
      earned,
      wrongSelectedIds: [],
      missedIds: [],
      wrongStatementIds: [],
      wrongPairIds: (question.matchPairs ?? [])
        .filter((p) => answer?.matchMap?.[p.id] !== p.id)
        .map((p) => p.id),
      wrongOrderIndices: [],
    };
  }

  if (question.type === 'order') {
    const expected = (question.orderedSteps ?? []).map((s) => s.id);
    const actual = answer?.orderedIds ?? [];
    return {
      status,
      earned,
      wrongSelectedIds: [],
      missedIds: [],
      wrongStatementIds: [],
      wrongPairIds: [],
      wrongOrderIndices: expected
        .map((id, idx) => (actual[idx] !== id ? idx : -1))
        .filter((idx) => idx >= 0),
    };
  }

  return {
    status,
    earned,
    wrongSelectedIds: [],
    missedIds: [],
    wrongStatementIds: [],
    wrongPairIds: [],
    wrongOrderIndices: [],
  };
}

function localizeMistakeStatus(status: string, lang: Lang): string {
  if (lang === 'en') {
    if (status === 'unanswered' || status === 'Bỏ trống') return 'Unanswered';
    if (status === 'wrong' || status === 'Sai') return 'Incorrect';
    if (status === 'correct' || status === 'Đúng') return 'Correct';
    if (status === 'partial') return 'Partial';
    if (status.startsWith('Đúng một phần')) {
      return status.replace('Đúng một phần', 'Partial');
    }
    return status;
  }
  if (status === 'unanswered') return 'Bỏ trống';
  if (status === 'wrong') return 'Sai';
  if (status === 'correct') return 'Đúng';
  if (status === 'partial') return 'Đúng một phần';
  return status;
}

export function exportMistakeNotebookCsv(
  studentName: string,
  attemptId: string,
  rows: {
    index: number;
    questionId: string;
    domain: string;
    type: string;
    prompt: string;
    status: string;
    yourAnswer: string;
    correctAnswer: string;
    trap: string;
    concept: string;
    nextCue: string;
    reviewSchedule: string;
  }[],
  lang: Lang = 'vi'
): void {
  const headers =
    lang === 'en'
      ? [
          'No.',
          'Attempt ID',
          'Student',
          'Question ID',
          'Domain',
          'Type',
          'Status',
          'Question',
          'Your Answer',
          'Correct Answer',
          'Trap / Error Type',
          'Key Concept',
          'Next-Time Cue',
          'Review Schedule (+1/+3/+7 days)',
        ]
      : [
          'STT',
          'Mã lượt thi',
          'Thí sinh',
          'Mã câu',
          'Miền',
          'Dạng',
          'Trạng thái',
          'Câu hỏi',
          'Bạn chọn',
          'Đáp án đúng',
          'Loại bẫy / Lỗi',
          'Khái niệm cần nhớ',
          'Dấu hiệu lần sau',
          'Lịch ôn lại (+1/+3/+7 ngày)',
        ];
  const csvRows = [headers.map(csvEscape).join(',')];
  rows.forEach((r) => {
    csvRows.push(
      [
        r.index,
        attemptId,
        studentName,
        r.questionId,
        r.domain,
        r.type,
        localizeMistakeStatus(r.status, lang),
        r.prompt,
        r.yourAnswer,
        r.correctAnswer,
        r.trap,
        r.concept,
        r.nextCue,
        r.reviewSchedule,
      ]
        .map(csvEscape)
        .join(',')
    );
  });
  const blob = new Blob(['\uFEFF' + csvRows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download =
    lang === 'en'
      ? `MistakeNotebook_AIorBehind_${attemptId}.csv`
      : `SoLoi_AIorBehind_${attemptId}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function csvEscape(value: string | number | boolean | undefined): string {
  const raw = String(value ?? '');
  const safe =
    /^[=+\-@\t\r]/.test(raw) || /^[=+\-@\t\r]/.test(raw.trimStart())
      ? `'${raw}`
      : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/** Exports registrations in UTF-8 BOM CSV format matching school BM01 submission needs */
export function exportBM01Csv(records: RegistrationRecord[]): void {
  const headers = [
    'STT',
    'Mã đăng ký',
    'Hình thức',
    'Tên nhóm',
    'Họ và tên thí sinh',
    'Vai trò',
    'Ngày sinh',
    'Khóa',
    'Lớp',
    'Trường THPT',
    'Tỉnh/TP',
    'CCCD/Thẻ HS',
    'Email',
    'Số điện thoại',
    'Ngôn ngữ thi',
    'GV phụ trách',
    'SĐT GV',
    'Phụ huynh đồng ý',
    'Đồng ý dữ liệu cá nhân',
    'Trạng thái',
    'Điểm thi thử gần nhất',
    'Ngày đăng ký',
  ];

  const rows: string[] = [headers.map(csvEscape).join(',')];
  let idx = 1;
  records.forEach((rec) => {
    rec.members.forEach((m) => {
      rows.push(
        [
          idx++,
          rec.id,
          rec.type === 'team' ? 'Nhóm (3-5 HS)' : 'Cá nhân',
          rec.teamName || '',
          m.fullName,
          m.role === 'leader' ? 'Thí sinh' : 'Thành viên',
          m.dob,
          m.cohort || '',
          m.className,
          rec.schoolName,
          rec.province,
          m.idNumber,
          m.email,
          m.phone,
          m.preferredLang === 'vi' ? 'Tiếng Việt' : 'English',
          rec.advisorName || '',
          rec.advisorPhone || '',
          rec.parentConsent ? 'Có' : 'Chưa',
          rec.dataConsent ? 'Có' : 'Chưa',
          rec.status === 'qualified'
            ? 'Đủ ĐK Vòng 2'
            : rec.status === 'verified'
              ? 'Đã duyệt'
              : 'Chờ duyệt',
          rec.latestScore ?? '',
          new Date(rec.createdAt).toLocaleDateString('vi-VN'),
        ]
          .map(csvEscape)
          .join(',')
      );
    });
  });

  // Prepend UTF-8 BOM so Excel renders Vietnamese diacritics accurately
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const dateStr = new Date().toISOString().slice(0, 10);
  a.download = `BM01_AI_or_Behind_DanhSachDangKy_${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function deterministicShuffle<T>(items: T[], seed: string): T[] {
  const arr = [...items];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    hash = (hash * 1664525 + 1013904223) | 0;
    const j = Math.abs(hash) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
