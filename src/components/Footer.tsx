import React from 'react';
import { ExternalLink, Phone } from 'lucide-react';
import { COMPETITION_FACTS } from '../data/competition';
import type { Lang } from '../types';

interface FooterProps {
  lang: Lang;
}

export const Footer: React.FC<FooterProps> = ({ lang }) => {
  return (
    <footer className="felt-surface-stage text-cream-light py-10 border-t-4 border-mustard print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-2.5">
          <div className="font-display font-bold text-xl flex items-center gap-2.5">
            <img
              src="./images/laiberlab-logo.jpg"
              alt={lang === 'vi' ? 'Logo LaiberLab chữ L vải nỉ xanh' : 'LaiberLab sky-blue felt L logo'}
              className="w-7 h-7 rounded-lg object-cover border border-cream-light/30 shadow-felt-sm shrink-0"
            />
            AI or Behind {COMPETITION_FACTS.season}
          </div>
          <p className="text-xs text-cream-light/80 leading-relaxed">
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
            <a
              href={`tel:${COMPETITION_FACTS.hotline}`}
              className="hover:text-mustard transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mustard rounded"
            >
              {COMPETITION_FACTS.hotline}
            </a>
          </div>
        </div>
        <div className="space-y-2 text-xs text-cream-light/85">
          <div className="font-bold text-mustard uppercase tracking-wider mb-2">
            {lang === 'vi' ? 'Liên kết chính thức' : 'Official Links'}
          </div>
          <div className="flex flex-col gap-1.5">
            <a
              href={COMPETITION_FACTS.officialSite}
              target="_blank"
              rel="noreferrer"
              className="hover:text-mustard inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mustard rounded w-fit"
            >
              {COMPETITION_FACTS.officialSite} <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={COMPETITION_FACTS.bm01Url}
              target="_blank"
              rel="noreferrer"
              className="hover:text-mustard inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mustard rounded w-fit"
            >
              {lang === 'vi' ? 'Biểu mẫu BM01 (Cấp cơ sở)' : 'Form BM01 (School Round)'}{' '}
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={COMPETITION_FACTS.bm02Url}
              target="_blank"
              rel="noreferrer"
              className="hover:text-mustard inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mustard rounded w-fit"
            >
              {lang === 'vi' ? 'Biểu mẫu BM02 (Vòng loại QG)' : 'Form BM02 (National Qualifier)'}{' '}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-5 border-t border-dashed border-cream-light/20 text-center text-[11px] text-cream-light/70">
        {lang === 'vi'
          ? `Cổng ôn thi thử & đăng ký nội bộ trường THPT · Dữ liệu lưu trực tiếp trên máy chủ Cloud Firestore. Tham chiếu CV ${COMPETITION_FACTS.docNumber}.`
          : `Internal school mock exam & registration portal · Data stored exclusively on Cloud Firestore. Based on Notice ${COMPETITION_FACTS.docNumber}.`}
      </div>
    </footer>
  );
};
