import type { Cohort, DomainInfo } from '../types';

export const COHORT_CLASSES: Record<Cohort, string[]> = {
  K32: ['12A1', '12A2', '12A3', '12C1', '12C2'],
  K33: ['11A1', '11A2', '11A3', '11C1', '11C2'],
  K34: ['10A1', '10A2', '10A3', '10A4', '10A5'],
};

export const COMPETITION_FACTS = {
  name: 'AI or Behind',
  season: '2026 – 2027',
  slogan: {
    vi: 'Không AI bị bỏ lại phía sau · Làm chủ AI – Bứt phá tương lai',
    en: 'No One Left Behind in AI · Master AI, Lead the Future',
  },
  docNumber: '8435/BGDĐT-GDPT',
  docDate: '23/11/2026',
  decisionRef: '2422/QĐ-BGDĐT (18/08/2026)',
  organizers: ['Viettel', 'IIG Việt Nam (Pearson – Certiport)'],
  patron: 'Bộ Giáo dục và Đào tạo',
  email: 'Aiorbehind@iigvietnam.edu.vn',
  hotline: '0948403957',
  officialSite: 'https://aiorbehind.vn/',
  webinarUrl: 'https://iigvn.com/Webinar_HD_DanhgiananglucAIchuanquocte',
  bm01Url: 'https://iigvn.com/BM01_DS_Vongthicapcoso',
  bm02Url: 'https://iigvn.com/BM02_DS_Vongloaiquocgia',
  passingScore: 700,
  maxScore: 1000,
  maxPerSchool: 500,
  maxTeamsPerSchool: 15,
  teamSizeMin: 3,
  teamSizeMax: 5,
  totalNationalFinalists: 40,
  topProjectTeams: 10,
  collectivePrize: '20.000.000 VNĐ',
};

