import type { ExamQuestion, LocalizedText, TrackId } from '../types';
import { deterministicShuffle } from '../lib/storage';

export interface ExamSetDefinition {
  id: string;
  track: TrackId;
  badge: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  questionCount: number;
  durationMinutes: number;
  accent: string;
  defaultLang?: 'vi' | 'en';
  pickQuestions: (bank: ExamQuestion[], seed: string, shuffle: boolean) => ExamQuestion[];
}

function byTrack(bank: ExamQuestion[], track: TrackId): ExamQuestion[] {
  return bank.filter((q) => q.track === track);
}

function selectWithOrder(
  pool: ExamQuestion[],
  count: number,
  seed: string,
  shuffle: boolean
): ExamQuestion[] {
  const ordered = shuffle ? deterministicShuffle(pool, seed) : pool;
  return ordered.slice(0, Math.min(count, ordered.length));
}

export const EXAM_SETS: ExamSetDefinition[] = [
  {
    id: 'genai-school-1',
    track: 'genai',
    badge: { vi: 'Đề 1 · Vòng trường', en: 'Set 1 · School Round' },
    title: { vi: 'Đề chuẩn Gen AI 40 câu', en: 'Full Gen AI Blueprint (40q)' },
    subtitle: {
      vi: 'Cấu trúc sát blueprint: 9 Mô hình · 13 Prompting · 11 Đạo đức/An toàn · 7 Ứng dụng.',
      en: 'Exact blueprint balance: 9 Models · 13 Prompting · 11 Ethics/Safety · 7 Deployment.',
    },
    questionCount: 40,
    durationMinutes: 50,
    accent: 'bg-stage text-cream-light',
    defaultLang: 'vi',
    pickQuestions: (bank, seed, shuffle) => {
      const pool = byTrack(bank, 'genai');
      // Take core blueprint distribution: 9 / 13 / 11 / 7 = 40
      const pickDom = (d: string, n: number) =>
        selectWithOrder(
          pool.filter((q) => q.domainId === d),
          n,
          `${seed}-${d}`,
          shuffle
        );
      const combined = [
        ...pickDom('gen-1', 9),
        ...pickDom('gen-2', 13),
        ...pickDom('gen-3', 11),
        ...pickDom('gen-4', 7),
      ];
      return shuffle ? deterministicShuffle(combined, `${seed}-mix`) : combined;
    },
  },
  {
    id: 'genai-qualifier-2',
    track: 'genai',
    badge: { vi: 'Đề 2 · Vòng loại QG', en: 'Set 2 · National Qualifier' },
    title: { vi: 'Đề nâng cao Song ngữ (VI/EN)', en: 'Bilingual Hard Set (EN Default)' },
    subtitle: {
      vi: 'Ưu tiên câu Khó, Chọn nhiều (M2/M3), Đúng–Sai, Ghép nối & câu tình huống mới.',
      en: 'Prioritizes Hard, Multi-select (M2/M3), Yes/No, Match & fresh scenarios.',
    },
    questionCount: 30,
    durationMinutes: 40,
    accent: 'bg-terracotta-dark text-cream-light',
    defaultLang: 'en',
    pickQuestions: (bank, seed, shuffle) => {
      const pool = byTrack(bank, 'genai');
      // Prioritize creative + hard + multi/yn/match
      const prioritized = [...pool].sort((a, b) => {
        const score = (q: ExamQuestion) =>
          (q.id.startsWith('cr-') ? 4 : 0) +
          (q.difficulty === 'hard' ? 3 : q.difficulty === 'medium' ? 1 : 0) +
          (q.type === 'multi' || q.type === 'true_false' || q.type === 'match' ? 2 : 0);
        return score(b) - score(a);
      });
      return selectWithOrder(prioritized.slice(0, 34), 30, `${seed}-q2`, shuffle);
    },
  },
  {
    id: 'genai-creative-3',
    track: 'genai',
    badge: { vi: 'Đề 3 · Tình huống mới', en: 'Set 3 · Creative Scenarios' },
    title: { vi: 'Bộ tình huống & Bẫy sáng tạo', en: 'Real-World Traps & Scenarios' },
    subtitle: {
      vi: 'Đào sâu Prompt Injection, Style Guide, Alt-text, RLHF, Deepfake, Bền vững AI.',
      en: 'Deep dive into Injection, Style Guides, Alt-text, RLHF, Deepfakes & AI Sustainability.',
    },
    questionCount: 20,
    durationMinutes: 25,
    accent: 'bg-mustard text-espresso',
    pickQuestions: (bank, seed, shuffle) => {
      const pool = byTrack(bank, 'genai');
      const creativeFirst = [
        ...pool.filter((q) => q.id.startsWith('cr-')),
        ...pool.filter((q) => q.id.startsWith('gb-')),
      ];
      return selectWithOrder(creativeFirst, 20, `${seed}-cr3`, shuffle);
    },
  },
  {
    id: 'drill-prompting',
    track: 'genai',
    badge: { vi: 'Chuyên đề B', en: 'Domain B Drill' },
    title: { vi: 'Luyện riêng: Prompting & Kiểm chứng', en: 'Focus: Prompting & Verification' },
    subtitle: {
      vi: 'Few-shot, Reverse, Self-consistency, Generate-Knowledge, Sửa ảnh, Code & Kiểm nguồn.',
      en: 'Few-shot, Reverse, Self-consistency, Image Edit, Coding & Fact-Checking.',
    },
    questionCount: 16,
    durationMinutes: 20,
    accent: 'bg-cream-light text-espresso',
    pickQuestions: (bank, seed, shuffle) =>
      selectWithOrder(
        bank.filter((q) => q.domainId === 'gen-2'),
        16,
        `${seed}-pb`,
        shuffle
      ),
  },
  {
    id: 'drill-safety',
    track: 'genai',
    badge: { vi: 'Chuyên đề C', en: 'Domain C Drill' },
    title: { vi: 'Luyện riêng: Đạo đức, PII & Bảo mật', en: 'Focus: Ethics, PII & Safety' },
    subtitle: {
      vi: 'Hallucination, Bias/Proxy, PII, Copyright, Deepfake, Prompt Injection & Jailbreak.',
      en: 'Hallucination, Bias/Proxy, PII, Copyright, Deepfakes, Injection & Jailbreak.',
    },
    questionCount: 13,
    durationMinutes: 18,
    accent: 'bg-cream-light text-espresso',
    pickQuestions: (bank, seed, shuffle) =>
      selectWithOrder(
        bank.filter((q) => q.domainId === 'gen-3'),
        13,
        `${seed}-sc`,
        shuffle
      ),
  },
  {
    id: 'its-finals-1',
    track: 'ai-its',
    badge: { vi: 'Đề 4 · Chung kết P1', en: 'Set 4 · Finals Part 1' },
    title: { vi: 'Đề chuẩn AI-ITS 40 câu', en: 'Full AI-ITS Specialist (40q)' },
    subtitle: {
      vi: 'Đủ 6 miền ITS-307: Định khung, Dữ liệu/Leakage, PCA, Mô hình, Metrics & MLOps.',
      en: 'All 6 ITS-307 domains: Framing, Leakage, PCA, Algorithms, Metrics & MLOps.',
    },
    questionCount: 40,
    durationMinutes: 50,
    accent: 'bg-denim text-cream-light',
    pickQuestions: (bank, seed, shuffle) => {
      const pool = byTrack(bank, 'ai-its');
      const pickDom = (d: string, n: number) =>
        selectWithOrder(
          pool.filter((q) => q.domainId === d),
          n,
          `${seed}-${d}`,
          shuffle
        );
      // Balanced 40q across all 6 ITS-307 domains (7+7+6+7+7+6 = 40)
      const combined = [
        ...pickDom('its-1', 7),
        ...pickDom('its-2', 7),
        ...pickDom('its-3', 6),
        ...pickDom('its-4', 7),
        ...pickDom('its-5', 7),
        ...pickDom('its-6', 6),
      ];
      return shuffle ? deterministicShuffle(combined, `${seed}-its40`) : combined;
    },
  },
  {
    id: 'its-metrics-drill',
    track: 'ai-its',
    badge: { vi: 'Chuyên đề ML', en: 'ML Focus Drill' },
    title: { vi: 'Data Leakage, Metrics & Drift', en: 'Leakage, Metrics & Drift Drill' },
    subtitle: {
      vi: 'Luyện tính Precision, Recall, F1, RMSE, Class Imbalance, Drift & Model Inversion.',
      en: 'Precision/Recall/F1/RMSE math, Imbalance, Drift, Edge & Model Inversion.',
    },
    questionCount: 16,
    durationMinutes: 22,
    accent: 'bg-cream-light text-espresso',
    pickQuestions: (bank, seed, shuffle) =>
      selectWithOrder(
        bank.filter(
          (q) =>
            q.domainId === 'its-2' ||
            q.domainId === 'its-5' ||
            q.domainId === 'its-6'
        ),
        16,
        `${seed}-ml16`,
        shuffle
      ),
  },
  {
    id: 'quick-mix-10',
    track: 'genai',
    badge: { vi: 'Ôn nhanh 10 phút', en: '10-Min Quick Mix' },
    title: { vi: 'Đề khởi động nhanh 10 câu', en: 'Quick Warm-Up Mix (10q)' },
    subtitle: {
      vi: 'Trộn đều 4 miền GenAI (chọn 1, chọn nhiều, đúng/sai, ghép nối) để kiểm tra nhanh.',
      en: 'Balanced 10-question warm-up across all 4 GenAI domains and question types.',
    },
    questionCount: 10,
    durationMinutes: 10,
    accent: 'bg-sage-dark text-cream-light',
    pickQuestions: (bank, seed, shuffle) => {
      const pool = byTrack(bank, 'genai');
      const pickDom = (d: string, n: number) =>
        selectWithOrder(
          pool.filter((q) => q.domainId === d),
          n,
          `${seed}-qm-${d}`,
          shuffle
        );
      const combined = [
        ...pickDom('gen-1', 2),
        ...pickDom('gen-2', 3),
        ...pickDom('gen-3', 3),
        ...pickDom('gen-4', 2),
      ];
      return shuffle ? deterministicShuffle(combined, `${seed}-qm-mix`) : combined;
    },
  },
];
