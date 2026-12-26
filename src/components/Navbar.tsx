import React from 'react';
import { Award, ClipboardList, Home, Menu, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { ActiveTab, Lang } from '../types';
import { WoodenButton } from './FeltPrimitives';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  registrationCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  lang,
  onLangChange,
  registrationCount,
}) => {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navItems: { id: ActiveTab; label: { vi: string; en: string }; icon: React.ReactNode; badge?: string | number }[] = [
    { id: 'home', label: { vi: 'Giới thiệu', en: 'Overview' }, icon: <Home className="w-4 h-4" /> },
    { id: 'exam', label: { vi: 'Thi thử AI', en: 'Mock Exam' }, icon: <Sparkles className="w-4 h-4" />, badge: '6 dạng' },
    { id: 'register', label: { vi: 'Đăng ký', en: 'Register' }, icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'admin', label: { vi: 'Quản trị / BM01', en: 'Admin / BM01' }, icon: <ShieldCheck className="w-4 h-4" />, badge: registrationCount || undefined },
  ];

  const handleNav = (id: ActiveTab) => {
    onTabChange(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 felt-surface-stage border-b-2 border-stage-deep/80 shadow-[0_4px_18px_rgba(12,43,48,0.28)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-[72px] flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 group focus:outline-none text-left"
        >
          <div className="relative w-10 h-10 rounded-xl bg-terracotta flex items-center justify-center shadow-[0_3px_0_#8F3524] group-hover:-translate-y-0.5 transition-transform">
            <span className="absolute inset-[3px] rounded-lg border border-dashed border-cream-light/60 pointer-events-none" />
            <Award className="w-5 h-5 text-cream-light" />
          </div>
          <div className="leading-tight">
            <div className="font-display font-bold text-lg md:text-xl text-cream-light tracking-tight flex items-center gap-1.5">
              AI or Behind
              <span className="hidden sm:inline-block font-hand text-[11px] font-bold bg-mustard text-espresso px-2 py-0.5 rounded-full -rotate-2">
                26–27
              </span>
            </div>
            <div className="text-[11px] text-cream-light/70 font-medium hidden sm:block">
              {lang === 'vi' ? 'Cổng ôn thi & đăng ký trường THPT' : 'School Mock Exam & Registration Hub'}
            </div>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-2 bg-stage-deep/65 p-1.5 rounded-2xl border-2 border-dashed border-cream-light/25 shadow-[inset_0_2px_6px_rgba(0,0,0,0.28)]">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`felt-nav-tab px-4 py-2 text-sm font-bold flex items-center gap-2 ${
                  active
                    ? 'felt-nav-tab-active'
                    : 'felt-nav-tab-idle text-cream-light/85 hover:text-cream-light hover:bg-stage-soft/45'
                }`}
              >
                {active && <WoodenButton size={14} color="#D25A43" threadColor="#FFF6E5" />}
                {item.icon}
                <span>{item.label[lang]}</span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border border-dashed ${
                      active
                        ? 'bg-terracotta text-cream-light border-cream-light/60'
                        : 'bg-mustard text-espresso border-espresso/30'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          {/* Language Switch — sewn two-button cloth toggle */}
          <div
            className="flex items-center gap-1 bg-stage-deep/85 p-1 rounded-2xl border-2 border-dashed border-cream-light/25 shadow-[inset_0_2px_4px_rgba(0,0,0,0.28)]"
            role="group"
            aria-label="Language"
          >
            {(['vi', 'en'] as Lang[]).map((code) => (
              <button
                key={code}
                onClick={() => onLangChange(code)}
                className={`px-2.5 py-1 rounded-xl text-xs font-extrabold uppercase transition-all ${
                  lang === code
                    ? 'felt-btn bg-mustard text-espresso !border !border-espresso/20 !shadow-[0_3px_0_#9F6D10]'
                    : 'text-cream-light/70 hover:text-cream-light'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          <button
            onClick={() => handleNav('register')}
            className="hidden sm:inline-flex lg:hidden felt-btn items-center gap-1.5 px-4 py-2 rounded-2xl bg-terracotta text-cream-light text-xs font-bold"
          >
            <WoodenButton size={14} color="#E5A931" threadColor="#2B231D" />
            {lang === 'vi' ? 'Đăng ký' : 'Register'}
          </button>

          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl bg-stage-mid/80 text-cream-light border border-dashed border-cream-light/25"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-dashed border-cream-light/20 bg-stage-deep px-4 py-3 space-y-1.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-semibold text-sm ${
                  active
                    ? 'bg-cream-light text-espresso shadow-felt-sm'
                    : 'text-cream-light/90 hover:bg-stage-mid/60'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label[lang]}
                </span>
                {item.badge !== undefined && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-mustard text-espresso">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