export const TIMELINE_STEPS = [
  {
    id: 'webinar',
    date: '05/12/2026',
    subDate: { vi: '8h30–11h30 & 13h30–17h30', en: '8:30–11:30 & 13:30–17:30' },
    title: { vi: 'Hội thảo hướng dẫn trực tuyến', en: 'Online Orientation Webinar' },
    desc: {
      vi: 'BTC hướng dẫn nhà trường, giáo viên và học sinh về cấu trúc đề thi chuẩn quốc tế AI và cách ôn luyện.',
      en: 'Official guidance for schools, teachers, and students on international AI exam formats and prep.',
    },
    badge: { vi: 'Mở màn', en: 'Kickoff' },
    accent: '#2A7B7C',
  },
  {
    id: 'round1',
    date: '05/12/2026 – 21/01/2027',
    subDate: { vi: 'Hạn BM01: 10/01/2027', en: 'BM01 Deadline: Jan 10, 2027' },
    title: { vi: 'Vòng 1 · Cấp cơ sở', en: 'Round 1 · School Level' },
    desc: {
      vi: 'Thi cá nhân bài Gmetrix Generative AI Foundations tại trường. Tối đa 500 bài/trường. Chọn tối đa 15 nhóm (3–5 HS/nhóm).',
      en: 'Individual Gmetrix Generative AI Foundations exam at school. Up to 500 seats/school. Top 15 teams (3–5 students) advance.',
    },
    badge: { vi: 'Miễn phí 100%', en: '100% Free' },
    accent: '#A9412E',
  },
  {
    id: 'bm02',
    date: 'Trước 25/01/2027',
    subDate: { vi: 'Biểu mẫu BM02', en: 'Form BM02' },
    title: { vi: 'Chốt danh sách nhóm thi Quốc gia', en: 'National Qualifier Roster' },
    desc: {
      vi: 'Nhà trường gửi danh sách các nhóm đủ điều kiện (BM02) về email Ban Tổ chức.',
      en: 'Schools submit qualified team rosters (BM02) to the organizing committee email.',
    },
    badge: { vi: 'Đăng ký', en: 'Submission' },
    accent: '#E2A32D',
  },
  {
    id: 'round2',
    date: '14/03/2027 (CN)',
    subDate: { vi: 'Tại tỉnh/thành đăng cai', en: 'Host Provinces & Cities' },
    title: { vi: 'Vòng 2 · Vòng loại Quốc gia', en: 'Round 2 · National Qualifier' },
    desc: {
      vi: 'Thi quốc tế Generative AI Foundations (Pearson – Certiport). Lấy 40 nhóm điểm & thời gian trung bình cao nhất. ≥700 điểm cấp chứng chỉ quốc tế!',
      en: 'Official Pearson–Certiport Gen AI Foundations exam. Top 40 teams by average score & time advance. ≥700 earns international certification!',
    },
    badge: { vi: 'Chứng chỉ Gen AI', en: 'Gen AI Cert' },
    accent: '#3F6A8A',
  },
  {
    id: 'round3',
    date: '11/04/2027 (CN)',
    subDate: { vi: 'Hà Nội · Đà Nẵng · TP. HCM', en: 'Hanoi · Da Nang · HCMC' },
    title: { vi: 'Vòng 3 · Chung kết Quốc gia', en: 'Round 3 · National Finals' },
    desc: {
      vi: 'Sáng: thi AI – IT Specialist (chọn Top 10 nhóm). Chiều: 180 phút sáng tạo Dự án AI bằng tiếng Anh (mô hình mẫu, nhật ký Prompt, báo cáo AI có trách nhiệm).',
      en: 'Morning: AI–IT Specialist exam (Top 10 advance). Afternoon: 180-min English AI Project (prototype, prompt log, responsible AI report).',
    },
    badge: { vi: 'Top 100 triệu', en: '100M VND Grand' },
    accent: '#436049',
  },
  {
    id: 'awards',
    date: 'Tháng 05/2027',
    subDate: { vi: 'Dự kiến', en: 'Estimated' },
    title: { vi: 'Lễ tổng kết & trao giải', en: 'Closing & Award Ceremony' },
    desc: {
      vi: 'Vinh danh 10 đội xuất sắc nhất toàn quốc, trao giải thưởng tiền mặt, chứng chỉ và quà tặng từ Viettel & IIG Việt Nam.',
      en: 'Celebrating the top 10 national teams with cash awards, certificates, and prizes from Viettel & IIG Vietnam.',
    },
    badge: { vi: 'Vinh danh', en: 'Awards' },
    accent: '#A9412E',
  },
];

export const PRIZES = [
  {
    id: 'first',
    rank: { vi: '01 Giải Nhất', en: '1 First Prize' },
    amount: '100.000.000 VNĐ',
    perLabel: { vi: 'đồng đội / giải', en: 'per team award' },
    color: '#E6A92E',
    ribbon: '#D9533B',
    extras: {
      vi: 'Giấy chứng nhận BTC + Quà tặng đặc biệt',
      en: 'Official BTC Certificate + Special Gift Pack',
    },
  },
  {
    id: 'second',
    rank: { vi: '02 Giải Nhì', en: '2 Second Prizes' },
    amount: '40.000.000 VNĐ',
    perLabel: { vi: 'đồng đội / giải', en: 'per team award' },
    color: '#8EA8B8',
    ribbon: '#245861',
    extras: {
      vi: 'Giấy chứng nhận BTC + Quà tặng BTC',
      en: 'Official BTC Certificate + BTC Gift',
    },
  },
  {
    id: 'third',
    rank: { vi: '03 Giải Ba', en: '3 Third Prizes' },
    amount: '20.000.000 VNĐ',
    perLabel: { vi: 'đồng đội / giải', en: 'per team award' },
    color: '#C77A52',
    ribbon: '#5A7D5C',
    extras: {
      vi: 'Giấy chứng nhận BTC + Quà tặng BTC',
      en: 'Official BTC Certificate + BTC Gift',
    },
  },
  {
    id: 'consolation',
    rank: { vi: '04 Giải Khuyến khích', en: '4 Consolation Prizes' },
    amount: '10.000.000 VNĐ',
    perLabel: { vi: 'đồng đội / giải', en: 'per team award' },
    color: '#6C9A8B',
    ribbon: '#E6A92E',
    extras: {
      vi: 'Giấy chứng nhận BTC + Quà tặng BTC',
      en: 'Official BTC Certificate + BTC Gift',
    },
  },
];

