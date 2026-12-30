import React from 'react';
import { ClipboardList, Home, Lock, LogOut, Menu, ShieldCheck, Sparkles, X } from 'lucide-react';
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
  isAdmin: boolean;
  authLoading?: boolean;
  onGoogleLogin: () => void;
  onOpenProfileSetup: () => void;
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
  isAdmin,
  authLoading = false,
  onGoogleLogin,
  onOpenProfileSetup,
  onLogout,
}) => {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const menuButtonRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const navItems: {
    id: ActiveTab;
    label: { vi: string; en: string };
    icon: React.ReactNode;
    badge?: string | number;
  }[] = [
    { id: 'home', label: { vi: 'Giới thiệu', en: 'Overview' }, icon: <Home className="w-4 h-4 shrink-0" /> },
    { id: 'exam', label: { vi: 'Thi thử AI', en: 'Mock Exam' }, icon: <Sparkles className="w-4 h-4 shrink-0" />, badge: lang === 'vi' ? '6 dạng' : '6 types' },
    { id: 'register', label: { vi: 'Đăng ký', en: 'Register' }, icon: <ClipboardList className="w-4 h-4 shrink-0" /> },
    ...(isAdmin
      ? [
          {
            id: 'admin' as ActiveTab,
            label: { vi: 'Quản trị', en: 'Admin' },
            icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
            badge: registrationCount || undefined,
          },
        ]
      : []),
  ];

  const handleNav = (id: ActiveTab) => {
    onTabChange(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isLocked = Boolean(profile?.locked && profile?.cohort && profile?.className);

  return (
    <header className="sticky top-0 z-40 felt-surface-stage border-b-2 border-stage-deep/80 shadow-[0_4px_18px_rgba(12,43,48,0.28)]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 md:h-[72px] flex items-center justify-between gap-2.5">
        {/* Brand */}
        <button
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mustard rounded-xl text-left shrink-0"
        >
          <img
            src="./images/laiberlab-logo.jpg"
            alt={
              lang === 'vi'
                ? 'Logo LaiberLab chữ L vải nỉ xanh da trời'
                : 'LaiberLab sky-blue felt L logo'
            }
            className="w-10 h-10 md:w-11 md:h-11 rounded-xl object-cover border-2 border-cream-light/85 shadow-[0_3px_0_#1E5E8C] group-hover:-translate-y-0.5 group-hover:-rotate-2 transition-transform shrink-0"
          />
          <div className="leading-tight">
            <div className="font-display font-bold text-base md:text-lg text-cream-light tracking-tight flex items-center gap-1.5 whitespace-nowrap">
              AI or Behind
              <span className="hidden xl:inline-block font-hand text-[11px] font-bold bg-mustard text-espresso px-2 py-0.5 rounded-full -rotate-2">
                26–27
              </span>
            </div>
            <div className="text-[11px] text-cream-light/70 font-medium hidden sm:block whitespace-nowrap">
              {lang === 'vi' ? 'LaiberLab · THPT' : 'LaiberLab · High School'}
            </div>
          </div>
        </button>

        {/* Desktop Nav — single-line felt patches */}
        <nav className="hidden lg:flex items-center gap-1.5 bg-stage-deep/65 p-1.5 rounded-2xl border-2 border-dashed border-cream-light/25 shadow-[inset_0_2px_6px_rgba(0,0,0,0.28)] shrink-0">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`felt-nav-tab px-2.5 xl:px-3.5 py-2 text-xs xl:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  active
                    ? 'felt-nav-tab-active'
                    : 'felt-nav-tab-idle text-cream-light/85 hover:text-cream-light hover:bg-stage-soft/45'
                }`}
              >
                {active && <WoodenButton size={13} color="#D25A43" threadColor="#FFF6E5" />}
                {item.icon}
                <span>{item.label[lang]}</span>
                {item.badge !== undefined && (
                  <span
                    className={`hidden xl:inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-terracotta-dark text-cream-light'
                        : 'bg-mustard text-espresso'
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
        <div className="flex items-center gap-2 shrink-0">
          {/* Google User / Sign-In */}
          {user ? (
            <div className="hidden sm:flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-2xl bg-cream-light text-espresso border-2 border-cream-edge shadow-[0_3px_0_#C3B297] shrink-0">
              {isLocked ? (
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={profile?.displayName ?? (lang === 'vi' ? 'Ảnh đại diện' : 'User avatar')}
                      className="w-7 h-7 rounded-xl object-cover border border-espresso/20 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <WoodenButton size={20} color="#24646B" threadColor="#FBF7F0" />
                  )}
                  <span className="text-xs font-extrabold max-w-[76px] xl:max-w-[108px] truncate">
                    {profile?.displayName}
                  </span>
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-terracotta-dark text-cream-light text-[10px] font-extrabold whitespace-nowrap">
                    <Lock className="w-2.5 h-2.5" />
                    {profile?.className || profile?.cohort}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenProfileSetup}
                  className="flex items-center gap-1.5 whitespace-nowrap hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stage rounded-lg"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName ?? 'User'}
                      className="w-7 h-7 rounded-xl object-cover border border-espresso/20 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <WoodenButton size={20} color="#24646B" threadColor="#FBF7F0" />
                  )}
                  <span className="text-xs font-extrabold max-w-[100px] truncate">
                    {profile?.displayName || user.displayName || user.email?.split('@')[0]}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-lg bg-mustard text-espresso text-[10px] font-extrabold whitespace-nowrap">
                    {lang === 'vi' ? 'Chọn lớp' : 'Pick class'}
                  </span>
                </button>
              )}
              <button
                onClick={onLogout}
                title={lang === 'vi' ? 'Đăng xuất' : 'Sign out'}
                className="p-2 -mr-1 rounded-lg text-terracotta-dark hover:bg-terracotta-soft transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                aria-label={lang === 'vi' ? 'Đăng xuất' : 'Sign out'}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onGoogleLogin}
              disabled={authLoading}
              className="hidden sm:inline-flex felt-btn items-center gap-1.5 px-3.5 py-2 bg-cream-light text-espresso text-xs font-extrabold whitespace-nowrap shrink-0"
            >
              <GoogleGlyph />
              <span>{lang === 'vi' ? 'Đăng nhập' : 'Sign in'}</span>
            </button>
          )}

          {/* Clean single-pill Language Switch */}
          <div
            className="flex items-center bg-stage-deep/85 p-1 rounded-xl border border-cream-light/25 shrink-0"
            role="group"
            aria-label={lang === 'vi' ? 'Ngôn ngữ giao diện' : 'Language'}
          >
            {(['vi', 'en'] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={lang === code}
                onClick={() => onLangChange(code)}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold uppercase whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mustard ${
                  lang === code
                    ? 'bg-mustard text-espresso shadow-[0_2px_0_#9F6D10]'
                    : 'text-cream-light/70 hover:text-cream-light'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          {/* Mobile Hamburger */}
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            className="lg:hidden p-2 rounded-xl bg-stage-mid/80 text-cream-light border border-dashed border-cream-light/25 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mustard"
            aria-label={lang === 'vi' ? 'Đóng/mở menu điều hướng' : 'Toggle navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div
          id="mobile-nav-menu"
          className="lg:hidden border-t border-dashed border-cream-light/20 bg-stage-deep px-4 py-3 space-y-2"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-semibold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mustard ${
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
              {isLocked ? (
                <div className="flex items-center gap-2 text-xs font-extrabold truncate">
                  <span className="truncate">{profile?.displayName}</span>
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-terracotta-dark text-cream-light text-[10px] shrink-0">
                    <Lock className="w-2.5 h-2.5" />
                    {profile?.className}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenProfileSetup();
                  }}
                  className="flex items-center gap-2 text-xs font-extrabold truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stage rounded-lg"
                >
                  <span className="truncate">
                    {profile?.displayName || user.displayName || user.email}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-mustard text-espresso text-[10px] shrink-0">
                    {lang === 'vi' ? 'Chọn lớp' : 'Pick class'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="text-xs font-extrabold text-terracotta-dark inline-flex items-center gap-1 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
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
