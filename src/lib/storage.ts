import type { ExamAttempt, ExamQuestion, RegistrationRecord, StudentProfile, UserAnswer } from '../types';

const REGISTRATIONS_KEY = 'ai_or_behind_registrations_v1';
const ATTEMPTS_KEY = 'ai_or_behind_attempts_v1';
const PROFILES_KEY = 'ai_or_behind_profiles_v1';

export function loadStudentProfileLocal(uid: string): StudentProfile | null {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, StudentProfile>;
    return map[uid] ?? null;
  } catch {
    return null;
  }
}

export function saveStudentProfileLocal(profile: StudentProfile): void {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, StudentProfile>) : {};
    map[profile.uid] = profile;
    localStorage.setItem(PROFILES_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

const SAMPLE_REGISTRATIONS: RegistrationRecord[] = [
  {
    id: 'AOB-SAMPLE-01',
    createdAt: '2026-12-20T09:15:00.000Z',
    type: 'team',
    teamName: 'Búp Rối Prompt (Mẫu)',
    schoolName: 'THPT Mẫu Quốc Gia',
    province: 'Hà Nội',
    advisorName: 'Cô Nguyễn Minh Anh',
    advisorPhone: '0912345678',
    parentConsent: true,
    dataConsent: true,
    status: 'verified',
    latestScore: 860,
    members: [
      {
        fullName: 'Trần Hoàng Nam',
        dob: '2009-04-12',
        className: '11A1',
        idNumber: '001209001122',
        email: 'nam.th@example.edu.vn',
        phone: '0901112223',
        preferredLang: 'vi',
        role: 'leader',
      },
      {
        fullName: 'Lê Thảo Vy',
        dob: '2009-08-25',
        className: '11A1',
        idNumber: '001309004455',
        email: 'vy.lt@example.edu.vn',
        phone: '0901112224',
        preferredLang: 'en',
        role: 'member',
      },
      {
        fullName: 'Phạm Gia Bảo',
        dob: '2009-11-03',
        className: '11A2',
        idNumber: '001209007788',
        email: 'bao.pg@example.edu.vn',
        phone: '0901112225',
        preferredLang: 'vi',
        role: 'member',
      },
    ],
    notes: 'Bản ghi minh họa — có thể xóa trong tab Quản trị',
  },
  {
    id: 'AOB-SAMPLE-02',
    createdAt: '2026-12-22T14:40:00.000Z',
    type: 'individual',
    schoolName: 'THPT Mẫu Quốc Gia',
    province: 'TP. Hồ Chí Minh',
    advisorName: 'Thầy Đặng Quốc Huy',
    advisorPhone: '0987654321',
    parentConsent: true,
    dataConsent: true,
    status: 'pending',
    latestScore: 740,
    members: [
      {
        fullName: 'Nguyễn Ngọc Khánh Linh',
        dob: '2010-02-18',
        className: '10A3',
        idNumber: '079310002233',
        email: 'linh.nnk@example.edu.vn',
        phone: '0902223334',
        preferredLang: 'vi',
        role: 'leader',
      },
    ],
    notes: 'Bản ghi minh họa — đang chờ ghép nhóm 3–5 học sinh',
  },
];

export function loadRegistrations(): RegistrationRecord[] {
  try {
    const raw = localStorage.getItem(REGISTRATIONS_KEY);
    if (!raw) {
      localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(SAMPLE_REGISTRATIONS));
      return SAMPLE_REGISTRATIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SAMPLE_REGISTRATIONS;
  } catch {
    return SAMPLE_REGISTRATIONS;
  }
}

export function saveRegistrations(records: RegistrationRecord[]): void {
  try {
    localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(records));
  } catch {
    // Ignore quota errors
  }
}

export function addRegistration(record: RegistrationRecord): RegistrationRecord[] {
  const existing = loadRegistrations();
  const next = [record, ...existing];
  saveRegistrations(next);
  return next;
}

export function loadAttempts(): ExamAttempt[] {
  try {
    const raw = localStorage.getItem(ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAttempt(attempt: ExamAttempt): ExamAttempt[] {
  const existing = loadAttempts();
  const next = [attempt, ...existing].slice(0, 50);
  try {
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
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
      return (answer.orderedIds?.length ?? 0) === (question.orderedSteps?.length ?? 0);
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
      const selected = [...(answer.selectedIds ?? [])].sort();
      const correct = [...(question.correctIds ?? [])].sort();
      if (selected.length !== correct.length) return 0;
      return selected.every((id, idx) => id === correct[idx]) ? 1 : 0;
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
      if (expected.length === 0 || actual.length !== expected.length) return 0;
      const exactMatches = expected.filter((id, idx) => actual[idx] === id).length;
      return exactMatches === expected.length ? 1 : exactMatches >= expected.length - 1 ? 0.5 : 0;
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

export function csvEscape(value: string | number | boolean | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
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
          rec.type === 'team' ? 'Nhóm (3-5 HS)' : 'Cá nhân (chờ ghép nhóm)',
          rec.teamName || '',
          m.fullName,
          m.role === 'leader' ? 'Nhóm trưởng' : 'Thành viên',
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
