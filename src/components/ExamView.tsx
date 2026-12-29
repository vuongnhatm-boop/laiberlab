import React, { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import confetti from 'canvas-confetti';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  CheckCircle2,
  Clock,
  Flag,
  GripVertical,
  Lock,
  Printer,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { DOMAINS } from '../data/competition';
import { QUESTION_BANK } from '../data/questions';
import {
  deterministicShuffle,
  isQuestionAnswered,
  saveAttempt,
  scoreQuestion,
} from '../lib/storage';
import type {
  ExamAttempt,
  ExamQuestion,
  Lang,
  QuestionType,
  StudentProfile,
  TrackId,
  UserAnswer,
} from '../types';
import {
  FeltStar,
  StitchedBadge,
  VisualQuestionGraphic,
  WoodenButton,
} from './FeltPrimitives';

interface ExamViewProps {
  lang: Lang;
  initialTrack: TrackId;
  profile?: StudentProfile | null;
  onAttemptSaved: (attempt: ExamAttempt) => void;
  onGoRegister: () => void;
}

const QUESTION_TYPE_LABEL: Record<QuestionType, { vi: string; en: string; color: string }> = {
  single: { vi: 'Chọn 1 đáp án', en: 'Single Choice', color: '#24646B' },
  multi: { vi: 'Chọn nhiều đáp án', en: 'Multiple Response', color: '#D25A43' },
  true_false: { vi: 'Đúng / Sai', en: 'True / False Matrix', color: '#5B7E62' },
  order: { vi: 'Sắp xếp bước', en: 'Order Steps (Drag)', color: '#3F6A8A' },
  match: { vi: 'Kéo thả / Ghép cặp', en: 'Match Concepts', color: '#9C5A46' },
  visual: { vi: 'Chọn hình ảnh', en: 'Visual Diagram', color: '#C08617' },
};

const SortableStepItem: React.FC<{
  id: string;
  index: number;
  total: number;
  label: string;
  onMove: (dir: -1 | 1) => void;
}> = ({ id, index, total, label, onMove }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    touchAction: 'none',
    zIndex: isDragging ? 30 : 'auto',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl border-2 transition-shadow ${
        isDragging
          ? 'bg-mustard-soft border-mustard shadow-felt scale-[1.02] -rotate-1'
          : 'bg-cream-light border-cream-edge shadow-felt-sm'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        style={{ touchAction: 'none' }}
        className="cursor-grab active:cursor-grabbing p-1.5 rounded-lg bg-cream-warm text-espresso-muted hover:text-espresso shrink-0"
        aria-label="Kéo để sắp xếp"
      >
        <GripVertical className="w-5 h-5" />
      </button>
      <span className="w-7 h-7 rounded-full bg-stage text-cream-light font-bold text-xs flex items-center justify-center shrink-0">
        {index + 1}
      </span>
      <span className="text-sm sm:text-[15px] text-espresso font-medium flex-1 leading-snug">{label}</span>
      <div className="flex flex-col gap-0.5 shrink-0">
        <button
          type="button"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          className="p-1 rounded bg-cream-warm hover:bg-mustard/50 disabled:opacity-30"
          aria-label="Move up"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onMove(1)}
          disabled={index === total - 1}
          className="p-1 rounded bg-cream-warm hover:bg-mustard/50 disabled:opacity-30"
          aria-label="Move down"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const ExamView: React.FC<ExamViewProps> = ({
  lang,
  initialTrack,
  profile = null,
  onAttemptSaved,
  onGoRegister,
}) => {
  const [phase, setPhase] = useState<'lobby' | 'running' | 'result'>('lobby');
  const [track, setTrack] = useState<TrackId>(initialTrack);
  const [mode, setMode] = useState<'practice' | 'exam'>('practice');
  const [sessionLang, setSessionLang] = useState<Lang>(lang);
  const [studentName, setStudentName] = useState(profile?.displayName ?? '');
  const [className, setClassName] = useState(profile?.className ?? profile?.cohort ?? '');
  const [schoolName, setSchoolName] = useState('');

  useEffect(() => {
    if (!profile) return;
    setStudentName(profile.displayName);
    setClassName(profile.className || profile.cohort);
  }, [profile]);

  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, UserAnswer>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [selectedMatchPrompt, setSelectedMatchPrompt] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');

  useEffect(() => {
    setTrack(initialTrack);
  }, [initialTrack]);

  useEffect(() => {
    if (phase === 'lobby') setSessionLang(lang);
  }, [lang, phase]);

  // dnd-kit sensors with touch & keyboard safety
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Timer during running phase
  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      if (mode === 'exam') {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            window.clearInterval(id);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, mode]);

  // Auto-submit when timer expires in exam mode
  useEffect(() => {
    if (phase === 'running' && mode === 'exam' && secondsLeft === 0 && questions.length > 0 && elapsedSeconds > 2) {
      finishExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, phase, mode]);

  const startExam = () => {
    const pool = QUESTION_BANK.filter((q) => q.track === track);
    const seed = `${track}-${Date.now()}`;
    const ordered = mode === 'exam' ? deterministicShuffle(pool, seed) : pool;

    // Pre-seed shuffled order for 'order' questions so they never start already solved
    const initialAnswers: Record<string, UserAnswer> = {};
    ordered.forEach((q) => {
      if (q.type === 'order' && q.orderedSteps) {
        const shuffled = deterministicShuffle(q.orderedSteps, q.id + '-salt');
        // Guarantee not identical to solved order
        if (shuffled.every((s, idx) => s.id === q.orderedSteps![idx].id) && shuffled.length > 1) {
          [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
        }
        initialAnswers[q.id] = { orderedIds: shuffled.map((s) => s.id) };
      }
    });

    setSessionLang(lang);
    setQuestions(ordered);
    setAnswers(initialAnswers);
    setCurrentIdx(0);
    setSelectedMatchPrompt(null);
    setShowHint(false);
    setElapsedSeconds(0);
    setSecondsLeft(track === 'genai' ? 20 * 60 : 25 * 60);
    setAttempt(null);
    setPhase('running');
  };

  const finishExam = () => {
    const trackDomains = DOMAINS.filter((d) => d.track === track);
    let rawTotal = 0;

    const domainScores = trackDomains.map((d) => {
      const qs = questions.filter((q) => q.domainId === d.id);
      const earned = qs.reduce((acc, q) => acc + scoreQuestion(q, answers[q.id]), 0);
      rawTotal += earned;
      return {
        domainId: d.id,
        correct: Math.round(earned * 100) / 100,
        total: qs.length,
        percent: qs.length ? Math.round((earned / qs.length) * 100) : 0,
      };
    });

    const scoreOutOf1000 = questions.length ? Math.round((rawTotal / questions.length) * 1000) : 0;
    const passed = scoreOutOf1000 >= 700;

    const newAttempt: ExamAttempt = {
      id: `ATT-${Date.now().toString(36).toUpperCase()}`,
      track,
      mode,
      lang: sessionLang,
      studentName: studentName.trim() || (sessionLang === 'vi' ? 'Thí sinh THPT' : 'High School Student'),
      className: className.trim() || '—',
      cohort: profile?.cohort,
      schoolName: schoolName.trim() || (sessionLang === 'vi' ? 'Trường THPT' : 'High School'),
      scoreOutOf1000,
      correctCount: Math.round(rawTotal * 10) / 10,
      totalQuestions: questions.length,
      passed,
      durationSeconds: elapsedSeconds,
      completedAt: new Date().toISOString(),
      domainScores,
      answers,
      questionIds: questions.map((q) => q.id),
    };

    saveAttempt(newAttempt);
    onAttemptSaved(newAttempt);
    setAttempt(newAttempt);
    setPhase('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (passed) {
      confetti({
        particleCount: 95,
        spread: 72,
        origin: { y: 0.62 },
        colors: ['#E5A931', '#D25A43', '#24646B', '#5B7E62', '#FBF7F0'],
      });
    }
  };

  const currentQuestion = questions[currentIdx];
  const activeLang = phase === 'running' && mode === 'exam' ? sessionLang : lang;

  const currentAnswer = currentQuestion ? answers[currentQuestion.id] ?? {} : {};
  const updateCurrentAnswer = (patch: Partial<UserAnswer>) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: { ...prev[currentQuestion.id], ...patch },
    }));
  };

  const shuffledMatchTargets = useMemo(() => {
    if (!currentQuestion || currentQuestion.type !== 'match' || !currentQuestion.matchPairs) return [];
    return deterministicShuffle(currentQuestion.matchPairs, currentQuestion.id + '-targets');
  }, [currentQuestion]);

  const answeredCount = questions.filter((q) => isQuestionAnswered(q, answers[q.id])).length;
  const flaggedCount = questions.filter((q) => answers[q.id]?.flagged).length;

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSortDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !currentQuestion) return;
    const list = currentAnswer.orderedIds ?? [];
    const oldIndex = list.indexOf(String(active.id));
    const newIndex = list.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    updateCurrentAnswer({ orderedIds: arrayMove(list, oldIndex, newIndex) });
  };

  const moveOrderStep = (index: number, dir: -1 | 1) => {
    const list = [...(currentAnswer.orderedIds ?? [])];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    updateCurrentAnswer({ orderedIds: list });
  };

  // ==================== LOBBY ====================
  if (phase === 'lobby') {
    return (
      <section className="felt-surface-cream min-h-[calc(100vh-72px)] py-10 lg:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-cream-light rounded-[28px] p-6 sm:p-8 shadow-felt stitched-card">
            <div className="space-y-2.5 max-w-xl">
              <StitchedBadge bg="bg-terracotta" text="text-cream-light" tilt="-rotate-1">
                <Sparkles className="w-3.5 h-3.5" />
                {lang === 'vi' ? 'Phòng thi thử chuẩn Gmetrix / Certiport' : 'Gmetrix / Certiport Mock Studio'}
              </StitchedBadge>
              <h1 className="font-display font-bold text-3xl sm:text-4xl text-espresso">
                {lang === 'vi' ? 'Sẵn sàng kiểm tra năng lực AI?' : 'Ready to test your AI mastery?'}
              </h1>
              <p className="text-sm sm:text-base text-espresso-muted leading-relaxed">
                {lang === 'vi'
                  ? 'Mô phỏng đủ 6 dạng câu hỏi theo Thể lệ chính thức. Đạt từ 700/1000 điểm để nhận bản xem trước Giấy chứng nhận điện tử!'
                  : 'Simulates all 6 official question types from the charter. Score 700/1000 or higher to unlock your preview digital certificate!'}
              </p>
            </div>
            <img
              src="./images/ai-robot-puppet.jpg"
              alt="Bim Robot vải nỉ"
              className="w-32 h-32 sm:w-36 sm:h-36 rounded-3xl object-cover puppet-spot-frame shrink-0 animate-stop-float mx-auto md:mx-0"
            />
          </div>

          {/* Step 1: Select Track */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(
              [
                {
                  id: 'genai' as TrackId,
                  badge: lang === 'vi' ? 'Vòng 1 & Vòng 2' : 'Round 1 & 2',
                  title: 'Generative AI Foundations',
                  desc:
                    lang === 'vi'
                      ? '16 câu hỏi bao phủ 4 miền: Mô hình Gen AI, Kỹ thuật Prompt, Đạo đức & Pháp lý, Ứng dụng thực tế.'
                      : '16 questions across 4 domains: Gen AI Models, Prompting, Ethics & Law, Real-world Applications.',
                  time: lang === 'vi' ? '20 phút (chế độ Thi)' : '20 mins (Exam mode)',
                  accent: 'bg-stage text-cream-light',
                },
                {
                  id: 'ai-its' as TrackId,
                  badge: lang === 'vi' ? 'VCK Quốc gia · Phần 1' : 'Finals · Part 1',
                  title: 'AI – IT Specialist (ITS-307)',
                  desc:
                    lang === 'vi'
                      ? '14 câu hỏi bao phủ 6 miền: Xác định bài toán, Dữ liệu, Đặc trưng, Mô hình, Triển khai, Giám sát.'
                      : '14 questions across 6 domains: Problem Def, Data, Features, Algorithms, Deployment, Monitoring.',
                  time: lang === 'vi' ? '25 phút (chế độ Thi)' : '25 mins (Exam mode)',
                  accent: 'bg-denim text-cream-light',
                },
              ]
            ).map((t) => {
              const selected = track === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTrack(t.id)}
                  className={`text-left relative rounded-[24px] p-6 transition-all border-2 ${
                    selected
                      ? `${t.accent} border-mustard shadow-felt-deep -translate-y-1 stitched-card-light`
                      : 'bg-cream-light text-espresso border-cream-edge shadow-felt-sm hover:-translate-y-0.5 stitched-card'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        selected ? 'bg-mustard text-espresso' : 'bg-cream-warm text-espresso-muted'
                      }`}
                    >
                      {t.badge}
                    </span>
                    <WoodenButton
                      size={20}
                      color={selected ? '#E5A931' : '#C8B69A'}
                      threadColor={selected ? '#2B231D' : '#FBF7F0'}
                    />
                  </div>
                  <h2 className="font-display font-bold text-2xl">{t.title}</h2>
                  <p className={`text-sm mt-2 leading-relaxed ${selected ? 'text-cream-light/85' : 'text-espresso-muted'}`}>
                    {t.desc}
                  </p>
                  <div className={`mt-4 inline-flex items-center gap-1.5 text-xs font-bold ${selected ? 'text-mustard' : 'text-terracotta'}`}>
                    <Clock className="w-4 h-4" />
                    {t.time}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Step 2: Mode + Student Info */}
          <div className="bg-cream-light rounded-[26px] p-6 sm:p-8 shadow-felt stitched-card space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => setMode('practice')}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  mode === 'practice'
                    ? 'bg-sage-soft border-sage shadow-felt-sm'
                    : 'bg-cream/60 border-cream-edge hover:bg-cream'
                }`}
              >
                <div className="font-bold text-espresso flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sage" />
                  {lang === 'vi' ? 'Chế độ Luyện tập' : 'Practice Mode'}
                </div>
                <p className="text-xs text-espresso-muted mt-1 leading-relaxed">
                  {lang === 'vi'
                    ? 'Không giới hạn thời gian, được xem giải thích tức thì và tự do chuyển đổi ngôn ngữ.'
                    : 'No countdown, instant explanations/hints, and freely toggle VI/EN.'}
                </p>
              </button>

              <button
                onClick={() => setMode('exam')}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  mode === 'exam'
                    ? 'bg-terracotta-soft border-terracotta shadow-felt-sm'
                    : 'bg-cream/60 border-cream-edge hover:bg-cream'
                }`}
              >
                <div className="font-bold text-espresso flex items-center gap-2">
                  <Lock className="w-4 h-4 text-terracotta" />
                  {lang === 'vi' ? 'Chế độ Thi thật (Khóa ngôn ngữ)' : 'Exam Simulation (Language Locked)'}
                </div>
                <p className="text-xs text-espresso-muted mt-1 leading-relaxed">
                  {lang === 'vi'
                    ? 'Xáo trộn câu hỏi, bấm giờ nghiêm ngặt và khóa ngôn ngữ Việt/Anh đúng như quy chế!'
                    : 'Shuffled questions, countdown timer, and VI/EN lock matching official rules!'}
                </p>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-dashed border-espresso/15">
              <div>
                <label className="block text-xs font-bold text-espresso-muted mb-1.5">
                  {lang === 'vi' ? 'Họ tên (in lên chứng nhận thử)' : 'Full Name (for certificate)'}
                </label>
                <input
                  value={studentName}
                  disabled={Boolean(profile?.locked)}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder={lang === 'vi' ? 'VD: Nguyễn Minh Anh' : 'e.g. Nguyen Minh Anh'}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/70 border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage disabled:bg-cream-warm disabled:text-espresso-muted disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-espresso-muted mb-1.5">
                  {lang === 'vi' ? 'Lớp' : 'Class'}
                </label>
                <input
                  value={className}
                  disabled={Boolean(profile?.locked && profile?.className)}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="VD: 11A1"
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/70 border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage disabled:bg-cream-warm disabled:text-espresso-muted disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-espresso-muted mb-1.5">
                  {lang === 'vi' ? 'Trường THPT' : 'High School'}
                </label>
                <input
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder={lang === 'vi' ? 'VD: THPT ...' : 'e.g. ... High School'}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/70 border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="text-xs text-espresso-muted flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-terracotta" />
                {lang === 'vi'
                  ? 'Ngôn ngữ bài thi sẽ mở bằng: Tiếng Việt'
                  : 'Exam will launch in: English'}
              </div>
              <button
                onClick={startExam}
                className="felt-btn inline-flex items-center gap-2.5 px-8 py-4 bg-terracotta text-cream-light font-extrabold text-base -rotate-1"
              >
                <WoodenButton size={19} color="#E5A931" threadColor="#2B231D" />
                {lang === 'vi' ? 'Bắt đầu làm bài' : 'Begin Session'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ==================== RESULT VIEW ====================
  if (phase === 'result' && attempt) {
    const reviewItems = questions.filter((q) => {
      if (reviewFilter === 'wrong') return scoreQuestion(q, attempt.answers[q.id]) < 1;
      return true;
    });

    return (
      <section className="felt-surface-cream min-h-[calc(100vh-72px)] py-10 lg:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Score Hero */}
          <div className={`relative rounded-[28px] p-6 sm:p-10 shadow-felt-deep stitched-card-light ${attempt.passed ? 'bg-stage text-cream-light' : 'bg-terracotta text-cream-light'}`}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-8 space-y-3">
                <StitchedBadge
                  bg={attempt.passed ? 'bg-mustard' : 'bg-cream-light'}
                  text="text-espresso"
                  tilt="-rotate-1"
                >
                  {attempt.passed ? (
                    <>
                      <FeltStar size={14} />
                      {lang === 'vi' ? 'ĐẠT CHUẨN ≥ 700 ĐIỂM!' : 'PASSED · ≥ 700 POINTS!'}
                    </>
                  ) : (
                    lang === 'vi' ? 'CẦN ÔN THÊM ĐỂ ĐẠT 700+' : 'KEEP PRACTICING FOR 700+'
                  )}
                </StitchedBadge>
                <div className="flex items-baseline gap-3">
                  <span className="font-display font-bold text-5xl sm:text-6xl text-mustard tabular-nums">
                    {attempt.scoreOutOf1000}
                  </span>
                  <span className="text-xl text-cream-light/75 font-semibold">/ 1000</span>
                </div>
                <p className="text-sm sm:text-base text-cream-light/90">
                  {lang === 'vi'
                    ? `Hoàn thành ${attempt.correctCount}/${attempt.totalQuestions} câu quy đổi trong ${formatTime(attempt.durationSeconds)}.`
                    : `Scored ${attempt.correctCount}/${attempt.totalQuestions} weighted items in ${formatTime(attempt.durationSeconds)}.`}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={() => {
                      setPhase('lobby');
                      setAttempt(null);
                    }}
                    className="felt-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-cream-light text-espresso font-bold text-sm shadow-felt-btn-cream"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {lang === 'vi' ? 'Làm lại đề khác' : 'Try Another Round'}
                  </button>
                  <button
                    onClick={onGoRegister}
                    className="felt-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-mustard text-espresso font-bold text-sm shadow-felt-btn-mustard"
                  >
                    {lang === 'vi' ? 'Đăng ký thi thật ngay' : 'Register for Real Exam'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="md:col-span-4 flex justify-center">
                <img
                  src={attempt.passed ? './images/prize-trophy.jpg' : './images/ai-robot-puppet.jpg'}
                  alt="Kết quả thi thử"
                  className="w-40 h-40 rounded-3xl object-cover puppet-spot-frame border-4 border-cream-light shadow-felt"
                />
              </div>
            </div>
          </div>

          {/* Printable Mock Digital Certificate (when passed >= 700) */}
          {attempt.passed && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-2xl text-espresso">
                  {lang === 'vi' ? 'Bản xem trước Giấy chứng nhận thử' : 'Preview Digital Certificate'}
                </h2>
                <button
                  onClick={() => window.print()}
                  className="felt-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-stage text-cream-light text-xs font-bold shadow-felt-btn-stage"
                >
                  <Printer className="w-4 h-4" />
                  {lang === 'vi' ? 'In / Lưu PDF' : 'Print / Save PDF'}
                </button>
              </div>
              <div
                id="printable-certificate"
                className="relative bg-cream-light rounded-[24px] p-8 sm:p-10 shadow-felt border-4 border-stage text-center overflow-hidden"
              >
                <div className="absolute inset-3 rounded-[16px] border-2 border-dashed border-mustard-dark/70 pointer-events-none" />
                <div className="relative z-10 flex flex-col items-center space-y-3">
                  <img
                    src="./images/certificate-owl.jpg"
                    alt="Con dấu cú nỉ"
                    className="w-20 h-20 rounded-full object-cover border-4 border-mustard shadow-felt-sm"
                  />
                  <div className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">
                    AI or Behind 2026–2027 · {lang === 'vi' ? 'Chứng nhận luyện tập thử' : 'Mock Practice Certificate'}
                  </div>
                  <h3 className="font-display font-bold text-3xl sm:text-4xl text-stage">
                    {attempt.studentName}
                  </h3>
                  <p className="text-sm text-espresso-muted max-w-lg">
                    {lang === 'vi'
                      ? `Lớp ${attempt.className} · ${attempt.schoolName} đã hoàn thành xuất sắc bài thi thử `
                      : `Class ${attempt.className} · ${attempt.schoolName} successfully passed the mock `}
                    <strong>{attempt.track === 'genai' ? 'Generative AI Foundations' : 'AI – IT Specialist (ITS-307)'}</strong>
                    {lang === 'vi' ? ` với số điểm ` : ` with a score of `}
                    <strong className="text-terracotta">{attempt.scoreOutOf1000}/1000</strong>.
                  </p>
                  <div className="pt-2 flex items-center gap-4 text-xs text-espresso-light">
                    <span>ID: {attempt.id}</span>
                    <span>·</span>
                    <span>{new Date(attempt.completedAt).toLocaleDateString('vi-VN')}</span>
                  </div>
                  <div className="text-[10px] text-espresso-light/80 italic pt-1">
                    {lang === 'vi'
                      ? '* Lưu ý: Đây là giấy chứng nhận mô phỏng luyện tập tại trường, không thay thế chứng chỉ quốc tế Pearson – Certiport chính thức.'
                      : '* Note: Practice preview only; does not replace official Pearson–Certiport international certification.'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Domain Breakdown */}
          <div className="bg-cream-light rounded-[26px] p-6 sm:p-8 shadow-felt stitched-card">
            <h2 className="font-display font-bold text-2xl text-espresso mb-5">
              {lang === 'vi' ? 'Phân tích theo miền kiến thức' : 'Domain Mastery Breakdown'}
            </h2>
            <div className="space-y-4">
              {attempt.domainScores.map((ds) => {
                const domain = DOMAINS.find((d) => d.id === ds.domainId);
                if (!domain) return null;
                return (
                  <div key={ds.domainId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-espresso">
                        0{domain.index}. {domain.title[lang]}
                      </span>
                      <span className="font-bold tabular-nums text-espresso">
                        {ds.percent}% ({ds.correct}/{ds.total})
                      </span>
                    </div>
                    <div className="h-3.5 rounded-full bg-cream-warm overflow-hidden border border-cream-edge">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${ds.percent}%`,
                          backgroundColor: ds.percent >= 70 ? '#5B7E62' : ds.percent >= 50 ? '#E5A931' : '#D25A43',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Review Explanations */}
          <div className="bg-cream-light rounded-[26px] p-6 sm:p-8 shadow-felt stitched-card space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-2xl text-espresso">
                {lang === 'vi' ? 'Xem lại đáp án & giải thích' : 'Review Answers & Explanations'}
              </h2>
              <div className="flex bg-cream-warm p-1 rounded-full">
                {(['all', 'wrong'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setReviewFilter(f)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                      reviewFilter === f ? 'bg-stage text-cream-light' : 'text-espresso-muted'
                    }`}
                  >
                    {f === 'all'
                      ? lang === 'vi'
                        ? `Tất cả (${questions.length})`
                        : `All (${questions.length})`
                      : lang === 'vi'
                      ? 'Câu cần cải thiện'
                      : 'Needs Review'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {reviewItems.map((q) => {
                const earned = scoreQuestion(q, attempt.answers[q.id]);
                const full = earned >= 0.99;
                const partial = earned > 0 && earned < 0.99;
                return (
                  <div
                    key={q.id}
                    className={`rounded-2xl p-5 border-2 ${
                      full
                        ? 'bg-sage-soft/55 border-sage/40'
                        : partial
                        ? 'bg-mustard-soft/60 border-mustard/50'
                        : 'bg-terracotta-soft/55 border-terracotta/40'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {full ? (
                        <CheckCircle2 className="w-5 h-5 text-sage shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className={`w-5 h-5 shrink-0 mt-0.5 ${partial ? 'text-mustard-dark' : 'text-terracotta'}`} />
                      )}
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                          <span
                            className="px-2 py-0.5 rounded-full text-cream-light"
                            style={{ backgroundColor: QUESTION_TYPE_LABEL[q.type].color }}
                          >
                            {QUESTION_TYPE_LABEL[q.type][lang]}
                          </span>
                          <span className="text-espresso-muted">
                            {Math.round(earned * 100)}% {lang === 'vi' ? 'điểm câu này' : 'credit'}
                          </span>
                        </div>
                        <p className="font-semibold text-sm sm:text-[15px] text-espresso">{q.prompt[lang]}</p>
                        <p className="text-xs sm:text-sm text-espresso-muted bg-cream-light/85 rounded-xl p-3 border border-dashed border-espresso/15 leading-relaxed">
                          <strong className="text-stage">{lang === 'vi' ? 'Giải thích: ' : 'Explanation: '}</strong>
                          {q.explanation[lang]}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ==================== RUNNING EXAM ====================
  if (!currentQuestion) return null;
  const domain = DOMAINS.find((d) => d.id === currentQuestion.domainId);
  const typeMeta = QUESTION_TYPE_LABEL[currentQuestion.type];

  return (
    <section className="felt-surface-cream min-h-[calc(100vh-72px)] py-6 lg:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Question Card */}
        <div className="lg:col-span-8 space-y-5">
          {/* Exam Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-stage text-cream-light rounded-2xl px-5 py-3.5 shadow-felt-sm">
            <div className="flex items-center gap-3 text-sm font-bold">
              <span className="px-2.5 py-1 rounded-full bg-mustard text-espresso text-xs">
                {activeLang === 'vi' ? `Câu ${currentIdx + 1}/${questions.length}` : `Q ${currentIdx + 1}/${questions.length}`}
              </span>
              {mode === 'exam' && (
                <span className="inline-flex items-center gap-1 text-xs text-cream-light/80">
                  <Lock className="w-3.5 h-3.5 text-mustard" />
                  {sessionLang.toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold tabular-nums ${
                  mode === 'exam' && secondsLeft < 180 ? 'bg-terracotta text-cream-light animate-pulse' : 'bg-stage-deep text-mustard'
                }`}
              >
                <Clock className="w-4 h-4" />
                {mode === 'exam' ? formatTime(secondsLeft) : formatTime(elapsedSeconds)}
              </div>
              <button
                type="button"
                onClick={() => updateCurrentAnswer({ flagged: !currentAnswer.flagged })}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                  currentAnswer.flagged
                    ? 'bg-mustard text-espresso'
                    : 'bg-stage-mid/70 text-cream-light/85 hover:bg-stage-mid'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {activeLang === 'vi' ? 'Đánh dấu' : 'Flag'}
              </button>
            </div>
          </div>

          {/* Question Body */}
          <div className="bg-cream-light rounded-[26px] p-6 sm:p-8 shadow-felt stitched-card space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="px-3 py-1 rounded-full text-xs font-bold text-cream-light"
                style={{ backgroundColor: typeMeta.color }}
              >
                {typeMeta[activeLang]}
              </span>
              {domain && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-cream-warm text-espresso-muted">
                  0{domain.index}. {domain.shortTitle[activeLang]}
                </span>
              )}
            </div>

            <h2 className="font-display font-bold text-xl sm:text-2xl text-espresso leading-snug">
              {currentQuestion.prompt[activeLang]}
            </h2>

            {/* === 1. SINGLE CHOICE === */}
            {currentQuestion.type === 'single' && (
              <div className="space-y-3">
                {currentQuestion.options?.map((opt) => {
                  const chosen = currentAnswer.selectedIds?.[0] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateCurrentAnswer({ selectedIds: [opt.id] })}
                      className={`felt-option-card w-full text-left p-4 rounded-2xl border-2 flex items-start gap-3.5 transition-all ${
                        chosen
                          ? 'bg-mustard-soft border-mustard shadow-felt-sm -translate-y-0.5'
                          : 'bg-cream/40 border-cream-edge hover:bg-cream'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full font-bold text-xs flex items-center justify-center shrink-0 uppercase ${
                          chosen ? 'bg-terracotta text-cream-light' : 'bg-cream-warm text-espresso-muted'
                        }`}
                      >
                        {opt.id}
                      </span>
                      <span className="text-sm sm:text-[15px] text-espresso font-medium leading-relaxed pt-0.5">
                        {opt.text[activeLang]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* === 2. MULTIPLE CHOICE === */}
            {currentQuestion.type === 'multi' && (
              <div className="space-y-3">
                <p className="text-xs font-hand font-bold text-terracotta">
                  {activeLang === 'vi'
                    ? `Chọn tất cả đáp án đúng (${currentQuestion.correctIds?.length ?? 2} lựa chọn).`
                    : `Select all correct options (${currentQuestion.correctIds?.length ?? 2} choices).`}
                </p>
                {currentQuestion.options?.map((opt) => {
                  const selected = currentAnswer.selectedIds ?? [];
                  const chosen = selected.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        const next = chosen ? selected.filter((i) => i !== opt.id) : [...selected, opt.id];
                        updateCurrentAnswer({ selectedIds: next });
                      }}
                      className={`felt-option-card w-full text-left p-4 rounded-2xl border-2 flex items-start gap-3.5 transition-all ${
                        chosen
                          ? 'bg-sage-soft border-sage shadow-felt-sm -translate-y-0.5'
                          : 'bg-cream/40 border-cream-edge hover:bg-cream'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 border-2 ${
                          chosen
                            ? 'bg-sage border-sage text-cream-light'
                            : 'bg-cream-light border-espresso/25 text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                      <span className="text-sm sm:text-[15px] text-espresso font-medium leading-relaxed pt-0.5">
                        {opt.text[activeLang]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* === 3. TRUE / FALSE MATRIX === */}
            {currentQuestion.type === 'true_false' && (
              <div className="space-y-3">
                {currentQuestion.statements?.map((stmt) => {
                  const val = currentAnswer.trueFalseMap?.[stmt.id];
                  return (
                    <div
                      key={stmt.id}
                      className="rounded-2xl p-4 bg-cream/50 border border-cream-edge flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <span className="text-sm sm:text-[15px] text-espresso font-medium leading-snug flex-1">
                        {stmt.text[activeLang]}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {([true, false] as const).map((flag) => {
                          const active = val === flag;
                          return (
                            <button
                              key={String(flag)}
                              type="button"
                              onClick={() =>
                                updateCurrentAnswer({
                                  trueFalseMap: { ...(currentAnswer.trueFalseMap ?? {}), [stmt.id]: flag },
                                })
                              }
                              className={`px-4 py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                                active
                                  ? flag
                                    ? 'bg-sage border-sage text-cream-light shadow-felt-sm'
                                    : 'bg-terracotta border-terracotta text-cream-light shadow-felt-sm'
                                  : 'bg-cream-light border-cream-edge text-espresso-muted hover:bg-cream-warm'
                              }`}
                            >
                              {flag
                                ? activeLang === 'vi'
                                  ? 'Đúng'
                                  : 'True'
                                : activeLang === 'vi'
                                ? 'Sai'
                                : 'False'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* === 4. ORDER / SORT (dnd-kit + arrow buttons) === */}
            {currentQuestion.type === 'order' && currentQuestion.orderedSteps && (
              <div className="space-y-3">
                <p className="text-xs font-hand font-bold text-denim">
                  {activeLang === 'vi'
                    ? 'Kéo tay cầm bên trái hoặc bấm mũi tên ▲▼ để sắp xếp đúng thứ tự.'
                    : 'Drag the handle on the left or tap ▲▼ arrows to order the steps.'}
                </p>
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleSortDragEnd}
                >
                  <SortableContext
                    items={currentAnswer.orderedIds ?? []}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-2.5">
                      {(currentAnswer.orderedIds ?? []).map((id, index) => {
                        const step = currentQuestion.orderedSteps!.find((s) => s.id === id);
                        if (!step) return null;
                        return (
                          <SortableStepItem
                            key={id}
                            id={id}
                            index={index}
                            total={currentAnswer.orderedIds!.length}
                            label={step.text[activeLang]}
                            onMove={(dir) => moveOrderStep(index, dir)}
                          />
                        );
                      })}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>
            )}

            {/* === 5. MATCHING (Tap-to-pair accessible UI) === */}
            {currentQuestion.type === 'match' && currentQuestion.matchPairs && (
              <div className="space-y-4">
                <p className="text-xs font-hand font-bold text-terracotta">
                  {activeLang === 'vi'
                    ? 'Bước 1: Chạm một thuật ngữ bên trái · Bước 2: Chạm mô tả tương ứng bên phải để ghép đôi.'
                    : 'Step 1: Tap a term on the left · Step 2: Tap its matching description on the right.'}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left Prompts */}
                  <div className="space-y-2.5">
                    {currentQuestion.matchPairs.map((pair, idx) => {
                      const assignedTargetId = currentAnswer.matchMap?.[pair.id];
                      const assignedObj = currentQuestion.matchPairs?.find((p) => p.id === assignedTargetId);
                      const isActive = selectedMatchPrompt === pair.id;
                      return (
                        <button
                          key={pair.id}
                          type="button"
                          onClick={() => setSelectedMatchPrompt(isActive ? null : pair.id)}
                          className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all ${
                            isActive
                              ? 'bg-mustard-soft border-mustard shadow-felt-sm -translate-y-0.5'
                              : assignedTargetId
                              ? 'bg-sage-soft/75 border-sage/50'
                              : 'bg-cream/50 border-cream-edge hover:bg-cream'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-espresso">
                              {idx + 1}. {pair.prompt[activeLang]}
                            </span>
                            {assignedTargetId && (
                              <span className="px-2 py-0.5 rounded-full bg-sage text-cream-light text-[10px] font-bold">
                                ✓
                              </span>
                            )}
                          </div>
                          {assignedObj && (
                            <div className="text-xs text-espresso-muted mt-1.5 pt-1.5 border-t border-dashed border-sage/35">
                              → {assignedObj.target[activeLang]}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Targets */}
                  <div className="space-y-2.5">
                    {shuffledMatchTargets.map((targetItem) => {
                      const usedByKey = Object.entries(currentAnswer.matchMap ?? {}).find(
                        ([, v]) => v === targetItem.id
                      )?.[0];
                      return (
                        <button
                          key={targetItem.id}
                          type="button"
                          onClick={() => {
                            const activePromptId =
                              selectedMatchPrompt ??
                              currentQuestion.matchPairs!.find((p) => !currentAnswer.matchMap?.[p.id])?.id;
                            if (!activePromptId) return;
                            const nextMap = { ...(currentAnswer.matchMap ?? {}) };
                            // Remove duplicate assignment if target already mapped elsewhere
                            Object.keys(nextMap).forEach((k) => {
                              if (nextMap[k] === targetItem.id) delete nextMap[k];
                            });
                            nextMap[activePromptId] = targetItem.id;
                            updateCurrentAnswer({ matchMap: nextMap });
                            setSelectedMatchPrompt(null);
                          }}
                          className={`w-full text-left p-3.5 rounded-2xl border-2 border-dashed text-sm transition-all ${
                            usedByKey
                              ? 'bg-cream-warm/80 border-espresso/20 text-espresso-muted'
                              : selectedMatchPrompt
                              ? 'bg-cream-light border-terracotta text-espresso hover:bg-terracotta-soft cursor-pointer'
                              : 'bg-cream-light border-cream-edge text-espresso hover:bg-cream'
                          }`}
                        >
                          {targetItem.target[activeLang]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* === 6. VISUAL / DIAGRAM SELECTION === */}
            {currentQuestion.type === 'visual' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {currentQuestion.options?.map((opt) => {
                  const chosen = currentAnswer.selectedIds?.[0] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateCurrentAnswer({ selectedIds: [opt.id] })}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all space-y-2.5 ${
                        chosen
                          ? 'bg-mustard-soft border-terracotta shadow-felt-sm -translate-y-0.5'
                          : 'bg-cream/40 border-cream-edge hover:bg-cream'
                      }`}
                    >
                      <VisualQuestionGraphic visualKey={opt.visualKey} selected={chosen} />
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center uppercase shrink-0 ${
                            chosen ? 'bg-terracotta text-cream-light' : 'bg-cream-warm text-espresso-muted'
                          }`}
                        >
                          {opt.id}
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-espresso leading-snug">
                          {opt.text[activeLang]}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Practice mode instant explanation toggle */}
            {mode === 'practice' && (
              <div className="pt-2 border-t border-dashed border-espresso/15">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="text-xs font-bold text-stage hover:text-terracotta underline underline-offset-4"
                >
                  {showHint
                    ? activeLang === 'vi'
                      ? 'Ẩn giải thích gợi ý'
                      : 'Hide explanation tip'
                    : activeLang === 'vi'
                    ? 'Xem giải thích gợi ý (chế độ Luyện tập)'
                    : 'Show explanation tip (Practice mode)'}
                </button>
                {showHint && (
                  <p className="mt-2.5 text-xs sm:text-sm text-espresso-muted bg-sage-soft/75 border border-dashed border-sage/45 rounded-xl p-3.5 leading-relaxed">
                    {currentQuestion.explanation[activeLang]}
                  </p>
                )}
              </div>
            )}

            {/* Prev / Next Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-dashed border-espresso/15">
              <button
                type="button"
                onClick={() => {
                  setCurrentIdx((i) => Math.max(0, i - 1));
                  setShowHint(false);
                  setSelectedMatchPrompt(null);
                }}
                disabled={currentIdx === 0}
                className="felt-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cream-warm text-espresso font-bold text-sm disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                {activeLang === 'vi' ? 'Câu trước' : 'Previous'}
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
                    setShowHint(false);
                    setSelectedMatchPrompt(null);
                  }}
                  className="felt-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-stage text-cream-light font-bold text-sm shadow-felt-btn-stage"
                >
                  {activeLang === 'vi' ? 'Câu tiếp theo' : 'Next Question'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishExam}
                  className="felt-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-terracotta text-cream-light font-bold text-sm shadow-felt-btn-terracotta"
                >
                  <Award className="w-4 h-4" />
                  {activeLang === 'vi' ? 'Nộp bài & Chấm điểm' : 'Submit & Grade'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar Question Navigator */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-cream-light rounded-[24px] p-5 shadow-felt stitched-card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-espresso">
                {activeLang === 'vi' ? 'Bản đồ câu hỏi' : 'Question Map'}
              </h3>
              <span className="text-xs font-bold text-stage">
                {answeredCount}/{questions.length}
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-4 gap-2">
              {questions.map((q, idx) => {
                const done = isQuestionAnswered(q, answers[q.id]);
                const flagged = answers[q.id]?.flagged;
                const active = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowHint(false);
                      setSelectedMatchPrompt(null);
                    }}
                    className={`relative h-10 rounded-xl font-bold text-xs border-2 transition-all ${
                      active
                        ? 'bg-stage border-mustard text-cream-light scale-105'
                        : done
                        ? 'bg-sage-soft border-sage text-espresso'
                        : 'bg-cream border-cream-edge text-espresso-muted hover:bg-cream-warm'
                    }`}
                  >
                    {idx + 1}
                    {flagged && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-mustard border border-espresso" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3 text-[11px] text-espresso-muted pt-2 border-t border-dashed border-espresso/15">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-sage-soft border border-sage" />
                {activeLang === 'vi' ? 'Đã trả lời' : 'Answered'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-mustard border border-espresso" />
                {activeLang === 'vi' ? `Đánh dấu (${flaggedCount})` : `Flagged (${flaggedCount})`}
              </span>
            </div>

            <button
              type="button"
              onClick={finishExam}
              className="felt-btn w-full py-3 rounded-2xl bg-terracotta text-cream-light font-bold text-sm shadow-felt-btn-terracotta"
            >
              {activeLang === 'vi' ? 'Nộp bài ngay' : 'Finish & Submit'}
            </button>
            <button
              type="button"
              onClick={() => setPhase('lobby')}
              className="w-full py-2 text-xs font-semibold text-espresso-muted hover:text-terracotta"
            >
              {activeLang === 'vi' ? '← Thoát về chọn đề' : '← Back to Lobby'}
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
};
