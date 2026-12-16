import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  ChevronDown,
  ClipboardList,
  Compass,
  Copy,
  Gift,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Orbit,
  Package,
  PackageSearch,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  AdminTab,
  Ambassador,
  AmbassadorTab,
  AuthUser,
  CustomerTab,
} from '../types';
import { ThemeMode } from '../hooks/useTheme';
import { ROLE_DISPLAY_META } from '../utils/rbacRouter';
import { LotusLogo } from './LotusLogo';
import { CompactThemeButton, ThemeSwitcher } from './ThemeSwitcher';

interface NavbarProps {
  currentUser: AuthUser | null;
  customerTab: CustomerTab;
  onCustomerTabChange: (tab: CustomerTab) => void;
  ambassadorTab: AmbassadorTab;
  onAmbassadorTabChange: (tab: AmbassadorTab) => void;
  adminTab: AdminTab;
  onAdminTabChange: (tab: AdminTab) => void;
  onGoHome: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  cartCount: number;
  onOpenCart: () => void;
  selectedAmbassador?: Ambassador | null;
  onCopyReferralCode?: (code: string) => void;
  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  onThemeChange: (mode: ThemeMode) => void;
}

const CUSTOMER_NAV_ITEMS: {
  id: CustomerTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'store', label: 'Khám phá', icon: Compass },
  { id: 'products', label: 'Sản phẩm', icon: ShoppingBag },
  { id: 'ambassadors', label: 'Góc Đại sứ', icon: Sparkles },
  { id: 'gift-service', label: 'Set Quà', icon: Gift },
  { id: 'lookup', label: 'Tra cứu', icon: PackageSearch },
  { id: 'profile', label: 'Hồ sơ', icon: User },
];

const AMBASSADOR_NAV_ITEMS: {
  id: AmbassadorTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Portal Đại sứ', icon: Award },
  { id: 'orders', label: 'Đơn & Dự án', icon: ClipboardList },
  { id: 'ecosystem', label: 'Hệ sinh thái', icon: Orbit },
  { id: 'b2a-impact', label: 'Hiệu quả B2A', icon: BarChart3 },
  { id: 'curated', label: 'Góc Tuyển Chọn', icon: Sparkles },
  { id: 'profile', label: 'Hồ sơ', icon: User },
];