export const PERKS = [
  {
    id: 'free',
    icon: 'gift',
    color: '#A9412E',
    title: { vi: 'Tài trợ 100% lệ phí cả 3 vòng', en: '100% Fee Sponsorship' },
    desc: {
      vi: 'Viettel & IIG Việt Nam chi trả toàn bộ bài thi Gmetrix, bài thi quốc tế Pearson – Certiport và cấp chứng chỉ. Không thu bất kỳ khoản phí nào.',
      en: 'Viettel & IIG Vietnam cover Gmetrix exams, official Pearson–Certiport international exams, and certification issuance. Zero fees required.',
    },
  },
  {
    id: 'certs',
    icon: 'award',
    color: '#E6A92E',
    title: { vi: '2 Chứng chỉ quốc tế Pearson – Certiport', en: '2 Global Pearson–Certiport Certs' },
    desc: {
      vi: 'Đạt ≥700/1000 điểm nhận ngay chứng chỉ quốc tế Generative AI Foundations (Vòng 2) và AI – IT Specialist (VCK Phần 1).',
      en: 'Score ≥700/1000 to earn globally recognized Generative AI Foundations (Round 2) and AI–IT Specialist (Finals Part 1) certificates.',
    },
  },
  {
    id: 'training',
    icon: 'book',
    color: '#245861',
    title: { vi: 'Tài liệu ôn & Webinar hướng dẫn miễn phí', en: 'Free Study Guides & Webinars' },
    desc: {
      vi: 'Được BTC cung cấp đề tham khảo, tài liệu ôn luyện chuẩn hóa và chuỗi tập huấn trực tuyến cùng chuyên gia trước mỗi vòng thi.',
      en: 'Official sample exams, structured prep materials, and free live expert training webinars ahead of every round.',
    },
  },
  {
    id: 'ip',
    icon: 'shield',
    color: '#436049',
    title: { vi: 'Bảo vệ dữ liệu & quyền tác giả học sinh', en: 'Privacy & IP Ownership Protected' },
    desc: {
      vi: 'Quyền tác giả dự án thuộc hoàn toàn về thí sinh/nhóm. Dữ liệu chỉ dùng tổ chức thi, tuyệt đối không tiếp thị hay bán khóa học.',
      en: 'Students keep full intellectual property of their projects. Personal data is strictly protected and never used for marketing.',
    },
  },
  {
    id: 'recognition',
    icon: 'sparkles',
    color: '#3F6A8A',
    title: { vi: 'Giấy chứng nhận ở mọi cột mốc', en: 'Certificates at Every Milestone' },
    desc: {
      vi: 'Đạt ≥700 điểm Vòng cơ sở nhận GCN điện tử BTC; mọi thí sinh dự VCK Quốc gia đều được cấp giấy chứng nhận chính thức.',
      en: 'Digital certificate for ≥700 in School Round, plus official organizer certificates for every National Finals participant.',
    },
  },
  {
    id: 'bilingual',
    icon: 'globe',
    color: '#9C4A33',
    title: { vi: 'Tự chọn ngôn ngữ Việt / Anh khi thi lý thuyết', en: 'Choose Vietnamese or English' },
    desc: {
      vi: 'Thí sinh chủ động chọn tiếng Việt hoặc tiếng Anh ở Vòng 1, Vòng 2 và VCK Phần 1 (chỉ Phần 2 Dự án AI dùng tiếng Anh).',
      en: 'Pick Vietnamese or English for Rounds 1, 2, and Finals Part 1. Only the Finals Part 2 team AI project is conducted in English.',
    },
  },
];

