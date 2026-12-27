import React from 'react';
import { Award, ClipboardList, Home, LogOut, Menu, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { ActiveTab, Lang, StudentProfile } from '../types';
import type { FirebaseUser } from '../lib/firebase';
import { WoodenButton } from './FeltPrimitives';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  registrationCount: number;
  user: FirebaseUser | null;
  profile: StudentProfile | null;
  authLoading?: boolean;
  onGoogleLogin: () => void;
  onEditProfile: () => void;
  onLogout: () => void;
}

const GoogleGlyph: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
    />
  </svg>
);

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  lang,
  onLangChange,
  registrationCount,
  user,
  profile,
  authLoading = false,
  onGoogleLogin,
  onEditProfile,
  onLogout,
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
        <div className="flex items-center gap-2">
          {/* Google Sign-In Felt Button */}
          {user ? (
            <div className="hidden sm:flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-2xl bg-cream-light text-espresso border-2 border-cream-edge shadow-[0_3px_0_#C3B297]">
              <button
                type="button"
                onClick={onEditProfile}
                title={lang === 'vi' ? 'Đổi tên & Khóa (K32–K34)' : 'Edit name & cohort'}
                className="flex items-center gap-1.5 text-left hover:opacity-80 transition-opacity"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={profile?.displayName ?? user.displayName ?? 'Google user'}
                    className="w-7 h-7 rounded-xl object-cover border border-espresso/20"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <WoodenButton size={22} color="#24646B" threadColor="#FBF7F0" />
                )}
                <span className="text-xs font-extrabold max-w-[105px] truncate">
                  {profile?.displayName || user.displayName || user.email?.split('@')[0]}
                </span>
                <span className="px-1.5 py-0.5 rounded-lg bg-terracotta text-cream-light text-[10px] font-extrabold">
                  {profile?.cohort || 'Chọn K'}
                </span>
              </button>
              <button
                onClick={onLogout}
                title={lang === 'vi' ? 'Đăng xuất' : 'Sign out'}
                className="p-1 rounded-lg text-terracotta hover:bg-terracotta-soft transition-colors"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onGoogleLogin}
              disabled={authLoading}
              className="hidden sm:inline-flex felt-btn items-center gap-1.5 px-3.5 py-2 bg-cream-light text-espresso text-xs font-extrabold"
            >
              <GoogleGlyph />
              <span>{lang === 'vi' ? 'Google' : 'Sign in'}</span>
            </button>
          )}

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
        <div className="lg:hidden border-t border-dashed border-cream-light/20 bg-stage-deep px-4 py-3 space-y-2">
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

          {user ? (
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-cream-light text-espresso">
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onEditProfile();
                }}
                className="flex items-center gap-2 text-xs font-extrabold truncate"
              >
                <span className="truncate">
                  {profile?.displayName || user.displayName || user.email}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-terracotta text-cream-light text-[10px] shrink-0">
                  {profile?.cohort || 'Chọn K'}
                </span>
              </button>
              <button
                onClick={onLogout}
                className="text-xs font-extrabold text-terracotta inline-flex items-center gap-1 shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                {lang === 'vi' ? 'Đăng xuất' : 'Sign out'}
              </button>
            </div>
          ) : (
            <button
              onClick={onGoogleLogin}
              className="felt-btn w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-cream-light text-espresso font-extrabold text-sm"
            >
              <GoogleGlyph />
              {lang === 'vi' ? 'Đăng nhập bằng Google' : 'Sign in with Google'}
            </button>
          )}
        </div>
      )}
    </header>
  );
};
