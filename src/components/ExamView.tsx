import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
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
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Flag,
  GripVertical,
  Lightbulb,
  Lock,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { DOMAINS } from '../data/competition';
import { EXAM_SETS, type ExamSetDefinition } from '../data/examSets';
import { QUESTION_BANK } from '../data/questions';
import {
  analyzeQuestionMistake,
  deterministicShuffle,
  exportMistakeNotebookCsv,
  isQuestionAnswered,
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
import { ConfirmModal } from './ConfirmModal';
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
  attempts?: ExamAttempt[];
  onAttemptSaved: (attempt: ExamAttempt) => void;
  onGoRegister: () => void;
}

/** Lightweight inline formatter for **bold**, *italic*, and `code` tokens inside question text. */
function renderRichText(raw: string): React.ReactNode {
  const parts = raw.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-extrabold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-cream-warm text-stage font-mono text-[0.9em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

/** Strip lightweight **bold**, *italic*, and `code` tokens for plain-text summaries & CSV exports. */
function stripRichText(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/`/g, '');
}

const QUESTION_TYPE_LABEL: Record<QuestionType, { vi: string; en: string; color: string }> = {
  single: { vi: 'Chọn 1 đáp án', en: 'Single Choice', color: '#24646B' },
  multi: { vi: 'Chọn nhiều đáp án', en: 'Multiple Response', color: '#A9412E' },
  true_false: { vi: 'Đúng / Sai', en: 'True / False Matrix', color: '#436049' },
  order: { vi: 'Sắp xếp bước', en: 'Order Steps (Drag)', color: '#3F6A8A' },
  match: { vi: 'Kéo thả / Ghép cặp', en: 'Match Concepts', color: '#9C5A46' },
  visual: { vi: 'Chọn hình ảnh', en: 'Visual Diagram', color: '#8C6210' },
};

const SortableStepItem: React.FC<{
  id: string;
  index: number;
  total: number;
  label: string;
  lang: Lang;
  onMove: (dir: -1 | 1) => void;
}> = ({ id, index, total, label, lang, onMove }) => {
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
        aria-label={lang === 'vi' ? 'Kéo để sắp xếp' : 'Drag to reorder'}
      >
        <GripVertical className="w-5 h-5" />
      </button>
      <span className="w-7 h-7 rounded-full bg-stage text-cream-light font-bold text-xs flex items-center justify-center shrink-0">
        {index + 1}
      </span>
      <span className="text-sm sm:text-[15px] text-espresso font-medium flex-1 leading-snug">
        {renderRichText(label)}
      </span>
      <div className="flex flex-col gap-0.5 shrink-0">
        <button
          type="button"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          className="p-1 rounded bg-cream-warm hover:bg-mustard/50 disabled:opacity-30"
          aria-label={lang === 'vi' ? 'Di chuyển lên' : 'Move up'}
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onMove(1)}
          disabled={index === total - 1}
          className="p-1 rounded bg-cream-warm hover:bg-mustard/50 disabled:opacity-30"
          aria-label={lang === 'vi' ? 'Di chuyển xuống' : 'Move down'}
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
  attempts = [],
  onAttemptSaved,
  onGoRegister,
}) => {
  const [phase, setPhase] = useState<'lobby' | 'running' | 'result'>('lobby');
  const [track, setTrack] = useState<TrackId>(initialTrack);
  const [selectedSetId, setSelectedSetId] = useState<string>(
    initialTrack === 'ai-its' ? 'its-finals-1' : 'genai-school-1'
  );
  const [mode, setMode] = useState<'practice' | 'exam'>('exam');
  const [sessionLang, setSessionLang] = useState<Lang>(lang);
  const activeSet: ExamSetDefinition =
    EXAM_SETS.find((s) => s.id === selectedSetId) ?? EXAM_SETS[0];
  const [studentName, setStudentName] = useState(profile?.displayName ?? '');
  const [className, setClassName] = useState(profile?.className ?? profile?.cohort ?? '');
  const [schoolName, setSchoolName] = useState('');
  const [violations, setViolations] = useState(0);
  const [warningReason, setWarningReason] = useState<string | null>(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [savedAttemptNotice, setSavedAttemptNotice] = useState<string | null>(null);
  const warningTitleId = useId();
  const warningDescId = useId();
  const warningDialogRef = useRef<HTMLDivElement | null>(null);
  const warningAckBtnRef = useRef<HTMLButtonElement | null>(null);
  const warningPrevFocusRef = useRef<HTMLElement | null>(null);
  const examContentRef = useRef<HTMLDivElement | null>(null);
  const lastViolationRef = useRef(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (!profile) return;
    setStudentName(profile.displayName);
    setClassName(profile.className || profile.cohort);
  }, [profile]);

  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [sessionSeed, setSessionSeed] = useState('init');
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
    setSelectedSetId(initialTrack === 'ai-its' ? 'its-finals-1' : 'genai-school-1');
  }, [initialTrack]);

  useEffect(() => {
    if (phase === 'lobby') setSessionLang(lang);
  }, [lang, phase]);

  // Keep background exam content inert while Strike 1 or Confirm dialog is open
  const overlayOpen =
    phase === 'running' && (Boolean(warningReason) || confirmSubmitOpen || confirmExitOpen);
  useEffect(() => {
    const el = examContentRef.current;
    if (!el) return;
    if (overlayOpen) {
      el.setAttribute('inert', '');
    } else {
      el.removeAttribute('inert');
    }
  }, [overlayOpen]);

  // Focus trap & auto-focus for Strike 1 warning alertdialog
  useEffect(() => {
    if (phase !== 'running' || !warningReason) return;
    warningPrevFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      warningAckBtnRef.current?.focus();
    }, 0);

    const handleTrapKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !warningDialogRef.current) return;
      const focusables = Array.from(
        warningDialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!warningDialogRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleTrapKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleTrapKeyDown, true);
      if (warningPrevFocusRef.current && typeof warningPrevFocusRef.current.focus === 'function') {
        warningPrevFocusRef.current.focus();
      }
    };
  }, [phase, warningReason]);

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

  // Keep latest mutable refs so proctoring listeners don't rebind every second
  const violationsRef = React.useRef(0);
  const finishExamRef = React.useRef<
    (opts?: { disqualified?: boolean; violationsCount?: number; reason?: string }) => void
  >(() => {});

  // Strict Anti-Cheat Proctoring during Exam Mode (Strike 1 = warning, Strike 2 = disqualify & cancel)
  useEffect(() => {
    if (phase !== 'running' || mode !== 'exam') return;

    const triggerViolation = (reasonVi: string, reasonEn: string) => {
      if (finishedRef.current) return;
      const now = Date.now();
      // Debounce blur + visibilitychange + fullscreenchange firing together for one switch
      if (now - lastViolationRef.current < 900) return;
      lastViolationRef.current = now;

      const next = violationsRef.current + 1;
      violationsRef.current = next;
      setViolations(next);
      if (next >= 2) {
        finishExamRef.current({
          disqualified: true,
          violationsCount: next,
          reason:
            sessionLang === 'vi'
              ? `Hủy bài do vi phạm quy chế lần 2/2 (${reasonVi}).`
              : `Exam cancelled after 2nd violation (${reasonEn}).`,
        });
      } else {
        setWarningReason(sessionLang === 'vi' ? reasonVi : reasonEn);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        triggerViolation('Chuyển tab / ẩn trình duyệt', 'Switched tab / hid browser');
      }
    };
    const onBlur = () => {
      triggerViolation('Rời khỏi cửa sổ thi', 'Left exam window');
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && !finishedRef.current) {
        triggerViolation('Thoát chế độ toàn màn hình', 'Exited fullscreen mode');
      }
    };
    const blockAction = (e: Event) => {
      e.preventDefault();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'u', 's', 'p', 'a'].includes(k)) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(k))
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('contextmenu', blockAction);
    document.addEventListener('copy', blockAction);
    document.addEventListener('cut', blockAction);
    document.addEventListener('paste', blockAction);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('contextmenu', blockAction);
      document.removeEventListener('copy', blockAction);
      document.removeEventListener('cut', blockAction);
      document.removeEventListener('paste', blockAction);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [phase, mode, sessionLang]);

  const enterFullscreenSafe = () => {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      }
    } catch {
      // Ignore if browser disallows fullscreen
    }
  };

  const exitFullscreenSafe = () => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore
    }
  };

  const startExam = () => {
    const seed = `${activeSet.id}-${Date.now()}`;
    const ordered = activeSet.pickQuestions(QUESTION_BANK, seed, mode === 'exam');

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

    finishedRef.current = false;
    violationsRef.current = 0;
    lastViolationRef.current = Date.now() + 1200; // grace period while entering fullscreen
    setViolations(0);
    setWarningReason(null);
    setConfirmSubmitOpen(false);
    setConfirmExitOpen(false);
    setSavedAttemptNotice(null);
    setSessionSeed(seed);
    setSessionLang(activeSet.defaultLang && mode === 'exam' ? activeSet.defaultLang : lang);
    setQuestions(ordered);
    setAnswers(initialAnswers);
    setCurrentIdx(0);
    setSelectedMatchPrompt(null);
    setShowHint(false);
    setElapsedSeconds(0);
    setSecondsLeft(activeSet.durationMinutes * 60);
    setReviewFilter('all');
    setAttempt(null);
    setPhase('running');
    if (mode === 'exam') {
      enterFullscreenSafe();
    }
  };

  const openSavedAttempt = (saved: ExamAttempt) => {
    const requestedIds = saved.questionIds ?? [];
    const reconstructed = requestedIds
      .map((id) => QUESTION_BANK.find((q) => q.id === id))
      .filter((q): q is ExamQuestion => Boolean(q));
    if (reconstructed.length === 0) {
      setSavedAttemptNotice(
        lang === 'vi'
          ? 'Không tìm thấy dữ liệu câu hỏi gốc cho lượt thi này (ngân hàng đề có thể đã được cập nhật).'
          : 'Original questions for this saved attempt could not be found (the question bank may have been updated).'
      );
      return;
    }
    if (reconstructed.length < requestedIds.length) {
      setSavedAttemptNotice(
        lang === 'vi'
          ? `Lưu ý: chỉ khôi phục được ${reconstructed.length}/${requestedIds.length} câu hỏi từ lượt thi này do ngân hàng đề đã thay đổi.`
          : `Note: only ${reconstructed.length}/${requestedIds.length} questions from this attempt could be restored because some items changed in the bank.`
      );
    } else {
      setSavedAttemptNotice(null);
    }
    setQuestions(reconstructed);
    setAnswers(saved.answers ?? {});
    setAttempt(saved);
    setReviewFilter('wrong');
    setPhase('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const finishExam = (opts?: { disqualified?: boolean; violationsCount?: number; reason?: string }) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setWarningReason(null);
    setConfirmSubmitOpen(false);
    setConfirmExitOpen(false);
    exitFullscreenSafe();

    const disqualified = Boolean(opts?.disqualified);
    const trackDomains = DOMAINS.filter((d) => d.track === track);
    let rawTotal = 0;

    const domainScores = trackDomains.map((d) => {
      const qs = questions.filter((q) => q.domainId === d.id);
      const earned = disqualified ? 0 : qs.reduce((acc, q) => acc + scoreQuestion(q, answers[q.id]), 0);
      rawTotal += earned;
      return {
        domainId: d.id,
        correct: Math.round(earned * 100) / 100,
        total: qs.length,
        percent: qs.length ? Math.round((earned / qs.length) * 100) : 0,
      };
    });

    const scoreOutOf1000 = disqualified
      ? 0
      : questions.length
        ? Math.round((rawTotal / questions.length) * 1000)
        : 0;
    const passed = !disqualified && scoreOutOf1000 >= 700;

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
      correctCount: disqualified ? 0 : Math.round(rawTotal * 10) / 10,
      totalQuestions: questions.length,
      passed,
      durationSeconds: elapsedSeconds,
      completedAt: new Date().toISOString(),
      domainScores,
      answers,
      questionIds: questions.map((q) => q.id),
      violations: opts?.violationsCount ?? violations,
      disqualified,
      disqualifiedReason: opts?.reason,
    };

    onAttemptSaved(newAttempt);
    setAttempt(newAttempt);
    setPhase('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (passed) {
      import('canvas-confetti')
        .then(({ default: confetti }) => {
          confetti({
            particleCount: 95,
            spread: 72,
            origin: { y: 0.62 },
            disableForReducedMotion: true,
            colors: ['#E5A931', '#D25A43', '#24646B', '#5B7E62', '#FBF7F0'],
          });
        })
        .catch(() => {});
    }
  };
  finishExamRef.current = finishExam;

  const currentQuestion = questions[currentIdx];
  const displayOptions = useMemo(() => {
    if (!currentQuestion?.options) return [];
    return deterministicShuffle(currentQuestion.options, `${sessionSeed}-${currentQuestion.id}`);
  }, [currentQuestion, sessionSeed]);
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
    return deterministicShuffle(
      currentQuestion.matchPairs,
      `${sessionSeed}-${currentQuestion.id}-targets`
    );
  }, [currentQuestion, sessionSeed]);

  const answeredCount = questions.filter((q) => isQuestionAnswered(q, answers[q.id])).length;
  const unansweredRunningCount = questions.length - answeredCount;
  const flaggedCount = questions.filter((q) => answers[q.id]?.flagged).length;

  const requestFinishExam = () => {
    if (unansweredRunningCount > 0) {
      setConfirmSubmitOpen(true);
      return;
    }
    finishExam();
  };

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
    updateCurrentAnswer({ orderedIds: arrayMove(list, oldIndex, newIndex), touched: true });
  };

  const moveOrderStep = (index: number, dir: -1 | 1) => {
    const list = [...(currentAnswer.orderedIds ?? [])];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    updateCurrentAnswer({ orderedIds: list, touched: true });
  };

  // ==================== LOBBY ====================
  if (phase === 'lobby') {
    const genaiSets = EXAM_SETS.filter((s) => s.track === 'genai');
    const itsSets = EXAM_SETS.filter((s) => s.track === 'ai-its');
    const genaiBankCount = QUESTION_BANK.filter((q) => q.track === 'genai').length;
    const itsBankCount = QUESTION_BANK.filter((q) => q.track === 'ai-its').length;
    const rangeOf = (sets: ExamSetDefinition[]) => ({
      minQ: Math.min(...sets.map((s) => s.questionCount)),
      maxQ: Math.max(...sets.map((s) => s.questionCount)),
      minM: Math.min(...sets.map((s) => s.durationMinutes)),
      maxM: Math.max(...sets.map((s) => s.durationMinutes)),
    });
    const genaiRange = rangeOf(genaiSets);
    const itsRange = rangeOf(itsSets);
    return (
      <section className="felt-surface-cream min-h-[calc(100vh-72px)] py-10 lg:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-cream-light rounded-[28px] p-6 sm:p-8 shadow-felt stitched-card">
            <div className="space-y-2.5 max-w-xl">
              <StitchedBadge bg="bg-terracotta-dark" text="text-cream-light" tilt="-rotate-1">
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
              alt={lang === 'vi' ? 'LAI Robot vải nỉ' : 'Felt LAI Robot mascot'}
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
                      ? `Ngân hàng ${genaiBankCount} câu (4 miền + tình huống sáng tạo): ${genaiSets.length} bộ đề — Vòng trường 40 câu, Vòng loại Song ngữ 30 câu, Tình huống 20 câu, Chuyên đề Prompting, An toàn & Khởi động nhanh.`
                      : `${genaiBankCount} questions across 4 domains + creative scenarios: ${genaiSets.length} curated sets including 40q Blueprint, Bilingual Qualifier, Scenarios, Drills & Quick Mix.`,
                  time:
                    lang === 'vi'
                      ? `Từ ${genaiRange.minQ}–${genaiRange.maxQ} câu · ${genaiRange.minM}–${genaiRange.maxM} phút`
                      : `${genaiRange.minQ}–${genaiRange.maxQ}q · ${genaiRange.minM}–${genaiRange.maxM} mins`,
                  accent: 'bg-stage text-cream-light',
                },
                {
                  id: 'ai-its' as TrackId,
                  badge: lang === 'vi' ? 'VCK Quốc gia · Phần 1' : 'Finals · Part 1',
                  title: 'AI – IT Specialist (ITS-307)',
                  desc:
                    lang === 'vi'
                      ? `Ngân hàng ${itsBankCount} câu ITS-307 (6 miền): ${itsSets.length} bộ đề — Đề chuẩn 40 câu & Chuyên đề Leakage/F1/RMSE/Drift/Model Inversion.`
                      : `${itsBankCount} ITS-307 questions across 6 domains: ${itsSets.length} curated sets — 40q Full Finals Exam & Leakage/F1/RMSE/Drift/Inversion Drill.`,
                  time:
                    lang === 'vi'
                      ? `Từ ${itsRange.minQ}–${itsRange.maxQ} câu · ${itsRange.minM}–${itsRange.maxM} phút`
                      : `${itsRange.minQ}–${itsRange.maxQ}q · ${itsRange.minM}–${itsRange.maxM} mins`,
                  accent: 'bg-denim text-cream-light',
                },
              ]
            ).map((t) => {
              const selected = track === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setTrack(t.id);
                    setSelectedSetId(t.id === 'ai-its' ? 'its-finals-1' : 'genai-school-1');
                  }}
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
                  <div className={`mt-4 inline-flex items-center gap-1.5 text-xs font-bold ${selected ? 'text-mustard' : 'text-terracotta-dark'}`}>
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
                type="button"
                aria-pressed={mode === 'practice'}
                onClick={() => setMode('practice')}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  mode === 'practice'
                    ? 'bg-sage-soft border-sage shadow-felt-sm'
                    : 'bg-cream/60 border-cream-edge hover:bg-cream'
                }`}
              >
                <div className="font-bold text-espresso flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sage-dark" />
                  {lang === 'vi' ? 'Chế độ Luyện tập' : 'Practice Mode'}
                </div>
                <p className="text-xs text-espresso-muted mt-1 leading-relaxed">
                  {lang === 'vi'
                    ? 'Không giới hạn thời gian, được xem giải thích tức thì và tự do chuyển đổi ngôn ngữ.'
                    : 'No countdown, instant explanations/hints, and freely toggle VI/EN.'}
                </p>
              </button>

              <button
                type="button"
                aria-pressed={mode === 'exam'}
                onClick={() => setMode('exam')}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  mode === 'exam'
                    ? 'bg-terracotta-soft border-terracotta shadow-felt-sm'
                    : 'bg-cream/60 border-cream-edge hover:bg-cream'
                }`}
              >
                <div className="font-bold text-espresso flex items-center gap-2">
                  <Lock className="w-4 h-4 text-terracotta-dark" />
                  {lang === 'vi' ? 'Chế độ Thi thật (Khóa ngôn ngữ)' : 'Exam Simulation (Language Locked)'}
                </div>
                <p className="text-xs text-espresso-muted mt-1 leading-relaxed">
                  {lang === 'vi'
                    ? 'Xáo trộn câu hỏi, bấm giờ nghiêm ngặt và khóa ngôn ngữ Việt/Anh đúng như quy chế!'
                    : 'Shuffled questions, countdown timer, and VI/EN lock matching official rules!'}
                </p>
              </button>
            </div>

            {/* Step 1B: Creative Exam Sets Grid */}
            <div className="space-y-3 pt-2 border-t border-dashed border-espresso/15">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-espresso-muted">
                  {lang === 'vi'
                    ? `Chọn bộ đề thi thử (${EXAM_SETS.length} bộ · ${QUESTION_BANK.length} câu gốc)`
                    : `Pick an Exam Set (${EXAM_SETS.length} sets · ${QUESTION_BANK.length} questions)`}
                </span>
                <span className="text-[11px] font-semibold text-espresso-muted">
                  {lang === 'vi'
                    ? 'Chấm thành phần minh bạch: M2 đúng 1/2 (không sai) = 0,5 · M3 = (Đúng−Sai)/3 · Đạt ≥700/1000'
                    : 'Partial credit: M2 (1 right, 0 wrong)=0.5 · M3=(right−wrong)/3 · Pass ≥700/1000'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {EXAM_SETS.map((es) => {
                  const selected = activeSet.id === es.id;
                  return (
                    <button
                      key={es.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setSelectedSetId(es.id);
                        setTrack(es.track);
                      }}
                      className={`text-left rounded-2xl p-4 border-2 transition-all flex flex-col justify-between gap-2 ${
                        selected
                          ? `${es.accent} border-mustard shadow-felt -translate-y-0.5`
                          : 'bg-cream/70 text-espresso border-cream-edge hover:bg-cream'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              selected
                                ? 'bg-espresso/20 text-inherit border border-current/20'
                                : 'bg-cream-warm text-espresso-muted'
                            }`}
                          >
                            {es.badge[lang]}
                          </span>
                          <span className="text-[10px] font-mono font-extrabold opacity-85 whitespace-nowrap">
                            {lang === 'vi'
                              ? `${es.questionCount} câu · ${es.durationMinutes}p`
                              : `${es.questionCount}q · ${es.durationMinutes}m`}
                          </span>
                        </div>
                        <div className="font-display font-bold text-sm sm:text-[15px] leading-snug">
                          {es.title[lang]}
                        </div>
                        <p className={`text-[11px] leading-relaxed ${selected ? 'opacity-90' : 'text-espresso-muted'}`}>
                          {es.subtitle[lang]}
                        </p>
                      </div>
                      {es.defaultLang === 'en' && (
                        <span className="self-start text-[10px] font-bold px-2 py-0.5 rounded bg-mustard text-espresso">
                          {lang === 'vi' ? 'Mở đề bằng English (khi Thi)' : 'Launches in English (Exam)'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-dashed border-espresso/15">
              <div>
                <label htmlFor="exam-student-name" className="block text-xs font-bold text-espresso-muted mb-1.5">
                  {lang === 'vi' ? 'Họ tên (in lên chứng nhận thử)' : 'Full Name (for certificate)'}
                </label>
                <input
                  id="exam-student-name"
                  maxLength={120}
                  value={studentName}
                  disabled={Boolean(profile?.locked)}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder={lang === 'vi' ? 'VD: Nguyễn Minh Anh' : 'e.g. Nguyen Minh Anh'}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/70 border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage disabled:bg-cream-warm disabled:text-espresso-muted disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label htmlFor="exam-student-class" className="block text-xs font-bold text-espresso-muted mb-1.5">
                  {lang === 'vi' ? 'Lớp' : 'Class'}
                </label>
                <input
                  id="exam-student-class"
                  maxLength={50}
                  value={className}
                  disabled={Boolean(profile?.locked && profile?.className)}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder={lang === 'vi' ? 'VD: 11A1' : 'e.g. 11A1'}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/70 border border-cream-edge text-sm focus:outline-none focus:ring-2 focus:ring-stage disabled:bg-cream-warm disabled:text-espresso-muted disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label htmlFor="exam-student-school" className="block text-xs font-bold text-espresso-muted mb-1.5">
                  {lang === 'vi' ? 'Trường THPT' : 'High School'}
                </label>
                <input
                  id="exam-student-school"
                  maxLength={200}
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
                {(() => {
                  const launchLang =
                    mode === 'exam' && activeSet.defaultLang ? activeSet.defaultLang : lang;
                  return lang === 'vi'
                    ? `Ngôn ngữ bài thi sẽ mở bằng: ${launchLang === 'en' ? 'English' : 'Tiếng Việt'}`
                    : `Exam will launch in: ${launchLang === 'en' ? 'English' : 'Vietnamese'}`;
                })()}
              </div>
              <button
                onClick={startExam}
                className="felt-btn inline-flex items-center gap-2.5 px-8 py-4 bg-terracotta-dark hover:bg-terracotta text-cream-light font-extrabold text-base -rotate-1"
              >
                <WoodenButton size={19} color="#E5A931" threadColor="#2B231D" />
                {mode === 'exam'
                  ? lang === 'vi'
                    ? 'Vào phòng thi thật (Khóa tab)'
                    : 'Enter Proctored Exam'
                  : lang === 'vi'
                    ? 'Bắt đầu luyện tập'
                    : 'Begin Practice'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            {mode === 'exam' && (
              <div className="rounded-2xl bg-terracotta-soft border-2 border-dashed border-terracotta p-4 text-xs sm:text-sm text-terracotta-dark font-semibold flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  {lang === 'vi'
                    ? 'Quy chế phòng thi thử thật: Bật toàn màn hình, khóa chuột phải/copy/paste, khóa chuyển tab. Lần 1 rời phòng thi sẽ CẢNH CÁO; lần 2 tự động HỦY BÀI (0/1000 điểm) và ghi biên bản về Quản trị viên!'
                    : 'Proctoring rules: Fullscreen enforced, copy/paste/right-click disabled, tab switching monitored. 1st violation = warning; 2nd violation = automatic 0/1000 cancellation recorded to Admin!'}
                </div>
              </div>
            )}
          </div>

          {/* Official Study Materials collected from Certiport & AI or Behind */}
          <div className="bg-cream-light rounded-[26px] p-6 sm:p-7 shadow-felt stitched-card space-y-4">
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-terracotta" />
              <h2 className="font-display font-bold text-xl text-espresso">
                {lang === 'vi' ? 'Tài liệu ôn thi chính thức (đã tổng hợp)' : 'Collected Official Study Materials'}
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
              <div className="rounded-2xl bg-cream/80 border border-dashed border-cream-edge p-4 space-y-1.5">
                <div className="font-extrabold text-stage">Gen AI Foundations (V1 &amp; V2)</div>
                <p className="text-espresso-muted leading-relaxed">
                  {lang === 'vi'
                    ? '4 miền: Mô hình LLM/Diffusion & Data Cutoff · Basic Prompting · Prompt Refinement lặp · Đạo đức, bản quyền, PII & AI đa phương thức.'
                    : '4 domains: LLM/Diffusion models & Data Cutoff · Basic Prompting · Iterative Prompt Refinement · Ethics, copyright, PII & multimodal AI.'}
                </p>
              </div>
              <div className="rounded-2xl bg-cream/80 border border-dashed border-cream-edge p-4 space-y-1.5">
                <div className="font-extrabold text-stage">AI – IT Specialist (ITS-307)</div>
                <p className="text-espresso-muted leading-relaxed">
                  {lang === 'vi'
                    ? '6 miền mới 2026: Phân tích khả thi · Thu thập/biến đổi dữ liệu · Feature Engineering · Mô hình/NLP · Confusion Matrix · CI/CD & Drift.'
                    : '6 domains (2026): Feasibility analysis · Data collection & transformation · Feature Engineering · Models/NLP · Confusion Matrix · CI/CD & Drift.'}
                </p>
              </div>
              <a
                href="https://aiorbehind.vn/"
                target="_blank"
                rel="noreferrer"
                className="rounded-2xl bg-stage text-cream-light p-4 flex flex-col justify-between gap-2 hover:opacity-95 transition-opacity"
              >
                <div className="font-extrabold text-mustard flex items-center justify-between">
                  <span>aiorbehind.vn</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
                <p className="text-cream-light/85 leading-relaxed">
                  {lang === 'vi'
                    ? 'Trang tài liệu & đề tham khảo chính thức của BTC Viettel × IIG Việt Nam.'
                    : 'Official study guides & sample exams from organizers Viettel × IIG Vietnam.'}
                </p>
              </a>
            </div>
          </div>

          {savedAttemptNotice && (
            <div
              role="status"
              className="rounded-2xl bg-mustard-soft border-2 border-dashed border-mustard p-4 text-xs sm:text-sm text-espresso font-semibold flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-mustard-ink shrink-0 mt-0.5" />
                <span>{savedAttemptNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setSavedAttemptNotice(null)}
                aria-label={lang === 'vi' ? 'Đóng thông báo' : 'Dismiss notice'}
                className="p-1 rounded-lg hover:bg-mustard/40 text-espresso shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Recorded Results Leaderboard */}
          {attempts.length > 0 && (
            <div className="bg-cream-light rounded-[26px] p-6 sm:p-7 shadow-felt stitched-card space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-xl text-espresso flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-mustard-ink" />
                  {lang === 'vi' ? 'Kết quả thi thử đã ghi nhận' : 'Recorded Mock Exam Results'}
                </h2>
                <span className="text-xs font-bold text-espresso-muted">
                  {lang === 'vi'
                    ? `${attempts.length} lượt`
                    : `${attempts.length} ${attempts.length === 1 ? 'attempt' : 'attempts'}`}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[520px]">
                  <thead>
                    <tr className="border-b-2 border-dashed border-espresso/15 text-[11px] uppercase text-espresso-muted">
                      <th className="py-2 pr-3">{lang === 'vi' ? 'Thí sinh' : 'Student'}</th>
                      <th className="py-2 px-3">{lang === 'vi' ? 'Khóa / Lớp' : 'Cohort / Class'}</th>
                      <th className="py-2 px-3">{lang === 'vi' ? 'Đề thi' : 'Exam'}</th>
                      <th className="py-2 px-3">{lang === 'vi' ? 'Điểm' : 'Score'}</th>
                      <th className="py-2 px-3 text-right">{lang === 'vi' ? 'Trạng thái' : 'Status'}</th>
                      <th className="py-2 pl-3 text-right">{lang === 'vi' ? 'Phân tích' : 'Review'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dashed divide-espresso/10">
                    {attempts.slice(0, 15).map((a) => (
                      <tr key={a.id} className="hover:bg-cream/60">
                        <td className="py-2.5 pr-3 font-bold text-espresso">{a.studentName}</td>
                        <td className="py-2.5 px-3 text-espresso-muted">
                          {a.cohort ? `${a.cohort} · ` : ''}{a.className}
                        </td>
                        <td className="py-2.5 px-3 uppercase font-bold text-stage text-xs">
                          {a.track} · {a.totalQuestions} {lang === 'vi' ? 'câu' : 'q'}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-extrabold text-espresso">{a.scoreOutOf1000}/1000</td>
                        <td className="py-2.5 px-3 text-right">
                          {a.disqualified ? (
                            <span className="px-2 py-0.5 rounded-full bg-terracotta-dark text-cream-light text-[10px] font-extrabold">
                              {lang === 'vi'
                                ? `BỊ HỦY (${a.violations ?? 2}/2)`
                                : `CANCELLED (${a.violations ?? 2}/2)`}
                            </span>
                          ) : a.passed ? (
                            <span className="px-2 py-0.5 rounded-full bg-sage-soft text-sage-dark text-[10px] font-extrabold">
                              {lang === 'vi' ? 'ĐẠT ≥700' : 'PASS ≥700'}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-mustard-soft text-espresso text-[10px] font-bold">
                              {lang === 'vi' ? 'Chưa đạt' : 'Below 700'}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => openSavedAttempt(a)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cream-warm hover:bg-mustard/60 text-stage text-[11px] font-extrabold whitespace-nowrap transition-colors"
                          >
                            {lang === 'vi' ? 'Xem lỗi sai' : 'Mistakes'}
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // ==================== RESULT VIEW ====================
  if (phase === 'result' && attempt) {
    const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
    const analyzed = questions.map((q, idx) => {
      const userAnswer = attempt.answers?.[q.id];
      return {
        q,
        idx,
        userAnswer,
        analysis: analyzeQuestionMistake(q, userAnswer),
      };
    });
    const mistakeItems = analyzed.filter((item) => item.analysis.status !== 'correct');
    const wrongCount = analyzed.filter((item) => item.analysis.status === 'wrong').length;
    const partialCount = analyzed.filter((item) => item.analysis.status === 'partial').length;
    const unansweredCount = analyzed.filter((item) => item.analysis.status === 'unanswered').length;
    const reviewItems = reviewFilter === 'wrong' ? mistakeItems : analyzed;

    const baseDate = new Date(attempt.completedAt);
    const fmtOffset = (days: number) => {
      const d = new Date(baseDate.getTime() + days * 86400000);
      return d.toLocaleDateString(locale);
    };
    const reviewSchedule = `${fmtOffset(1)} · ${fmtOffset(3)} · ${fmtOffset(7)}`;

    const trapCounts: Record<string, number> = {};
    mistakeItems.forEach(({ q }) => {
      if (q.trapType) {
        const key = q.trapType[lang];
        trapCounts[key] = (trapCounts[key] || 0) + 1;
      }
    });
    const topTraps = Object.entries(trapCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

    const summarizeAnswer = (q: ExamQuestion, ans?: UserAnswer, showCorrect = false): string => {
      const clip = (s: string, n = 48) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
      if (q.type === 'single' || q.type === 'visual' || q.type === 'multi') {
        const ids = showCorrect ? q.correctIds ?? [] : ans?.selectedIds ?? [];
        if (ids.length === 0) return lang === 'vi' ? '(Bỏ trống)' : '(Blank)';
        return ids
          .map((id) => {
            const opt = q.options?.find((o) => o.id === id);
            return opt ? clip(stripRichText(opt.text[lang]), 42) : id;
          })
          .join(' · ');
      }
      if (q.type === 'true_false') {
        const stmts = q.statements ?? [];
        const tLabel = lang === 'vi' ? 'Đ' : 'T';
        const fLabel = lang === 'vi' ? 'S' : 'F';
        return stmts
          .map((s, i) => {
            const v = showCorrect ? s.correct : ans?.trueFalseMap?.[s.id];
            const txt = typeof v === 'boolean' ? (v ? tLabel : fLabel) : '—';
            return `${i + 1}:${txt}`;
          })
          .join(' | ');
      }
      if (q.type === 'match') {
        const pairs = q.matchPairs ?? [];
        return pairs
          .map((p, i) => {
            const chosenId = showCorrect ? p.id : ans?.matchMap?.[p.id];
            const chosenPair = chosenId ? pairs.find((x) => x.id === chosenId) : null;
            return `${i + 1}→${chosenPair ? clip(stripRichText(chosenPair.target[lang]), 24) : '—'}`;
          })
          .join(' ; ');
      }
      if (q.type === 'order') {
        const steps = q.orderedSteps ?? [];
        const ids = showCorrect ? steps.map((s) => s.id) : ans?.touched ? ans?.orderedIds ?? [] : [];
        if (ids.length === 0) return lang === 'vi' ? '(Chưa sắp xếp)' : '(Unordered)';
        return ids
          .map((id) => {
            const pos = steps.findIndex((s) => s.id === id);
            return pos >= 0 ? `#${pos + 1}` : '?';
          })
          .join(' → ');
      }
      return '';
    };

    const handleExportMistakes = () => {
      exportMistakeNotebookCsv(
        attempt.studentName,
        attempt.id,
        mistakeItems.map(({ q, idx, userAnswer, analysis }, i) => {
          const dom = DOMAINS.find((d) => d.id === q.domainId);
          return {
            index: i + 1,
            questionId: `${q.id} (${lang === 'vi' ? 'Câu' : 'Q'} ${idx + 1})`,
            domain: dom ? dom.shortTitle[lang] : q.domainId,
            type: QUESTION_TYPE_LABEL[q.type][lang],
            prompt: stripRichText(q.prompt[lang]),
            status:
              analysis.status === 'unanswered'
                ? lang === 'vi'
                  ? 'Bỏ trống'
                  : 'Unanswered'
                : analysis.status === 'partial'
                  ? lang === 'vi'
                    ? `Đúng một phần (${Math.round(analysis.earned * 100)}%)`
                    : `Partial (${Math.round(analysis.earned * 100)}%)`
                  : lang === 'vi'
                    ? 'Sai'
                    : 'Wrong',
            yourAnswer: summarizeAnswer(q, userAnswer, false),
            correctAnswer: summarizeAnswer(q, userAnswer, true),
            trap: q.trapType ? stripRichText(q.trapType[lang]) : '',
            concept: q.concept ? stripRichText(q.concept[lang]) : '',
            nextCue: q.nextCue ? stripRichText(q.nextCue[lang]) : '',
            reviewSchedule,
          };
        }),
        lang
      );
    };

    return (
      <section className="felt-surface-cream min-h-[calc(100vh-72px)] py-10 lg:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {savedAttemptNotice && (
            <div
              role="status"
              className="rounded-2xl bg-mustard-soft border-2 border-dashed border-mustard p-4 text-xs sm:text-sm text-espresso font-semibold flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-mustard-ink shrink-0 mt-0.5" />
                <span>{savedAttemptNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setSavedAttemptNotice(null)}
                aria-label={lang === 'vi' ? 'Đóng thông báo' : 'Dismiss notice'}
                className="p-1 rounded-lg hover:bg-mustard/40 text-espresso shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Score Hero */}
          <div className={`relative rounded-[28px] p-6 sm:p-10 shadow-felt-deep stitched-card-light ${attempt.passed ? 'bg-stage text-cream-light' : 'bg-terracotta-dark text-cream-light'}`}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-8 space-y-3">
                <StitchedBadge
                  bg={attempt.disqualified ? 'bg-espresso' : attempt.passed ? 'bg-mustard' : 'bg-cream-light'}
                  text={attempt.disqualified ? 'text-mustard' : 'text-espresso'}
                  tilt="-rotate-1"
                >
                  {attempt.disqualified ? (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5" />
                      {lang === 'vi' ? 'BÀI THI ĐÃ BỊ HỦY DO VI PHẠM (2/2)' : 'EXAM CANCELLED · VIOLATION (2/2)'}
                    </>
                  ) : attempt.passed ? (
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
                  {attempt.disqualified
                    ? attempt.disqualifiedReason ||
                      (lang === 'vi'
                        ? 'Phát hiện chuyển tab / rời phòng thi 2 lần. Kết quả 0 điểm đã được ghi vào hệ thống.'
                        : 'Detected leaving the exam room twice. 0 score has been recorded.')
                    : lang === 'vi'
                      ? `Hoàn thành ${attempt.correctCount}/${attempt.totalQuestions} câu quy đổi trong ${formatTime(attempt.durationSeconds)}.`
                      : `Scored ${attempt.correctCount}/${attempt.totalQuestions} weighted items in ${formatTime(attempt.durationSeconds)}.`}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={() => {
                      setPhase('lobby');
                      setAttempt(null);
                      setSavedAttemptNotice(null);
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
                  alt={
                    lang === 'vi'
                      ? attempt.passed
                        ? 'Cúp chiến thắng bài thi thử'
                        : 'LAI Robot động viên ôn tập thêm'
                      : attempt.passed
                        ? 'Mock exam winner trophy'
                        : 'LAI Robot encouraging more practice'
                  }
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
                    alt={lang === 'vi' ? 'Con dấu cú nỉ' : 'Felt owl seal'}
                    className="w-20 h-20 rounded-full object-cover border-4 border-mustard shadow-felt-sm"
                  />
                  <div className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta-dark">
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
                    <strong className="text-terracotta-dark">{attempt.scoreOutOf1000}/1000</strong>.
                  </p>
                  <div className="pt-2 flex items-center gap-4 text-xs text-espresso-muted">
                    <span>ID: {attempt.id}</span>
                    <span>·</span>
                    <span>{new Date(attempt.completedAt).toLocaleDateString(locale)}</span>
                  </div>
                  <div className="text-[10px] text-espresso-muted italic pt-1">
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

          {/* Sổ lỗi (Mistake Notebook Summary) */}
          <div className="bg-cream-light rounded-[26px] p-6 sm:p-8 shadow-felt stitched-card space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-2xl text-espresso flex items-center gap-2">
                  <AlertTriangle className="w-6 h-6 text-terracotta" />
                  {lang === 'vi' ? 'Sổ lỗi & chẩn đoán điểm yếu' : 'Mistake Notebook & Weak-Spot Diagnosis'}
                </h2>
                <p className="text-xs text-espresso-muted mt-1">
                  {lang === 'vi'
                    ? `Lịch ôn lại gợi ý (+1 / +3 / +7 ngày): ${reviewSchedule}`
                    : `Suggested spaced review (+1 / +3 / +7 days): ${reviewSchedule}`}
                </p>
              </div>
              {mistakeItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportMistakes}
                  className="felt-btn inline-flex items-center gap-2 px-4 py-2.5 bg-stage text-cream-light text-xs font-extrabold"
                >
                  <Download className="w-4 h-4" />
                  {lang === 'vi' ? `Xuất Sổ lỗi CSV (${mistakeItems.length})` : `Export Mistake CSV (${mistakeItems.length})`}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-sage-soft border border-sage/30 p-3.5 text-center">
                <div className="font-display font-bold text-2xl text-sage-dark tabular-nums">
                  {analyzed.length - mistakeItems.length}
                </div>
                <div className="text-[11px] font-bold text-espresso-muted">
                  {lang === 'vi' ? 'Đúng hoàn toàn' : 'Fully Correct'}
                </div>
              </div>
              <div className="rounded-2xl bg-mustard-soft border border-mustard/40 p-3.5 text-center">
                <div className="font-display font-bold text-2xl text-mustard-ink tabular-nums">
                  {partialCount}
                </div>
                <div className="text-[11px] font-bold text-espresso-muted">
                  {lang === 'vi' ? 'Đúng một phần' : 'Partial Credit'}
                </div>
              </div>
              <div className="rounded-2xl bg-terracotta-soft border border-terracotta/40 p-3.5 text-center">
                <div className="font-display font-bold text-2xl text-terracotta-dark tabular-nums">
                  {wrongCount}
                </div>
                <div className="text-[11px] font-bold text-espresso-muted">
                  {lang === 'vi' ? 'Làm sai' : 'Wrong'}
                </div>
              </div>
              <div className="rounded-2xl bg-cream-warm border border-cream-edge p-3.5 text-center">
                <div className="font-display font-bold text-2xl text-espresso tabular-nums">
                  {unansweredCount}
                </div>
                <div className="text-[11px] font-bold text-espresso-muted">
                  {lang === 'vi' ? 'Bỏ trống' : 'Unanswered'}
                </div>
              </div>
            </div>

            {topTraps.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-espresso-muted">
                  {lang === 'vi' ? 'Các loại bẫy bạn hay vướng nhất:' : 'Top Traps Hit:'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {topTraps.map(([trap, cnt]) => (
                    <span
                      key={trap}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-terracotta-soft border border-terracotta/40 text-terracotta-dark text-xs font-bold"
                    >
                      <span>{trap}</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-terracotta-dark text-cream-light text-[10px]">
                        ×{cnt}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Review Explanations with Exact Mistake Diff */}
          <div className="bg-cream-light rounded-[26px] p-6 sm:p-8 shadow-felt stitched-card space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-2xl text-espresso">
                {lang === 'vi' ? 'Chỉ ra lỗi sai & đáp án chi tiết' : 'Detailed Mistake Breakdown'}
              </h2>
              <div className="flex bg-cream-warm p-1 rounded-full">
                {(['wrong', 'all'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={reviewFilter === f}
                    onClick={() => setReviewFilter(f)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                      reviewFilter === f ? 'bg-stage text-cream-light' : 'text-espresso-muted'
                    }`}
                  >
                    {f === 'all'
                      ? lang === 'vi'
                        ? `Tất cả (${analyzed.length})`
                        : `All (${analyzed.length})`
                      : lang === 'vi'
                      ? `Câu sai / cần ôn (${mistakeItems.length})`
                      : `Mistakes (${mistakeItems.length})`}
                  </button>
                ))}
              </div>
            </div>

            {reviewItems.length === 0 ? (
              <div className="rounded-2xl bg-sage-soft border-2 border-dashed border-sage p-6 text-center text-sm font-bold text-sage-dark">
                {lang === 'vi'
                  ? 'Xuất sắc! Bạn không mắc lỗi sai nào trong bài thi này.'
                  : 'Awesome! Zero mistakes in this attempt.'}
              </div>
            ) : (
              <div className="space-y-4">
                {reviewItems.map(({ q, idx, userAnswer, analysis }) => {
                  const earned = analysis.earned;
                  const full = analysis.status === 'correct';
                  const partial = analysis.status === 'partial';
                  const dom = DOMAINS.find((d) => d.id === q.domainId);
                  return (
                    <div
                      key={q.id}
                      className={`rounded-2xl p-5 border-2 ${
                        full
                          ? 'bg-sage-soft/50 border-sage/40'
                          : partial
                          ? 'bg-mustard-soft/55 border-mustard/55'
                          : 'bg-terracotta-soft/50 border-terracotta/45'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {full ? (
                          <CheckCircle2 className="w-5 h-5 text-sage-dark shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className={`w-5 h-5 shrink-0 mt-0.5 ${partial ? 'text-mustard-ink' : 'text-terracotta-dark'}`} />
                        )}
                        <div className="space-y-3 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                            <span className="px-2 py-0.5 rounded-full bg-espresso text-cream-light">
                              {lang === 'vi' ? `Câu ${idx + 1}` : `Q${idx + 1}`} · {q.id}
                            </span>
                            {dom && (
                              <span className="px-2 py-0.5 rounded-full bg-cream-light text-espresso border border-cream-edge">
                                {dom.shortTitle[lang]}
                              </span>
                            )}
                            <span
                              className="px-2 py-0.5 rounded-full text-cream-light"
                              style={{ backgroundColor: QUESTION_TYPE_LABEL[q.type].color }}
                            >
                              {QUESTION_TYPE_LABEL[q.type][lang]}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-extrabold ${
                                full
                                  ? 'bg-sage-dark text-cream-light'
                                  : partial
                                  ? 'bg-mustard text-espresso'
                                  : 'bg-terracotta-dark text-cream-light'
                              }`}
                            >
                              {analysis.status === 'unanswered'
                                ? lang === 'vi'
                                  ? 'Bỏ trống (0%)'
                                  : 'Unanswered (0%)'
                                : `${Math.round(earned * 100)}%`}
                            </span>
                            {q.trapType && !full && (
                              <span className="px-2 py-0.5 rounded-full bg-terracotta-soft text-terracotta-dark border border-terracotta/40">
                                ⚠ {q.trapType[lang]}
                              </span>
                            )}
                          </div>

                          <p className="font-semibold text-sm sm:text-[15px] text-espresso">{renderRichText(q.prompt[lang])}</p>

                          {/* Exact User vs Correct Summary Strip (uses option text, never mismatched shuffled letters) */}
                          {!full && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              <div className="rounded-xl bg-terracotta-soft/90 border border-terracotta/40 px-3 py-2 text-terracotta-dark font-bold">
                                {lang === 'vi' ? 'Bạn chọn: ' : 'Your answer: '}
                                <span className="font-medium">{summarizeAnswer(q, userAnswer, false)}</span>
                              </div>
                              <div className="rounded-xl bg-sage-soft/90 border border-sage/40 px-3 py-2 text-sage-dark font-bold">
                                {lang === 'vi' ? 'Đáp án đúng: ' : 'Correct answer: '}
                                <span className="font-medium">{summarizeAnswer(q, userAnswer, true)}</span>
                              </div>
                            </div>
                          )}

                          {/* Per-option diff for single/visual/multi */}
                          {(q.type === 'single' || q.type === 'visual' || q.type === 'multi') && q.options && (
                            <div className="space-y-1.5">
                              {q.options.map((opt) => {
                                const isCorrect = (q.correctIds ?? []).includes(opt.id);
                                const isPicked = (userAnswer?.selectedIds ?? []).includes(opt.id);
                                const isWrongPick = isPicked && !isCorrect;
                                const isMissed = !isPicked && isCorrect;
                                const rationale = q.optionRationales?.[opt.id]?.[lang];
                                return (
                                  <div
                                    key={opt.id}
                                    className={`rounded-xl px-3 py-2 text-xs border ${
                                      isCorrect && isPicked
                                        ? 'bg-sage-soft border-sage text-espresso'
                                        : isWrongPick
                                        ? 'bg-terracotta-soft border-terracotta text-terracotta-dark'
                                        : isMissed
                                        ? 'bg-mustard-soft border-mustard text-espresso'
                                        : 'bg-cream-light/70 border-espresso/10 text-espresso-muted'
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-semibold flex-1">{renderRichText(opt.text[lang])}</span>
                                      {isWrongPick && (
                                        <span className="px-1.5 py-0.5 rounded bg-terracotta-dark text-cream-light text-[10px] font-extrabold">
                                          {lang === 'vi' ? 'Chọn sai' : 'Wrong pick'}
                                        </span>
                                      )}
                                      {isMissed && (
                                        <span className="px-1.5 py-0.5 rounded bg-mustard text-espresso text-[10px] font-extrabold">
                                          {lang === 'vi' ? 'Bỏ sót' : 'Missed'}
                                        </span>
                                      )}
                                      {isCorrect && isPicked && (
                                        <span className="px-1.5 py-0.5 rounded bg-sage-dark text-cream-light text-[10px] font-extrabold">
                                          {lang === 'vi' ? 'Đúng' : 'Right'}
                                        </span>
                                      )}
                                    </div>
                                    {rationale && (
                                      <div className="mt-1 text-[11px] opacity-90 italic">
                                        → {renderRichText(rationale)}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Per-row diff for True/False */}
                          {q.type === 'true_false' && q.statements && (
                            <div className="space-y-1.5">
                              {q.statements.map((s, i) => {
                                const picked = userAnswer?.trueFalseMap?.[s.id];
                                const ok = picked === s.correct;
                                const trueLabel = lang === 'vi' ? 'Đúng' : 'True';
                                const falseLabel = lang === 'vi' ? 'Sai' : 'False';
                                return (
                                  <div
                                    key={s.id}
                                    className={`rounded-xl px-3 py-2 text-xs border flex flex-wrap items-center justify-between gap-2 ${
                                      ok ? 'bg-sage-soft border-sage/50' : 'bg-terracotta-soft border-terracotta/50'
                                    }`}
                                  >
                                    <span className="font-medium text-espresso flex-1">
                                      {i + 1}. {renderRichText(s.text[lang])}
                                    </span>
                                    <span className="text-[11px] font-extrabold whitespace-nowrap">
                                      {lang === 'vi' ? 'Bạn:' : 'You:'}{' '}
                                      {typeof picked === 'boolean' ? (picked ? trueLabel : falseLabel) : '—'} ·{' '}
                                      <span className="text-sage-dark">
                                        {lang === 'vi' ? 'Đúng:' : 'Key:'} {s.correct ? trueLabel : falseLabel}
                                      </span>
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Per-pair diff for Match */}
                          {q.type === 'match' && q.matchPairs && (
                            <div className="space-y-1.5">
                              {q.matchPairs.map((p) => {
                                const chosenId = userAnswer?.matchMap?.[p.id];
                                const chosenPair = q.matchPairs!.find((x) => x.id === chosenId);
                                const ok = chosenId === p.id;
                                return (
                                  <div
                                    key={p.id}
                                    className={`rounded-xl px-3 py-2 text-xs border space-y-0.5 ${
                                      ok ? 'bg-sage-soft border-sage/50' : 'bg-terracotta-soft border-terracotta/50'
                                    }`}
                                  >
                                    <div className="font-extrabold text-espresso">
                                      {renderRichText(p.prompt[lang])} {ok ? '✓' : '✗'}
                                    </div>
                                    {!ok && (
                                      <div className="text-terracotta-dark">
                                        {lang === 'vi' ? 'Bạn ghép: ' : 'You matched: '}
                                        {chosenPair
                                          ? renderRichText(chosenPair.target[lang])
                                          : lang === 'vi'
                                            ? '(Chưa ghép)'
                                            : '(Blank)'}
                                      </div>
                                    )}
                                    <div className="text-sage-dark font-semibold">
                                      {lang === 'vi' ? 'Đúng: ' : 'Correct: '}
                                      {renderRichText(p.target[lang])}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Per-step diff for Order */}
                          {q.type === 'order' && q.orderedSteps && (
                            <div className="space-y-1.5">
                              {q.orderedSteps.map((step, correctIdx) => {
                                const touched = Boolean(userAnswer?.touched);
                                const userIdx = touched ? (userAnswer?.orderedIds ?? []).indexOf(step.id) : -1;
                                const ok = touched && userIdx === correctIdx;
                                return (
                                  <div
                                    key={step.id}
                                    className={`rounded-xl px-3 py-2 text-xs border flex flex-wrap items-center justify-between gap-2 ${
                                      ok ? 'bg-sage-soft border-sage/50' : 'bg-terracotta-soft border-terracotta/50'
                                    }`}
                                  >
                                    <span className="font-medium text-espresso flex-1">
                                      <strong className="font-mono text-sage-dark mr-1.5">#{correctIdx + 1}</strong>
                                      {renderRichText(step.text[lang])}
                                    </span>
                                    {!ok && (
                                      <span className="px-2 py-0.5 rounded bg-terracotta-dark text-cream-light text-[10px] font-extrabold whitespace-nowrap">
                                        {userIdx >= 0
                                          ? lang === 'vi'
                                            ? `Bạn đặt #${userIdx + 1}`
                                            : `You placed #${userIdx + 1}`
                                          : lang === 'vi'
                                          ? 'Chưa đặt'
                                          : 'Unplaced'}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <p className="text-xs sm:text-sm text-espresso-muted bg-cream-light/85 rounded-xl p-3 border border-dashed border-espresso/15 leading-relaxed">
                            <strong className="text-stage">{lang === 'vi' ? 'Giải thích: ' : 'Explanation: '}</strong>
                            {renderRichText(q.explanation[lang])}
                          </p>

                          {(q.concept || q.nextCue) && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              {q.concept && (
                                <div className="rounded-xl bg-cream-light border border-cream-edge p-2.5 flex items-start gap-2">
                                  <BookOpen className="w-4 h-4 text-stage shrink-0 mt-0.5" />
                                  <div>
                                    <strong className="text-stage block text-[10px] uppercase">
                                      {lang === 'vi' ? 'Khái niệm cần nhớ' : 'Key Concept'}
                                    </strong>
                                    <span className="text-espresso font-medium">{renderRichText(q.concept[lang])}</span>
                                  </div>
                                </div>
                              )}
                              {q.nextCue && (
                                <div className="rounded-xl bg-mustard-soft/75 border border-mustard/60 p-2.5 flex items-start gap-2">
                                  <Lightbulb className="w-4 h-4 text-terracotta-dark shrink-0 mt-0.5" />
                                  <div>
                                    <strong className="text-terracotta-dark block text-[10px] uppercase">
                                      {lang === 'vi' ? 'Dấu hiệu nhận diện lần sau' : 'Next-Time Cue'}
                                    </strong>
                                    <span className="text-espresso font-medium">{renderRichText(q.nextCue[lang])}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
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
    <section
      className={`felt-surface-cream py-6 lg:py-10 ${
        mode === 'exam' ? 'fixed inset-0 z-50 overflow-y-auto select-none' : 'min-h-[calc(100vh-72px)]'
      }`}
    >
      {/* Strike 1 Warning Overlay Modal */}
      {warningReason && (
        <div
          ref={warningDialogRef}
          className="fixed inset-0 z-[70] bg-stage-deep/90 backdrop-blur-sm flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={warningTitleId}
          aria-describedby={warningDescId}
        >
          <div className="max-w-md w-full rounded-[28px] bg-cream-light p-6 sm:p-8 shadow-felt-deep border-4 border-terracotta text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-terracotta-dark text-cream-light flex items-center justify-center shadow-felt-sm">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="inline-block px-3 py-1 rounded-full bg-mustard text-espresso text-xs font-extrabold uppercase">
              {sessionLang === 'vi' ? 'CẢNH CÁO LẦN 1 / 2' : 'WARNING 1 / 2'}
            </div>
            <h2 id={warningTitleId} className="font-display font-bold text-2xl text-espresso">
              {sessionLang === 'vi' ? 'Phát hiện rời phòng thi!' : 'Exam Violation Detected!'}
            </h2>
            <p id={warningDescId} className="text-sm text-espresso-muted leading-relaxed">
              <strong className="text-terracotta-dark">{warningReason}.</strong>{' '}
              {sessionLang === 'vi'
                ? 'Nếu vi phạm thêm 1 lần nữa (chuyển tab, thu nhỏ cửa sổ hoặc thoát toàn màn hình), bài thi sẽ TỰ ĐỘNG BỊ HỦY và ghi 0/1000 điểm!'
                : 'One more violation (tab switch, blur, or exiting fullscreen) will AUTOMATICALLY CANCEL your exam with 0/1000!'}
            </p>
            <button
              ref={warningAckBtnRef}
              type="button"
              onClick={() => {
                setWarningReason(null);
                lastViolationRef.current = Date.now() + 900;
                enterFullscreenSafe();
              }}
              className="felt-btn w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 bg-terracotta-dark hover:bg-terracotta text-cream-light font-extrabold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stage"
            >
              <ShieldCheck className="w-4 h-4" />
              {sessionLang === 'vi'
                ? 'Tôi đã hiểu · Quay lại phòng thi'
                : 'Understood · Return to Exam'}
            </button>
          </div>
        </div>
      )}

      {/* Unanswered Submit Confirm Modal (replaces native window.confirm to prevent false proctoring blur strikes) */}
      <ConfirmModal
        open={confirmSubmitOpen}
        title={
          activeLang === 'vi'
            ? 'Nộp bài khi chưa trả lời hết?'
            : 'Submit with unanswered questions?'
        }
        description={
          activeLang === 'vi'
            ? `Bạn còn ${unansweredRunningCount} câu chưa trả lời. Vẫn muốn nộp bài và chấm điểm ngay?`
            : `You still have ${unansweredRunningCount} unanswered question(s). Submit and grade anyway?`
        }
        confirmLabel={activeLang === 'vi' ? 'Vẫn nộp bài' : 'Submit anyway'}
        cancelLabel={activeLang === 'vi' ? 'Quay lại làm tiếp' : 'Keep answering'}
        danger
        onConfirm={() => {
          setConfirmSubmitOpen(false);
          finishExam();
        }}
        onCancel={() => setConfirmSubmitOpen(false)}
      />

      <ConfirmModal
        open={confirmExitOpen}
        title={
          activeLang === 'vi'
            ? 'Thoát bài thi đang làm?'
            : 'Exit exam in progress?'
        }
        description={
          activeLang === 'vi'
            ? 'Mọi câu trả lời chưa nộp sẽ bị hủy và không được lưu điểm. Bạn có chắc muốn quay về chọn đề?'
            : 'Your unsubmitted answers will be discarded without saving. Are you sure you want to return to the lobby?'
        }
        confirmLabel={activeLang === 'vi' ? 'Thoát về chọn đề' : 'Exit to Lobby'}
        cancelLabel={activeLang === 'vi' ? 'Ở lại làm bài' : 'Stay in Exam'}
        danger
        onConfirm={() => {
          setConfirmExitOpen(false);
          setConfirmSubmitOpen(false);
          exitFullscreenSafe();
          setPhase('lobby');
        }}
        onCancel={() => setConfirmExitOpen(false)}
      />

      <div
        ref={examContentRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Main Question Card */}
        <div className="lg:col-span-8 space-y-5">
          {/* Exam Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-stage text-cream-light rounded-2xl px-5 py-3.5 shadow-felt-sm">
            <div className="flex items-center gap-3 text-sm font-bold">
              <span className="px-2.5 py-1 rounded-full bg-mustard text-espresso text-xs">
                {activeLang === 'vi' ? `Câu ${currentIdx + 1}/${questions.length}` : `Q ${currentIdx + 1}/${questions.length}`}
              </span>
              {mode === 'exam' && (
                <>
                  <span className="inline-flex items-center gap-1 text-xs text-cream-light/80">
                    <Lock className="w-3.5 h-3.5 text-mustard" />
                    {sessionLang.toUpperCase()}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                      violations > 0
                        ? 'bg-terracotta-dark text-cream-light'
                        : 'bg-sage-dark text-cream-light'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {activeLang === 'vi' ? `Vi phạm: ${violations}/2` : `Strikes: ${violations}/2`}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold tabular-nums ${
                  mode === 'exam' && secondsLeft < 180 ? 'bg-terracotta-dark text-cream-light animate-pulse' : 'bg-stage-deep text-mustard'
                }`}
              >
                <Clock className="w-4 h-4" />
                {mode === 'exam' ? formatTime(secondsLeft) : formatTime(elapsedSeconds)}
              </div>
              <button
                type="button"
                aria-pressed={Boolean(currentAnswer.flagged)}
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

            <h1 className="font-display font-bold text-xl sm:text-2xl text-espresso leading-snug">
              {renderRichText(currentQuestion.prompt[activeLang])}
            </h1>

            {/* === 1. SINGLE CHOICE === */}
            {currentQuestion.type === 'single' && (
              <div className="space-y-3">
                {displayOptions.map((opt, optIdx) => {
                  const chosen = currentAnswer.selectedIds?.[0] === opt.id;
                  const displayLetter = String.fromCharCode(65 + optIdx);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={chosen}
                      onClick={() => updateCurrentAnswer({ selectedIds: [opt.id] })}
                      className={`felt-option-card w-full text-left p-4 rounded-2xl border-2 flex items-start gap-3.5 transition-all ${
                        chosen
                          ? 'bg-mustard-soft border-mustard shadow-felt-sm -translate-y-0.5'
                          : 'bg-cream/40 border-cream-edge hover:bg-cream'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full font-bold text-xs flex items-center justify-center shrink-0 uppercase ${
                          chosen ? 'bg-terracotta-dark text-cream-light' : 'bg-cream-warm text-espresso-muted'
                        }`}
                      >
                        {displayLetter}
                      </span>
                      <span className="text-sm sm:text-[15px] text-espresso font-medium leading-relaxed pt-0.5">
                        {renderRichText(opt.text[activeLang])}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* === 2. MULTIPLE CHOICE === */}
            {currentQuestion.type === 'multi' && (
              <div className="space-y-3">
                {(() => {
                  const need = currentQuestion.selectCount ?? currentQuestion.correctIds?.length ?? 2;
                  const selCount = (currentAnswer.selectedIds ?? []).length;
                  const over = selCount > need;
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-hand font-bold">
                      <span className="text-terracotta-dark">
                        {activeLang === 'vi'
                          ? `Chọn đúng ${need} đáp án.`
                          : `Select EXACTLY ${need} options.`}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-mono text-[11px] ${
                          over
                            ? 'bg-terracotta-dark text-cream-light'
                            : selCount === need
                            ? 'bg-sage-dark text-cream-light'
                            : 'bg-cream-warm text-espresso-muted'
                        }`}
                      >
                        {selCount} / {need}
                      </span>
                    </div>
                  );
                })()}
                {displayOptions.map((opt) => {
                  const selected = currentAnswer.selectedIds ?? [];
                  const chosen = selected.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={chosen}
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
                            ? 'bg-sage-dark border-sage-dark text-cream-light'
                            : 'bg-cream-light border-espresso/25 text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                      <span className="text-sm sm:text-[15px] text-espresso font-medium leading-relaxed pt-0.5">
                        {renderRichText(opt.text[activeLang])}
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
                        {renderRichText(stmt.text[activeLang])}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {([true, false] as const).map((flag) => {
                          const active = val === flag;
                          return (
                            <button
                              key={String(flag)}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                updateCurrentAnswer({
                                  trueFalseMap: { ...(currentAnswer.trueFalseMap ?? {}), [stmt.id]: flag },
                                })
                              }
                              className={`px-4 py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                                active
                                  ? flag
                                    ? 'bg-sage-dark border-sage-dark text-cream-light shadow-felt-sm'
                                    : 'bg-terracotta-dark border-terracotta-dark text-cream-light shadow-felt-sm'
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
                            lang={activeLang}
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
                <p className="text-xs font-hand font-bold text-terracotta-dark">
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
                        <div
                          key={pair.id}
                          className={`relative rounded-2xl border-2 transition-all ${
                            isActive
                              ? 'bg-mustard-soft border-mustard shadow-felt-sm -translate-y-0.5'
                              : assignedTargetId
                              ? 'bg-sage-soft/75 border-sage/50'
                              : 'bg-cream/50 border-cream-edge hover:bg-cream'
                          }`}
                        >
                          <button
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => setSelectedMatchPrompt(isActive ? null : pair.id)}
                            className={`w-full text-left p-3.5 ${assignedTargetId ? 'pr-12' : ''} rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stage`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-espresso">
                                {idx + 1}. {renderRichText(pair.prompt[activeLang])}
                              </span>
                              {assignedTargetId && (
                                <span className="px-2 py-0.5 rounded-full bg-sage-dark text-cream-light text-[10px] font-bold shrink-0">
                                  ✓
                                </span>
                              )}
                            </div>
                            {assignedObj && (
                              <div className="text-xs text-espresso-muted mt-1.5 pt-1.5 border-t border-dashed border-sage/35">
                                → {renderRichText(assignedObj.target[activeLang])}
                              </div>
                            )}
                          </button>
                          {assignedTargetId && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextMap = { ...(currentAnswer.matchMap ?? {}) };
                                delete nextMap[pair.id];
                                updateCurrentAnswer({ matchMap: nextMap });
                                if (selectedMatchPrompt === pair.id) {
                                  setSelectedMatchPrompt(null);
                                }
                              }}
                              aria-label={
                                activeLang === 'vi'
                                  ? `Bỏ ghép mục ${idx + 1}`
                                  : `Unpair item ${idx + 1}`
                              }
                              className="absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center bg-cream-light border border-cream-edge text-espresso-muted hover:text-terracotta-dark hover:border-terracotta transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stage"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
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
                          aria-pressed={Boolean(usedByKey)}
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
                          {renderRichText(targetItem.target[activeLang])}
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
                {displayOptions.map((opt, optIdx) => {
                  const chosen = currentAnswer.selectedIds?.[0] === opt.id;
                  const displayLetter = String.fromCharCode(65 + optIdx);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={chosen}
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
                            chosen ? 'bg-terracotta-dark text-cream-light' : 'bg-cream-warm text-espresso-muted'
                          }`}
                        >
                          {displayLetter}
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-espresso leading-snug">
                          {renderRichText(opt.text[activeLang])}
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
                  aria-expanded={showHint}
                  onClick={() => setShowHint((v) => !v)}
                  className="text-xs font-bold text-stage hover:text-terracotta-dark underline underline-offset-4"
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
                    {renderRichText(currentQuestion.explanation[activeLang])}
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
                  onClick={requestFinishExam}
                  className="felt-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-terracotta-dark text-cream-light font-bold text-sm shadow-felt-btn-terracotta"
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
                const qAriaLabel =
                  activeLang === 'vi'
                    ? `Câu ${idx + 1} (${done ? 'đã trả lời' : 'chưa trả lời'}${flagged ? ', đã đánh dấu' : ''})`
                    : `Question ${idx + 1} (${done ? 'answered' : 'unanswered'}${flagged ? ', flagged' : ''})`;
                return (
                  <button
                    key={q.id}
                    type="button"
                    aria-label={qAriaLabel}
                    aria-current={active ? 'step' : undefined}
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
                      <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-mustard border border-espresso"
                      />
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
              onClick={requestFinishExam}
              className="felt-btn w-full py-3 rounded-2xl bg-terracotta-dark text-cream-light font-bold text-sm shadow-felt-btn-terracotta"
            >
              {activeLang === 'vi' ? 'Nộp bài ngay' : 'Finish & Submit'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (mode === 'exam') {
                  setConfirmExitOpen(true);
                  return;
                }
                setConfirmSubmitOpen(false);
                exitFullscreenSafe();
                setPhase('lobby');
              }}
              className="w-full py-2 text-xs font-semibold text-espresso-muted hover:text-terracotta-dark"
            >
              {activeLang === 'vi' ? '← Thoát về chọn đề' : '← Back to Lobby'}
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
};
