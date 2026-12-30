export type Lang = 'vi' | 'en';
export type ActiveTab = 'home' | 'exam' | 'register' | 'admin';
export type TrackId = 'genai' | 'ai-its';
export type QuestionType = 'single' | 'multi' | 'true_false' | 'order' | 'match' | 'visual';
export type Cohort = 'K32' | 'K33' | 'K34';

export interface StudentProfile {
  uid: string;
  email: string;
  displayName: string;
  cohort: Cohort;
  className: string;
  locked?: boolean;
  photoURL?: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface LocalizedText {
  vi: string;
  en: string;
}

export interface DomainInfo {
  id: string;
  track: TrackId;
  index: number;
  title: LocalizedText;
  shortTitle: LocalizedText;
  color: string;
  weightPercent: number;
  description: LocalizedText;
}

export interface QuestionOption {
  id: string;
  text: LocalizedText;
  visualKey?: string;
}

export interface TrueFalseStatement {
  id: string;
  text: LocalizedText;
  correct: boolean;
}

export interface OrderStep {
  id: string;
  text: LocalizedText;
}

export interface MatchPair {
  id: string;
  prompt: LocalizedText;
  target: LocalizedText;
}

export type SkillTag = 'SC' | 'PR' | 'RK' | 'ML';

export interface ExamQuestion {
  id: string;
  track: TrackId;
  domainId: string;
  type: QuestionType;
  difficulty: 'easy' | 'medium' | 'hard';
  skillTags?: SkillTag[];
  selectCount?: number;
  prompt: LocalizedText;
  options?: QuestionOption[];
  correctIds?: string[];
  statements?: TrueFalseStatement[];
  orderedSteps?: OrderStep[];
  matchPairs?: MatchPair[];
  explanation: LocalizedText;
  optionRationales?: Record<string, LocalizedText>;
  trapType?: LocalizedText;
  concept?: LocalizedText;
  nextCue?: LocalizedText;
}

export interface UserAnswer {
  selectedIds?: string[];
  trueFalseMap?: Record<string, boolean>;
  orderedIds?: string[];
  matchMap?: Record<string, string>;
  flagged?: boolean;
  touched?: boolean;
}

export interface DomainScoreBreakdown {
  domainId: string;
  correct: number;
  total: number;
  percent: number;
}

export interface ExamAttempt {
  id: string;
  studentName: string;
  className: string;
  cohort?: Cohort;
  schoolName: string;
  track: TrackId;
  lang: Lang;
  mode: 'practice' | 'exam';
  scoreOutOf1000: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  passed: boolean;
  completedAt: string;
  domainScores: DomainScoreBreakdown[];
  answers: Record<string, UserAnswer>;
  questionIds: string[];
  violations?: number;
  disqualified?: boolean;
  disqualifiedReason?: string;
  ownerUid?: string;
  ownerEmail?: string;
}

export interface RegistrationMember {
  fullName: string;
  dob: string;
  className: string;
  cohort?: Cohort;
  idNumber: string;
  email: string;
  phone: string;
  preferredLang: Lang;
  role: 'leader' | 'member';
}

export interface RegistrationRecord {
  id: string;
  createdAt: string;
  type: 'team' | 'individual';
  teamName?: string;
  schoolName: string;
  province: string;
  advisorName?: string;
  advisorPhone?: string;
  parentConsent: boolean;
  dataConsent: boolean;
  status: 'pending' | 'verified' | 'qualified';
  latestScore?: number;
  members: RegistrationMember[];
  notes?: string;
  ownerUid?: string;
  ownerEmail?: string;
}