export const DOMAINS: DomainInfo[] = [
  // Track 1: Generative AI Foundations (4 official domains)
  {
    id: 'gen-1',
    track: 'genai',
    index: 1,
    title: { vi: 'Phương pháp và mô hình Generative AI', en: 'Generative AI Methods & Models' },
    shortTitle: { vi: 'Mô hình Gen AI', en: 'Gen AI Models' },
    color: '#245861',
    weightPercent: 25,
    description: {
      vi: 'Khái niệm LLM, diffusion, token, context window, nhiệt độ (temperature), hallucination và cách AI tạo sinh hoạt động.',
      en: 'LLMs, diffusion models, tokens, context windows, temperature, hallucinations, and how generative systems produce outputs.',
    },
  },
  {
    id: 'gen-2',
    track: 'genai',
    index: 2,
    title: { vi: 'Kỹ thuật Prompt / tương tác với công cụ AI', en: 'Prompting & AI Tool Interaction' },
    shortTitle: { vi: 'Kỹ thuật Prompt', en: 'Prompting' },
    color: '#A9412E',
    weightPercent: 25,
    description: {
      vi: 'Cấu trúc prompt hiệu quả (vai trò, ngữ cảnh, định dạng), zero-shot/few-shot, chain-of-thought và tinh chỉnh lặp.',
      en: 'Effective prompt anatomy (role, context, format), zero/few-shot, chain-of-thought, and iterative refinement.',
    },
  },
  {
    id: 'gen-3',
    track: 'genai',
    index: 3,
    title: { vi: 'Đạo đức, pháp lý và tác động xã hội', en: 'Ethics, Legal & Social Impact' },
    shortTitle: { vi: 'Đạo đức & Pháp lý', en: 'Ethics & Legal' },
    color: '#436049',
    weightPercent: 25,
    description: {
      vi: 'Thiên kiến (bias), quyền riêng tư, bản quyền, deepfake, minh bạch nguồn trích dẫn và sử dụng AI có trách nhiệm.',
      en: 'Bias mitigation, privacy, copyright, deepfakes, disclosure, and responsible AI stewardship.',
    },
  },
  {
    id: 'gen-4',
    track: 'genai',
    index: 4,
    title: { vi: 'Ứng dụng thực tế và triển khai', en: 'Real-World Applications & Deployment' },
    shortTitle: { vi: 'Ứng dụng thực tế', en: 'Applications' },
    color: '#E2A32D',
    weightPercent: 25,
    description: {
      vi: 'Tích hợp AI vào học tập, sáng tạo nội dung, tự động hóa công việc, kiểm chứng đầu ra (human-in-the-loop) và đo lường giá trị.',
      en: 'Applying AI in learning, productivity, RAG grounding, human-in-the-loop verification, and evaluating ROI.',
    },
  },
  // Track 2: AI - IT Specialist (6 official domains)
  {
    id: 'its-1',
    track: 'ai-its',
    index: 1,
    title: { vi: 'Xác định bài toán AI', en: 'AI Problem Definition' },
    shortTitle: { vi: 'Xác định bài toán', en: 'Problem Def.' },
    color: '#245861',
    weightPercent: 15,
    description: {
      vi: 'Chuyển bài toán thực tế thành phân loại, hồi quy, phân cụm hoặc học tăng cường; chọn thước đo thành công phù hợp.',
      en: 'Framing business/school problems as classification, regression, clustering, or RL with aligned metrics.',
    },
  },
  {
    id: 'its-2',
    track: 'ai-its',
    index: 2,
    title: { vi: 'Thu thập và biến đổi dữ liệu', en: 'Data Collection & Transformation' },
    shortTitle: { vi: 'Dữ liệu & Làm sạch', en: 'Data Prep' },
    color: '#3F6A8A',
    weightPercent: 20,
    description: {
      vi: 'Xử lý dữ liệu thiếu, ngoại lai, chuẩn hóa (normalization), chia train/validation/test và tránh rò rỉ dữ liệu.',
      en: 'Missing values, outliers, scaling, train/val/test splitting, and preventing data leakage.',
    },
  },
  {
    id: 'its-3',
    track: 'ai-its',
    index: 3,
    title: { vi: 'Kỹ thuật đặc trưng (Feature Engineering)', en: 'Feature Engineering' },
    shortTitle: { vi: 'Đặc trưng', en: 'Features' },
    color: '#A9412E',
    weightPercent: 15,
    description: {
      vi: 'One-hot encoding, trích xuất đặc trưng, giảm chiều (PCA), lựa chọn đặc trưng quan trọng và tránh overfitting.',
      en: 'Encoding categoricals, feature extraction, dimensionality reduction, selection, and relevance.',
    },
  },
  {
    id: 'its-4',
    track: 'ai-its',
    index: 4,
    title: { vi: 'Thuật toán và mô hình AI', en: 'AI Algorithms & Models' },
    shortTitle: { vi: 'Thuật toán & Mô hình', en: 'Algorithms' },
    color: '#E2A32D',
    weightPercent: 20,
    description: {
      vi: 'Học có giám sát/không giám sát, cây quyết định, hồi quy tuyến tính/logistic, k-means, mạng nơ-ron, siêu tham số.',
      en: 'Supervised vs unsupervised, decision trees, regression, k-means, neural nets, and hyperparameter tuning.',
    },
  },
  {
    id: 'its-5',
    track: 'ai-its',
    index: 5,
    title: { vi: 'Tính toàn vẹn và triển khai ứng dụng', en: 'Application Integration & Deployment' },
    shortTitle: { vi: 'Đánh giá & Triển khai', en: 'Deployment' },
    color: '#436049',
    weightPercent: 15,
    description: {
      vi: 'Ma trận nhầm lẫn, Precision/Recall/F1, ROC-AUC, đạo đức AI, bảo mật API và đóng gói mô hình vào sản phẩm.',
      en: 'Confusion matrix, Precision/Recall/F1, model cards, API serving, fairness, and robust deployment.',
    },
  },
  {
    id: 'its-6',
    track: 'ai-its',
    index: 6,
    title: { vi: 'Bảo trì và giám sát AI trong vận hành', en: 'Maintaining & Monitoring AI in Production' },
    shortTitle: { vi: 'Giám sát & Bảo trì', en: 'Monitoring' },
    color: '#9C5A46',
    weightPercent: 15,
    description: {
      vi: 'Phát hiện trôi dữ liệu (data drift), trôi khái niệm (concept drift), vòng phản hồi người dùng và tái huấn luyện định kỳ.',
      en: 'Detecting data/concept drift, tracking latency & accuracy degradation, human feedback, and retraining.',
    },
  },
];