const ADMIN_NAV_ITEMS: {
  id: AdminTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'products', label: 'Sản phẩm', icon: Package },
  { id: 'orders', label: 'Đơn hàng', icon: ClipboardList },
  { id: 'ambassadors', label: 'Đại sứ & Hoa hồng', icon: Award },
  { id: 'users', label: 'Người dùng', icon: Users },
  { id: 'gift-requests', label: 'Dự án Set Quà', icon: Gift },
  { id: 'profile', label: 'Hồ sơ', icon: User },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  customerTab,
  onCustomerTabChange,
  ambassadorTab,
  onAmbassadorTabChange,
  adminTab,
  onAdminTabChange,
  onGoHome,
  onOpenAuth,
  onLogout,
  cartCount,
  onOpenCart,
  selectedAmbassador,
  onCopyReferralCode,
  themeMode,
  resolvedTheme,
  onThemeChange,
}) => {
  const userRole = currentUser?.role ?? null;
  const isGuestOrCustomer = userRole === null || userRole === 'CUSTOMER';
  const roleMeta = userRole ? ROLE_DISPLAY_META[userRole] : null;

  const [navTheme, setNavTheme] = useState<'default' | 'scrolled-light' | 'on-purple'>('default');
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      const sy = window.scrollY;
      const indigoEl = document.getElementById('indigoShowcase');
      if (isGuestOrCustomer && customerTab === 'store' && indigoEl) {
        const rect = indigoEl.getBoundingClientRect();
        if (rect.top <= 80 && rect.bottom >= 115) {
          setNavTheme('on-purple');
          return;
        }
      }
      if (sy > 18) {
        setNavTheme('scrolled-light');
      } else {
        setNavTheme('default');
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isGuestOrCustomer, customerTab]);

  useEffect(() => {
    if (!profileOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileOpen]);

  const themeClass =
    navTheme === 'on-purple'
      ? 'on-purple'
      : navTheme === 'scrolled-light'
        ? 'scrolled-light'
        : '';

  const avatarBadgeClass =
    userRole === 'ADMIN'
      ? 'bg-[#111827] text-[#FACC15]'
      : userRole === 'AMBASSADOR'
        ? 'bg-[#ffeef5] text-[#c81e68]'
        : 'bg-[#F5F3FF] text-[#6D28D9]';

  const rolePillClass =
    userRole === 'ADMIN'
      ? 'bg-[#111827] text-white'
      : userRole === 'AMBASSADOR'
        ? 'bg-[#ffeef5] text-[#c81e68]'
        : 'bg-[#F5F3FF] text-[#6D28D9]';

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
  };

  return (
    <header className={`topbar-wrap ${themeClass}`}>
      {/* STRICT SINGLE-ROW HORIZONTAL BAR (Centered Pill Bar via 3-Column Grid on lg+) */}
      <nav
        className="mx-auto flex w-full max-w-[1440px] flex-nowrap items-center justify-between gap-2 whitespace-nowrap xl:gap-4"
        aria-label="Điều hướng chính LotusShop"
      >
        {/* Left: Unified Brand Logo (lotus) */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onGoHome();
              setMobileMenuOpen(false);
            }}
            className="brand-logo inline-flex shrink-0 items-center transition hover:opacity-80"
            aria-label="Trang chính lotus"
          >
            <LotusLogo size="md" />
          </button>

          {isGuestOrCustomer && selectedAmbassador && (
            <button
              type="button"
              onClick={onOpenCart}
              title={`Đang kích hoạt ưu đãi đối tác -${selectedAmbassador.partnerDiscountRate}% từ ${selectedAmbassador.name}`}
              className="hidden shrink-0 items-center gap-1 rounded-full bg-[#ffeef5] px-2 py-0.5 text-[11px] font-medium text-[#d42672] ring-1 ring-[#fbcfe3] transition hover:bg-[#fcd5e6] sm:inline-flex"
            >
              <Award className="h-3 w-3 text-[#ff559d]" />
              <span className="hidden xl:inline">{selectedAmbassador.code}</span>
              <span className="xl:hidden">{selectedAmbassador.code.replace(/^AMB-/, '')}</span>
              <span className="rounded-full bg-[#ff6bab] px-1.5 text-[10px] font-semibold text-white">
                -{selectedAmbassador.partnerDiscountRate}%
              </span>
            </button>
          )}
        </div>

        {/* Center: Strictly Role-Filtered Single-Row Pill Navigation */}
        <div className="no-scrollbar hidden min-w-0 flex-1 flex-nowrap items-center justify-center overflow-x-auto px-0.5 lg:flex">
          {isGuestOrCustomer && (
            <div className="nav-pill-bar" role="tablist" aria-label="Điều hướng Cửa hàng">
              {CUSTOMER_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = customerTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onCustomerTabChange(item.id)}
                    className={`nav-pill-btn !px-2 !py-1.5 !text-[12px] xl:!px-3 xl:!text-[13px] ${active ? 'active' : ''}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {userRole === 'AMBASSADOR' && (
            <div className="nav-pill-bar" role="tablist" aria-label="Điều hướng Portal Đại sứ">
              {AMBASSADOR_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = ambassadorTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onAmbassadorTabChange(item.id)}
                    className={`nav-pill-btn ${
                      active ? '!bg-[#ff6bab] !text-white font-medium shadow-sm' : ''
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {userRole === 'ADMIN' && (
            <div className="nav-pill-bar" role="tablist" aria-label="Điều hướng Quản trị">
              {ADMIN_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = adminTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onAdminTabChange(item.id)}
                    className={`nav-pill-btn ${
                      active ? '!bg-[#F5F3FF] !text-[#6D28D9] font-semibold shadow-sm' : ''
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Theme + Auth / Profile Dropdown + Cart (Guest & Customer only) + Mobile Hamburger */}
        <div className="flex shrink-0 flex-nowrap items-center gap-2 whitespace-nowrap">
          <CompactThemeButton
            themeMode={themeMode}
            resolvedTheme={resolvedTheme}
            onChange={onThemeChange}
          />
          {currentUser && roleMeta ? (
            <div className="relative shrink-0" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-gray-200 bg-white pl-1.5 pr-3 text-left text-[13px] font-medium text-[#111827] shadow-sm transition hover:border-[#7C3AED]/50"
              >
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${avatarBadgeClass}`}
                >
                  {userRole === 'ADMIN' ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    getInitials(currentUser.fullName)
                  )}
                </span>
                <span className="hidden max-w-[115px] truncate sm:inline xl:max-w-[135px]">
                  {currentUser.fullName}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-[#6B7280] transition-transform duration-200 ${
                    profileOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-2 w-72 origin-top-right whitespace-normal rounded-2xl border border-gray-200 bg-white p-2 shadow-[0_20px_50px_rgba(17,14,32,0.14)]"
                >
                  <div className="rounded-xl bg-[#F9FAFB] px-3.5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${rolePillClass}`}
                      >
                        {roleMeta.badgeLabel}
                      </span>
                      {currentUser.ambassadorCode && (
                        <span className="font-mono text-[10.5px] font-semibold text-[#c81e68]">
                          {currentUser.ambassadorCode}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold text-[#111827]">
                      {currentUser.fullName}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-[#6B7280]">
                      @{currentUser.username}
                      {currentUser.phone ? ` • ${currentUser.phone}` : ''}
                    </p>
                  </div>

                  <div className="my-1.5 space-y-0.5">
                    {userRole === 'CUSTOMER' && (
                      <>
                        {selectedAmbassador && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setProfileOpen(false);
                              onOpenCart();
                            }}
                            className="flex w-full items-center justify-between rounded-xl bg-[#fff3f8] px-3 py-2 text-xs font-medium text-[#c81e68] transition hover:bg-[#ffe4ef]"
                          >
                            <span className="flex items-center gap-2">
                              <Award className="h-3.5 w-3.5" />
                              <span>Mã Đại sứ: {selectedAmbassador.code}</span>
                            </span>
                            <span className="rounded-full bg-[#ff6bab] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                              -{selectedAmbassador.partnerDiscountRate}%
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileOpen(false);
                            onCustomerTabChange('profile');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#374151] transition hover:bg-[#F5F3FF] hover:text-[#6D28D9]"
                        >
                          <User className="h-3.5 w-3.5 text-[#6D28D9]" />
                          <span>Hồ sơ &amp; Thành viên</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileOpen(false);
                            onCustomerTabChange('lookup');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#374151] transition hover:bg-[#F9FAFB]"
                        >
                          <ClipboardList className="h-3.5 w-3.5 text-[#6B7280]" />
                          <span>Đơn hàng của tôi</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileOpen(false);
                            onOpenCart();
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[#374151] transition hover:bg-[#F9FAFB]"
                        >
                          <span className="flex items-center gap-2.5">
                            <ShoppingBag className="h-3.5 w-3.5 text-[#6B7280]" />
                            <span>Giỏ hàng</span>
                          </span>
                          <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-semibold text-[#111827]">
                            {cartCount}
                          </span>
                        </button>
                      </>
                    )}

                    {userRole === 'AMBASSADOR' && (
                      <>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileOpen(false);
                            onAmbassadorTabChange('profile');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#374151] transition hover:bg-[#ffeef5] hover:text-[#c81e68]"
                        >
                          <User className="h-3.5 w-3.5 text-[#c81e68]" />
                          <span>Hồ sơ Đại sứ</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileOpen(false);
                            onAmbassadorTabChange('overview');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#374151] transition hover:bg-[#F9FAFB]"
                        >
                          <Award className="h-3.5 w-3.5 text-[#c81e68]" />
                          <span>Portal &amp; Hoa hồng Đại sứ</span>
                        </button>
                        {currentUser.ambassadorCode && onCopyReferralCode && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setProfileOpen(false);
                              onCopyReferralCode(currentUser.ambassadorCode!);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#374151] transition hover:bg-[#F9FAFB]"
                          >
                            <Copy className="h-3.5 w-3.5 text-[#6B7280]" />
                            <span>Sao chép mã {currentUser.ambassadorCode}</span>
                          </button>
                        )}
                      </>
                    )}

                    {userRole === 'ADMIN' && (
                      <>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileOpen(false);
                            onAdminTabChange('profile');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#374151] transition hover:bg-[#F5F3FF] hover:text-[#6D28D9]"
                        >
                          <User className="h-3.5 w-3.5 text-[#7C3AED]" />
                          <span>Hồ sơ Quản trị</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileOpen(false);
                            onAdminTabChange('dashboard');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#374151] transition hover:bg-[#F5F3FF] hover:text-[#6D28D9]"
                        >
                          <LayoutDashboard className="h-3.5 w-3.5 text-[#7C3AED]" />
                          <span>Vào khu vực Quản trị</span>
                        </button>
                      </>
                    )}
                  </div>

                  <div className="my-1.5 border-t border-gray-200 pt-1.5">
                    <ThemeSwitcher
                      themeMode={themeMode}
                      resolvedTheme={resolvedTheme}
                      onChange={onThemeChange}
                    />
                  </div>

                  <div className="my-1 border-t border-gray-200" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#c81e68] transition hover:bg-[#fff0f6]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenAuth}
                className="nav-login-text inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-4 text-[13px] font-medium text-[#111827] transition hover:border-[#7C3AED] hover:bg-[#F5F3FF] hover:text-[#6D28D9]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Đăng nhập</span>
              </button>
            </div>
          )}

          {isGuestOrCustomer && (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Mở giỏ hàng"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#111827] px-4 text-[13px] font-medium text-white shadow-sm transition hover:bg-[#6D28D9]"
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Giỏ hàng</span>
              <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FACC15] px-1.5 text-[10.5px] font-bold leading-none text-[#111827]">
                {cartCount}
              </span>
            </button>
          )}

          {/* Mobile Hamburger Menu (< lg) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-[#111827] shadow-sm transition hover:border-[#7C3AED] lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Responsive Mobile Menu Drawer (< lg) */}
      {mobileMenuOpen && (
        <div className="mt-3 rounded-2xl border border-gray-200 bg-white p-2.5 shadow-[0_16px_40px_rgba(17,14,32,0.1)] lg:hidden">
          {isGuestOrCustomer && (
            <div className="grid grid-cols-2 gap-1.5">
              {CUSTOMER_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = customerTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onCustomerTabChange(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                      active
                        ? 'bg-[#F5F3FF] font-semibold text-[#6D28D9]'
                        : 'text-[#374151] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {userRole === 'AMBASSADOR' && (
            <div className="grid grid-cols-2 gap-1.5">
              {AMBASSADOR_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = ambassadorTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onAmbassadorTabChange(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                      active
                        ? 'bg-[#ffeef5] text-[#c81e68]'
                        : 'text-[#374151] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {userRole === 'ADMIN' && (
            <div className="grid grid-cols-2 gap-1.5">
              {ADMIN_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = adminTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onAdminTabChange(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                      active
                        ? 'bg-[#F5F3FF] font-semibold text-[#6D28D9]'
                        : 'text-[#374151] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </header>
  );
};
