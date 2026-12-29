import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Gift,
  Globe2,
  Phone,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import {
  COMPETITION_FACTS,
  DOMAINS,
  EXAM_RULES_CHECKLIST,
  OFFICIAL_FAQS,
  PERKS,
  PRIZES,
  TIMELINE_STEPS,
} from '../data/competition';
import type { ActiveTab, Lang, TrackId } from '../types';
import { BuntingGarland, FeltStar, StitchedBadge, WoodenButton } from './FeltPrimitives';

interface HomeViewProps {
  lang: Lang;
  onStartExam: (track: TrackId) => void;
  onNavigate: (tab: ActiveTab) => void;
}

function getCountdown(targetIso: string) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  return { days, hours, mins };
}

const perkIcon = (key: string) => {
  const cls = 'w-6 h-6 text-cream-light';
  switch (key) {
    case 'gift':
      return <Gift className={cls} />;
    case 'award':
      return <Award className={cls} />;
    case 'book':
      return <BookOpen className={cls} />;
    case 'shield':
      return <ShieldCheck className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    default:
      return <Globe2 className={cls} />;
  }
};

export const HomeView: React.FC<HomeViewProps> = ({ lang, onStartExam, onNavigate }) => {
  const [countdown, setCountdown] = useState(() => getCountdown('2027-01-10T23:59:59+07:00'));
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getCountdown('2027-01-10T23:59:59+07:00'));
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const genDomains = DOMAINS.filter((d) => d.track === 'genai');
  const itsDomains = DOMAINS.filter((d) => d.track === 'ai-its');

  return (
    <div className="w-full">
      {/* ==================== HERO STAGE ==================== */}
      <section className="relative felt-surface-stage overflow-hidden">
        {/* Background macro felt puppet stage photo seamlessly blended on the right */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-14 lg:pt-12 lg:pb-20">
          <div className="relative rounded-[28px] overflow-hidden border-[3px] border-cream-light/18 shadow-felt-deep bg-[#0f3439]">
            {/* Full-bleed hero image */}
            <img
              src="./images/hero-puppet-stage.jpg"
              alt="Sân khấu búp bê vải nỉ AI or Behind với học sinh THPT Việt Nam và robot AI"
              className="absolute inset-0 w-full h-full object-cover object-right lg:object-center"
            />
            {/* Smooth dark teal gradient scrim on the left so Vietnamese headline has rock-solid contrast */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(96deg, rgba(12,43,48,0.96) 0%, rgba(16,53,59,0.90) 40%, rgba(18,60,66,0.42) 68%, rgba(18,60,66,0.12) 100%)',
              }}
            />
            {/* Inset embroidered stitch seam */}
            <div className="absolute inset-3 rounded-[20px] border-2 border-dashed border-cream-light/25 pointer-events-none" />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-end min-h-[470px] lg:min-h-[540px] p-6 sm:p-10 lg:p-12 gap-8">
              {/* Left Copy Column */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-7 space-y-5 pb-4"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <StitchedBadge bg="bg-mustard" text="text-espresso" tilt="-rotate-2">
                    <FeltStar size={14} color="#D25A43" stitch="#FBF7F0" />
                    {lang === 'vi' ? 'MIỄN PHÍ 100% · NĂM HỌC 2026–2027' : '100% FREE · 2026–2027 SEASON'}
                  </StitchedBadge>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stage-deep/75 border border-cream-light/25 text-cream-light/90 text-xs font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-mustard" />
                    {lang === 'vi' ? 'Bộ GD&ĐT bảo trợ chuyên môn' : 'Endorsed by MOET Vietnam'}
                  </span>
                </div>

                <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[58px] leading-[1.06] text-cream-light tracking-tight drop-shadow-[0_4px_12px_rgba(12,43,48,0.5)]">
                  AI or Behind
                  <span className="block text-mustard mt-1 text-3xl sm:text-4xl lg:text-[42px] font-semibold">
                    {lang === 'vi' ? 'Làm chủ AI, bứt phá tương lai' : 'Master AI, Lead the Future'}
                  </span>
                </h1>

                <p className="text-cream-light/90 text-base sm:text-lg leading-relaxed max-w-xl">
                  {lang === 'vi'
                    ? '“Không AI bị bỏ lại phía sau” — Cuộc thi AI đầu tiên tại Việt Nam tích hợp chuẩn đánh giá quốc tế Pearson – Certiport do Viettel × IIG Việt Nam tổ chức dành riêng cho học sinh THPT toàn quốc.'
                    : '“No One Left Behind in AI” — Vietnam’s first high school AI competition integrated with global Pearson–Certiport certifications, organized by Viettel × IIG Vietnam.'}
                </p>

                {/* Primary CTAs — Plush sewn felt puppet patch buttons */}
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    onClick={() => onStartExam('genai')}
                    className="felt-btn inline-flex items-center gap-2.5 px-7 py-4 bg-terracotta text-cream-light font-extrabold text-base -rotate-1"
                  >
                    <WoodenButton size={20} color="#E5A931" threadColor="#2B231D" />
                    <Sparkles className="w-5 h-5" />
                    {lang === 'vi' ? 'Làm bài thi thử ngay' : 'Start Mock Exam'}
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => onNavigate('register')}
                    className="felt-btn inline-flex items-center gap-2.5 px-7 py-4 bg-cream-light text-espresso font-extrabold text-base rotate-1"
                  >
                    <WoodenButton size={20} color="#24646B" threadColor="#FBF7F0" />
                    {lang === 'vi' ? 'Đăng ký thi tại trường' : 'Register at School'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Live Countdown + Official Reference */}
                <div className="flex flex-wrap items-center gap-4 pt-3">
                  <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-stage-deep/85 border border-dashed border-mustard/50 text-cream-light">
                    <Clock className="w-4 h-4 text-mustard shrink-0" />
                    <div className="text-xs leading-tight">
                      <div className="text-cream-light/70 font-medium">
                        {lang === 'vi' ? 'Hạn chốt danh sách trường (BM01): 10/01/2027' : 'School BM01 deadline: Jan 10, 2027'}
                      </div>
                      <div className="font-bold text-sm text-mustard mt-0.5 tabular-nums">
                        {lang === 'vi'
                          ? `Còn ${countdown.days} ngày · ${countdown.hours} giờ · ${countdown.mins} phút`
                          : `${countdown.days}d · ${countdown.hours}h · ${countdown.mins}m left`}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-cream-light/75 font-medium">
                    {lang === 'vi'
                      ? `Theo CV ${COMPETITION_FACTS.docNumber} (${COMPETITION_FACTS.docDate})`
                      : `Official Notice ${COMPETITION_FACTS.docNumber} (${COMPETITION_FACTS.docDate})`}
                  </div>
                </div>
              </motion.div>

              {/* Right Column Spacer keeps puppet diorama visible & crisp on desktop */}
              <div className="hidden lg:flex lg:col-span-5 justify-end items-end pb-1">
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-stage-deep/80 backdrop-blur-sm border border-dashed border-cream-light/30 text-cream-light/90 text-xs font-hand">
                  <FeltStar size={14} />
                  {lang === 'vi' ? 'Phiên bản thử nghiệm nội bộ THPT' : 'School Prep & Registration Edition'}
                </div>
              </div>
            </div>
          </div>

          {/* 4 Stitched Highlight Stats Overlapping Bottom of Hero */}
          <div className="relative z-20 -mt-7 sm:-mt-8 max-w-5xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 px-2">
            {[
              {
                value: '100 TR',
                sub: { vi: 'Giải Nhất đồng đội', en: 'Grand Team Prize' },
                bg: 'bg-terracotta text-cream-light',
                stitch: 'border-cream-light/40',
                tilt: '-rotate-1',
              },
              {
                value: '0 VNĐ',
                sub: { vi: 'Tài trợ 100% cả 3 vòng', en: 'Fully Sponsored' },
                bg: 'bg-mustard text-espresso',
                stitch: 'border-espresso/25',
                tilt: 'rotate-1',
              },
              {
                value: '2 CCQT',
                sub: { vi: 'Pearson – Certiport', en: 'Global Certificates' },
                bg: 'bg-cream-light text-espresso',
                stitch: 'border-stage/30',
                tilt: '-rotate-1',
              },
              {
                value: '500',
                sub: { vi: 'Bài thi miễn phí / trường', en: 'Free Seats / School' },
                bg: 'bg-sage text-cream-light',
                stitch: 'border-cream-light/40',
                tilt: 'rotate-1',
              },
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 + i * 0.06, duration: 0.45 }}
                className={`relative rounded-2xl p-4 sm:p-5 text-center shadow-felt ${stat.bg} ${stat.tilt}`}
              >
                <span className={`absolute inset-[5px] rounded-xl border border-dashed ${stat.stitch} pointer-events-none`} />
                <div className="font-display font-bold text-2xl sm:text-3xl tracking-tight">{stat.value}</div>
                <div className="text-xs sm:text-[13px] font-semibold opacity-90 mt-0.5">{stat.sub[lang]}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Hand-sewn bunting garland divider */}
      <div className="felt-surface-cream pt-2">
        <BuntingGarland />
      </div>

      {/* ==================== PRIZES & TROPHY SECTION ==================== */}
      <section className="felt-surface-cream py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Trophy Puppet Spotlight */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="relative max-w-sm w-full rounded-[28px] p-3 bg-cream-light shadow-felt stitched-card -rotate-1 animate-stop-float-slow">
                <div className="overflow-hidden rounded-[20px] puppet-spot-frame">
                  <img
                    src="./images/prize-trophy.jpg"
                    alt="Cúp vàng vải nỉ thủ công tượng trưng cho giải thưởng 100 triệu VNĐ"
                    className="w-full aspect-square object-cover"
                  />
                </div>
                <div className="absolute -top-4 -right-3">
                  <StitchedBadge bg="bg-terracotta" text="text-cream-light" tilt="rotate-6">
                    {lang === 'vi' ? 'Tổng 10 giải QG' : '10 National Awards'}
                  </StitchedBadge>
                </div>
                <div className="absolute -bottom-3 -left-3 flex items-center gap-1.5 bg-stage text-cream-light px-3 py-1.5 rounded-full shadow-felt-sm text-xs font-hand font-bold -rotate-3">
                  <WoodenButton size={14} color="#E5A931" threadColor="#2B231D" />
                  {lang === 'vi' ? 'Dự kiến trao giải 05/2027' : 'Ceremony: May 2027'}
                </div>
              </div>
            </div>

            {/* Prize Cards */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <StitchedBadge bg="bg-mustard-soft" text="text-espresso" tilt="-rotate-1">
                  <FeltStar size={14} />
                  {lang === 'vi' ? 'Cơ cấu giải thưởng chính thức' : 'Official Prize Structure'}
                </StitchedBadge>
                <h2 className="font-display font-bold text-3xl sm:text-4xl text-espresso mt-3 leading-tight">
                  {lang === 'vi'
                    ? 'Giải thưởng đồng đội lên tới 100.000.000 VNĐ'
                    : 'Team Awards up to 100,000,000 VND'}
                </h2>
                <p className="text-espresso-muted mt-2 text-sm sm:text-base max-w-2xl">
                  {lang === 'vi'
                    ? 'Dành cho Top 10 đội xuất sắc nhất ở Phần 2 – Sáng tạo Dự án AI (Vòng Chung kết Quốc gia, 11/04/2027). Giá trị giải thưởng đã bao gồm thuế TNCN (nếu có).'
                    : 'Awarded to the Top 10 teams in Finals Part 2 – AI Project Creation (Apr 11, 2027). Prize amounts include applicable personal income tax.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {PRIZES.map((prize, idx) => (
                  <motion.div
                    key={prize.id}
                    whileHover={{ y: -4, rotate: idx % 2 === 0 ? -0.8 : 0.8 }}
                    className={`relative rounded-2xl p-5 shadow-felt stitched-card ${
                      idx === 0 ? 'bg-stage text-cream-light' : 'bg-cream-light text-espresso'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold mb-2"
                          style={{
                            backgroundColor: prize.color,
                            color: '#2B231D',
                          }}
                        >
                          {prize.rank[lang]}
                        </span>
                        <div className={`font-display font-bold text-2xl sm:text-[26px] ${idx === 0 ? 'text-mustard' : 'text-terracotta-dark'}`}>
                          {prize.amount}
                        </div>
                        <div className={`text-xs font-semibold ${idx === 0 ? 'text-cream-light/75' : 'text-espresso-light'}`}>
                          {prize.perLabel[lang]}
                        </div>
                      </div>
                      <WoodenButton
                        size={24}
                        color={idx === 0 ? '#E5A931' : prize.ribbon}
                        threadColor={idx === 0 ? '#2B231D' : '#FBF7F0'}
                      />
                    </div>
                    <p className={`text-xs mt-3 pt-2.5 border-t border-dashed ${idx === 0 ? 'border-cream-light/25 text-cream-light/85' : 'border-espresso/15 text-espresso-muted'}`}>
                      {prize.extras[lang]}
                    </p>
                  </motion.div>
                ))}
              </div>

              {/* Missing official info from aiorbehind.vn/ve-cuoc-thi: Collective school/DOET award + Pearson CEO signed certificate */}
              <div className="rounded-2xl bg-mustard-soft border-2 border-dashed border-mustard p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-terracotta-dark flex items-center gap-1.5">
                    <Trophy className="w-4 h-4" />
                    {lang === 'vi' ? 'Giải thưởng Tập thể (Sở GD&ĐT & Nhà trường)' : 'Collective School & DOET Award'}
                  </div>
                  <p className="text-xs sm:text-sm text-espresso leading-relaxed">
                    {lang === 'vi'
                      ? 'Sở GD&ĐT và nhà trường có đội đạt Giải Nhất hoặc Giải Nhì nhận giải thưởng tập thể từ BTC; chứng chỉ quốc tế Gen AI & AI–ITS do Tổng Giám đốc Tập đoàn Pearson ký.'
                      : 'Schools and DOETs with 1st or 2nd place teams receive collective awards; international certificates are signed by the CEO of Pearson.'}
                  </p>
                </div>
                <span className="shrink-0 px-3.5 py-2 rounded-xl bg-stage text-mustard font-display font-extrabold text-base sm:text-lg shadow-felt-sm whitespace-nowrap">
                  {COMPETITION_FACTS.collectivePrize} / {lang === 'vi' ? 'giải' : 'award'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== PERKS & GUARANTEES (WITH OWL PUPPET) ==================== */}
      <section className="felt-surface-warm py-14 lg:py-20 border-y-2 border-dashed border-cream-edge">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <StitchedBadge bg="bg-sage" text="text-cream-light" tilt="rotate-1">
                {lang === 'vi' ? 'Đặc quyền thí sinh' : 'Student Privileges'}
              </StitchedBadge>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-espresso mt-3">
                {lang === 'vi'
                  ? 'Miễn phí trọn gói · Minh bạch · An toàn dữ liệu'
                  : 'Fully Sponsored · Transparent · Student-Safe'}
              </h2>
              <p className="text-espresso-muted mt-2 text-sm sm:text-base">
                {lang === 'vi'
                  ? 'Toàn bộ đặc quyền dưới đây trích dẫn chính xác từ Công văn 8435/BGDĐT-GDPT và Thể lệ AI or Behind năm học 2026–2027.'
                  : 'Every privilege below is quoted directly from MOET Notice 8435/BGDĐT-GDPT and the official 2026–2027 competition charter.'}
              </p>
            </div>

            <div className="flex items-center gap-4 bg-cream-light p-3 pr-5 rounded-3xl shadow-felt-sm stitched-card shrink-0">
              <img
                src="./images/certificate-owl.jpg"
                alt="Búp bê cú nỉ cầm bằng chứng chỉ quốc tế"
                className="w-20 h-20 rounded-2xl object-cover puppet-spot-frame"
              />
              <div className="max-w-[200px]">
                <div className="font-hand font-bold text-sm text-stage">
                  {lang === 'vi' ? 'Đạt ≥ 700/1000 điểm!' : 'Score ≥ 700/1000!'}
                </div>
                <p className="text-xs text-espresso-muted mt-0.5 leading-snug">
                  {lang === 'vi'
                    ? 'Mở khóa chứng chỉ quốc tế Pearson – Certiport chính thức.'
                    : 'Unlock official global Pearson–Certiport credentials.'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {PERKS.map((perk) => (
              <div
                key={perk.id}
                className="relative bg-cream-light rounded-2xl p-6 shadow-felt-sm stitched-card hover:-translate-y-1 transition-transform"
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-[0_3px_0_rgba(43,35,29,0.18)] mb-4"
                  style={{ backgroundColor: perk.color }}
                >
                  {perkIcon(perk.icon)}
                </div>
                <h3 className="font-display font-bold text-lg text-espresso leading-snug">
                  {perk.title[lang]}
                </h3>
                <p className="text-sm text-espresso-muted mt-2 leading-relaxed">{perk.desc[lang]}</p>
              </div>
            ))}
          </div>

          {/* Honest Official Rule Notice Strip */}
          <div className="mt-8 rounded-2xl bg-mustard-soft border-2 border-dashed border-mustard-dark/45 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-mustard flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-espresso" />
            </div>
            <p className="text-xs sm:text-sm text-espresso leading-relaxed">
              <strong>{lang === 'vi' ? 'Lưu ý minh bạch theo Điều 2 Thể lệ: ' : 'Official Rule Transparency (Article 2): '}</strong>
              {lang === 'vi'
                ? 'Học sinh tham gia hoàn toàn tự nguyện, có sự đồng ý của phụ huynh. Kết quả cuộc thi KHÔNG dùng trong tuyển sinh, KHÔNG cộng điểm ưu tiên/khuyến khích và KHÔNG đánh giá thi đua.'
                : 'Participation is voluntary with parent consent. Competition results are NOT used for school admissions, bonus points, or evaluation rankings.'}
            </p>
          </div>
        </div>
      </section>

      {/* ==================== TWO EXAM TRACKS PREVIEW ==================== */}
      <section className="felt-surface-cream py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-10">
            <div className="lg:col-span-7">
              <StitchedBadge bg="bg-stage" text="text-cream-light" tilt="-rotate-1">
                <Sparkles className="w-3.5 h-3.5 text-mustard" />
                {lang === 'vi' ? 'Phòng luyện thi mô phỏng' : 'Mock Exam Studio'}
              </StitchedBadge>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-espresso mt-3">
                {lang === 'vi'
                  ? 'Đầy đủ 6 dạng câu hỏi chuẩn Gmetrix & Certiport'
                  : 'All 6 Official Gmetrix & Certiport Question Types'}
              </h2>
              <p className="text-espresso-muted mt-2 text-sm sm:text-base max-w-2xl">
                {lang === 'vi'
                  ? 'Thực hành tương tác trực tiếp: chọn 1 đáp án, chọn nhiều đáp án, bảng Đúng/Sai, kéo thả sắp xếp bước, nối cặp khái niệm và chọn sơ đồ hình ảnh — chấm điểm thang 1000 kèm Giấy chứng nhận thử!'
                  : 'Interactive practice covering single-choice, multi-select, True/False matrix, drag-and-drop ordering, concept matching, and visual diagram selection — scored out of 1000 with a preview certificate!'}
              </p>
            </div>
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="flex items-center gap-4 bg-cream-light p-3 rounded-3xl shadow-felt stitched-card max-w-md rotate-1">
                <img
                  src="./images/ai-robot-puppet.jpg"
                  alt="Búp bê robot AI vải nỉ màu xanh ngọc"
                  className="w-24 h-24 rounded-2xl object-cover puppet-spot-frame shrink-0 animate-stop-float"
                />
                <div className="pr-2">
                  <div className="font-hand font-bold text-terracotta text-sm">
                    {lang === 'vi' ? 'Chào bạn, mình là LAI!' : 'Hi, I am LAI!'}
                  </div>
                  <p className="text-xs text-espresso-muted mt-1 leading-snug">
                    {lang === 'vi'
                      ? 'Chọn chế độ Luyện tập có giải thích hoặc Thi thật khóa ngôn ngữ Việt/Anh nhé!'
                      : 'Choose Practice Mode with instant tips or locked-language Exam Mode!'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Track 1: Gen AI */}
            <div className="relative rounded-[26px] bg-stage text-cream-light p-6 sm:p-8 shadow-felt-deep stitched-card-light flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="px-3 py-1 rounded-full bg-mustard text-espresso font-bold text-xs">
                  {lang === 'vi' ? 'Vòng 1 & Vòng 2' : 'Round 1 & Round 2'}
                </span>
                <span className="text-xs font-hand text-cream-light/80">16 {lang === 'vi' ? 'câu hỏi' : 'questions'}</span>
              </div>
              <h3 className="font-display font-bold text-2xl sm:text-[26px]">
                Generative AI Foundations
              </h3>
              <p className="text-cream-light/80 text-sm mt-1.5">
                {lang === 'vi'
                  ? 'Bài thi Gmetrix (Cấp cơ sở) & Chứng chỉ quốc tế Pearson – Certiport (Vòng loại Quốc gia).'
                  : 'Gmetrix (School Round) & Pearson–Certiport global exam (National Qualifier).'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-5">
                {genDomains.map((d) => (
                  <div key={d.id} className="rounded-xl bg-stage-deep/65 border border-dashed border-cream-light/20 px-3.5 py-2.5 text-xs">
                    <div className="font-bold text-mustard">0{d.index}. {d.shortTitle[lang]}</div>
                    <div className="text-cream-light/75 mt-0.5 line-clamp-2">{d.description[lang]}</div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => onStartExam('genai')}
                className="felt-btn mt-6 inline-flex items-center justify-center gap-2.5 w-full sm:w-auto self-start px-6 py-3.5 bg-mustard text-espresso font-extrabold text-sm -rotate-1"
              >
                <WoodenButton size={16} color="#24646B" threadColor="#FBF7F0" />
                {lang === 'vi' ? 'Luyện thi Gen AI ngay' : 'Practice Gen AI Track'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Track 2: AI-ITS */}
            <div className="relative rounded-[26px] bg-cream-light text-espresso p-6 sm:p-8 shadow-felt stitched-card flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="px-3 py-1 rounded-full bg-terracotta text-cream-light font-bold text-xs">
                  {lang === 'vi' ? 'VCK Quốc gia · Phần 1' : 'National Finals · Part 1'}
                </span>
                <span className="text-xs font-hand text-espresso-muted">14 {lang === 'vi' ? 'câu hỏi' : 'questions'}</span>
              </div>
              <h3 className="font-display font-bold text-2xl sm:text-[26px]">
                AI – IT Specialist (ITS-307)
              </h3>
              <p className="text-espresso-muted text-sm mt-1.5">
                {lang === 'vi'
                  ? 'Năng lực AI chuyên sâu sáng 11/04/2027 để chọn Top 10 đội vào sáng tạo Dự án AI.'
                  : 'Advanced AI exam on Apr 11 morning to pick the Top 10 project teams.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-5">
                {itsDomains.map((d) => (
                  <div key={d.id} className="rounded-xl bg-cream/90 border border-dashed border-espresso/15 px-3.5 py-2.5 text-xs">
                    <div className="font-bold text-stage">0{d.index}. {d.shortTitle[lang]}</div>
                    <div className="text-espresso-muted mt-0.5 line-clamp-1">{d.description[lang]}</div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => onStartExam('ai-its')}
                className="felt-btn mt-6 inline-flex items-center justify-center gap-2.5 w-full sm:w-auto self-start px-6 py-3.5 bg-terracotta text-cream-light font-extrabold text-sm rotate-1"
              >
                <WoodenButton size={16} color="#E5A931" threadColor="#2B231D" />
                {lang === 'vi' ? 'Luyện thi AI–ITS ngay' : 'Practice AI–ITS Track'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== OFFICIAL TIMELINE ==================== */}
      <section className="felt-surface-warm py-14 lg:py-20 border-y-2 border-dashed border-cream-edge">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <StitchedBadge bg="bg-terracotta" text="text-cream-light" tilt="-rotate-1">
              <Calendar className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Lộ trình 2026–2027' : '2026–2027 Roadmap'}
            </StitchedBadge>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-espresso mt-3">
              {lang === 'vi' ? 'Đường may thời gian tới Chung kết Quốc gia' : 'Stitched Timeline to National Finals'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {TIMELINE_STEPS.map((step, idx) => (
              <div
                key={step.id}
                className="relative bg-cream-light rounded-2xl p-6 shadow-felt-sm stitched-card flex flex-col"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-cream-light"
                    style={{ backgroundColor: step.accent }}
                  >
                    {String(idx + 1).padStart(2, '0')} · {step.badge[lang]}
                  </span>
                  <WoodenButton size={18} color={step.accent} threadColor="#FBF7F0" />
                </div>
                <div className="font-display font-bold text-lg text-espresso">{step.title[lang]}</div>
                <div className="font-hand text-xs font-bold text-terracotta mt-1">
                  {step.date} · {step.subDate[lang]}
                </div>
                <p className="text-sm text-espresso-muted mt-2.5 leading-relaxed flex-1">{step.desc[lang]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== REGISTER CTA BANNER (WITH STUDENT TEAM PUPPETS) ==================== */}
      <section className="felt-surface-cream py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-[28px] bg-stage text-cream-light overflow-hidden shadow-felt-deep stitched-card-light">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-10 lg:p-12">
              <div className="lg:col-span-7 space-y-4">
                <StitchedBadge bg="bg-mustard" text="text-espresso" tilt="-rotate-2">
                  <Users className="w-3.5 h-3.5" />
                  {lang === 'vi' ? 'Gom đội 3–5 học sinh cùng trường' : 'Team up: 3–5 students'}
                </StitchedBadge>
                <h2 className="font-display font-bold text-3xl sm:text-4xl leading-tight">
                  {lang === 'vi'
                    ? 'Sẵn sàng đăng ký giữ suất miễn phí cho lớp bạn?'
                    : 'Ready to reserve your free school seat?'}
                </h2>
                <p className="text-cream-light/85 text-sm sm:text-base max-w-xl leading-relaxed">
                  {lang === 'vi'
                    ? 'Mỗi trường THPT nhận tối đa 500 bài thi miễn phí và cử tối đa 15 nhóm dự Vòng loại Quốc gia. Giáo viên phụ trách có thể xuất ngay tệp CSV chuẩn BM01 từ tab Quản trị.'
                    : 'Each high school receives up to 500 free seats and nominates up to 15 teams for the National Qualifier. Teachers can export BM01-ready CSV rosters in one click.'}
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    onClick={() => onNavigate('register')}
                    className="felt-btn px-7 py-4 bg-terracotta text-cream-light font-extrabold text-sm sm:text-base inline-flex items-center gap-2.5 -rotate-1"
                  >
                    <WoodenButton size={18} color="#E5A931" threadColor="#2B231D" />
                    {lang === 'vi' ? 'Đăng ký cá nhân / nhóm' : 'Register Solo / Team'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href={COMPETITION_FACTS.webinarUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="felt-btn px-6 py-4 bg-stage-mid text-cream-light font-bold text-sm inline-flex items-center gap-2 rotate-1"
                  >
                    {lang === 'vi' ? 'Link Hội thảo BTC' : 'Official Webinar Link'}
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5 flex justify-center">
                <div className="relative rounded-[24px] p-2.5 bg-cream-light shadow-felt rotate-1 max-w-md w-full">
                  <img
                    src="./images/student-team-puppets.jpg"
                    alt="Nhóm 4 học sinh búp bê vải nỉ Việt Nam cùng bóng đèn ý tưởng AI"
                    className="w-full aspect-[4/3] object-cover rounded-[18px] puppet-spot-frame"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== EXAM RULES & FAQ ==================== */}
      <section className="felt-surface-warm py-14 lg:py-20 border-t-2 border-dashed border-cream-edge">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Rules checklist */}
          <div className="lg:col-span-5">
            <StitchedBadge bg="bg-denim" text="text-cream-light" tilt="-rotate-1">
              {lang === 'vi' ? 'Quy chế phòng thi' : 'Exam Room Rules'}
            </StitchedBadge>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-espresso mt-3">
              {lang === 'vi' ? 'Cần nhớ trước ngày thi thật' : 'Checklist for Exam Day'}
            </h2>
            <ul className="mt-5 space-y-3">
              {EXAM_RULES_CHECKLIST.map((item, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 bg-cream-light rounded-2xl p-4 shadow-felt-sm stitched-card"
                >
                  <CheckCircle2 className="w-5 h-5 text-sage shrink-0 mt-0.5" />
                  <span className="text-sm text-espresso leading-relaxed">{item[lang]}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* FAQ Accordion */}
          <div className="lg:col-span-7">
            <StitchedBadge bg="bg-mustard" text="text-espresso" tilt="rotate-1">
              FAQ
            </StitchedBadge>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-espresso mt-3">
              {lang === 'vi' ? 'Câu hỏi thường gặp' : 'Frequently Asked Questions'}
            </h2>
            <div className="mt-5 space-y-3">
              {OFFICIAL_FAQS.map((faq, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={idx} className="bg-cream-light rounded-2xl shadow-felt-sm overflow-hidden border border-cream-edge">
                    <button
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-espresso hover:bg-cream-warm/45 transition-colors"
                    >
                      <span>{faq.q[lang]}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-terracotta shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {open && (
                      <div className="px-5 pb-4 pt-1 text-sm text-espresso-muted leading-relaxed border-t border-dashed border-espresso/10">
                        {faq.a[lang]}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="felt-surface-stage text-cream-light py-10 border-t-4 border-mustard">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2.5">
            <div className="font-display font-bold text-xl flex items-center gap-2">
              <FeltStar size={18} />
              AI or Behind {COMPETITION_FACTS.season}
            </div>
            <p className="text-xs text-cream-light/75 leading-relaxed">
              {lang === 'vi'
                ? 'Đơn vị tổ chức: Tập đoàn Viettel & Tổ chức Giáo dục IIG Việt Nam (đại diện quốc gia Pearson – Certiport). Bảo trợ chuyên môn: Bộ GD&ĐT.'
                : 'Organized by Viettel & IIG Vietnam (Pearson–Certiport national representative). Professionally endorsed by MOET Vietnam.'}
            </p>
          </div>
          <div className="space-y-2 text-xs text-cream-light/85">
            <div className="font-bold text-mustard uppercase tracking-wider mb-2">
              {lang === 'vi' ? 'Liên hệ để được hỗ trợ' : 'Contact for Support'}
            </div>
            <div className="flex items-center gap-2 text-sm font-bold">
              <Phone className="w-4 h-4 text-mustard shrink-0" />
              <a href={`tel:${COMPETITION_FACTS.hotline}`} className="hover:text-mustard transition-colors">
                {COMPETITION_FACTS.hotline}
              </a>
            </div>
          </div>
          <div className="space-y-2 text-xs text-cream-light/85">
            <div className="font-bold text-mustard uppercase tracking-wider mb-2">
              {lang === 'vi' ? 'Liên kết chính thức' : 'Official Links'}
            </div>
            <div className="flex flex-col gap-1.5">
              <a href={COMPETITION_FACTS.officialSite} target="_blank" rel="noreferrer" className="hover:text-mustard inline-flex items-center gap-1.5">
                {COMPETITION_FACTS.officialSite} <ExternalLink className="w-3 h-3" />
              </a>
              <a href={COMPETITION_FACTS.bm01Url} target="_blank" rel="noreferrer" className="hover:text-mustard inline-flex items-center gap-1.5">
                {lang === 'vi' ? 'Biểu mẫu BM01 (Cấp cơ sở)' : 'Form BM01 (School Round)'} <ExternalLink className="w-3 h-3" />
              </a>
              <a href={COMPETITION_FACTS.bm02Url} target="_blank" rel="noreferrer" className="hover:text-mustard inline-flex items-center gap-1.5">
                {lang === 'vi' ? 'Biểu mẫu BM02 (Vòng loại QG)' : 'Form BM02 (National Qualifier)'} <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-5 border-t border-dashed border-cream-light/20 text-center text-[11px] text-cream-light/60">
          {lang === 'vi'
            ? `Cổng ôn thi thử & đăng ký nội bộ trường THPT · Dữ liệu lưu trên trình duyệt của bạn (hỗ trợ xuất BM01 CSV). Tham chiếu CV ${COMPETITION_FACTS.docNumber}.`
            : `Internal school mock exam & registration portal · Data saved locally in your browser (supports BM01 CSV export). Based on Notice ${COMPETITION_FACTS.docNumber}.`}
        </div>
      </footer>
    </div>
  );
};