export const OFFICIAL_FAQS = [
  {
    q: {
      vi: 'Tham gia có mất tiền không? Có bắt buộc mua mã luyện thi không?',
      en: 'Does participation cost anything? Do students need to buy practice codes?',
    },
    a: {
      vi: 'Hoàn toàn MIỄN PHÍ 100%. Viettel & IIG Việt Nam tài trợ toàn bộ bài thi, chứng chỉ và giải thưởng. BTC nghiêm cấm việc thu phí, tổ chức ôn luyện thu tiền hoặc yêu cầu mua tài liệu/mã luyện thi.',
      en: '100% FREE. Viettel & IIG Vietnam sponsor all exams, certificates, and prizes. Charging fees, paid prep classes, or selling materials/codes is strictly prohibited under official rules.',
    },
  },
  {
    q: {
      vi: 'Kết quả cuộc thi có dùng để cộng điểm tuyển sinh hoặc thi đua không?',
      en: 'Do results grant admission bonus points or teacher/school rankings?',
    },
    a: {
      vi: 'Không. Theo Điều 2 Thể lệ, kết quả cuộc thi KHÔNG dùng trong tuyển sinh, KHÔNG cộng điểm ưu tiên/khuyến khích và KHÔNG dùng đánh giá thi đua đối với học sinh, giáo viên hay cơ sở giáo dục. Tuy nhiên chứng chỉ quốc tế Pearson – Certiport vẫn là minh chứng năng lực giá trị toàn cầu.',
      en: 'No. Under Article 2, competition results are NOT used for admissions, bonus points, or evaluation rankings. However, earned Pearson–Certiport certificates remain valuable global credentials of AI competence.',
    },
  },
  {
    q: {
      vi: 'Vòng thi cấp cơ sở thi cá nhân hay theo nhóm?',
      en: 'Is the School Round individual or team-based?',
    },
    a: {
      vi: 'Thí sinh làm bài cá nhân trên máy tính có Internet (bài Gmetrix Gen AI). Sau đó, dựa trên điểm và thời gian làm bài, nhà trường lập nhóm 3–5 thí sinh/nhóm (tối đa 15 nhóm/trường) để dự Vòng loại Quốc gia.',
      en: 'Students take the Gmetrix Gen AI exam individually online. Based on scores and completion time, schools form teams of 3–5 students (up to 15 teams/school) for the National Qualifier.',
    },
  },
  {
    q: {
      vi: 'Có được đổi ngôn ngữ (Việt/Anh) giữa chừng khi đang thi không?',
      en: 'Can I switch languages (Vietnamese/English) after starting the exam?',
    },
    a: {
      vi: 'Không. Sau khi đã mở bài thi, thí sinh không thể thay đổi ngôn ngữ. Riêng Vòng chung kết Quốc gia – Phần 2 (Sáng tạo Dự án AI trong 180 phút) bắt buộc thực hiện bằng tiếng Anh.',
      en: 'No. Once an exam session starts, the language is locked. Finals Part 2 (180-min AI Project Creation) is conducted exclusively in English.',
    },
  },
  {
    q: {
      vi: 'Học sinh dưới 18 tuổi đăng ký cần những lưu ý gì?',
      en: 'What is required when students under 18 register?',
    },
    a: {
      vi: 'Phải tham gia trên tinh thần tự nguyện và có sự đồng ý rõ ràng của cha mẹ hoặc người giám hộ về việc dự thi cũng như xử lý dữ liệu cá nhân theo mẫu của BTC.',
      en: 'Participation must be voluntary with explicit parent/guardian consent for both competition entry and personal data processing under the official BTC form.',
    },
  },
  {
    q: {
      vi: 'Website này có phải cổng nộp chính thức của IIG Việt Nam không?',
      en: 'Is this website the official IIG Vietnam submission portal?',
    },
    a: {
      vi: 'Đây là cổng nội bộ nhà trường để học sinh ôn luyện thử nghiệm (mô phỏng đủ 6 dạng câu hỏi theo Thể lệ) và đăng ký nguyện vọng. Nhà trường sẽ rà soát, xuất danh sách theo biểu mẫu BM01 và gửi email về Aiorbehind@iigvietnam.edu.vn muộn nhất 10/01/2027.',
      en: 'This is a school portal for mock testing (simulating all 6 official question types) and internal student registration. Your school consolidates entries into Form BM01 and emails Aiorbehind@iigvietnam.edu.vn by Jan 10, 2027.',
    },
  },
];

export const EXAM_RULES_CHECKLIST = [
  { vi: 'Có mặt đúng giờ, không ra khỏi phòng thi khi chưa được giám thị cho phép.', en: 'Arrive on time; remain inside until permitted by the proctor.' },
  { vi: 'Xuất trình giấy tờ tùy thân có ảnh (CCCD, Căn cước, hộ chiếu hoặc thẻ học sinh).', en: 'Present valid photo ID (National ID, passport, or student card).' },
  { vi: 'Không mang tư trang, tài liệu, điện thoại, đồng hồ, bút, giấy nháp, chìa khóa, ví, USB.', en: 'No personal items, notes, devices, watches, pens, scratch paper, keys, wallets, or USBs.' },
  { vi: 'Không ghi âm, chụp ảnh và không sao chép nội dung phần mềm ra khỏi khu vực thi.', en: 'No recording, photography, or copying exam software content outside the room.' },
];
