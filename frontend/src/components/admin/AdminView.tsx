import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  LogOut,
  Menu,
  RefreshCw,
  ServerCrash,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import {
  AdminAmbassador,
  AdminTab,
  AdminUser,
  AuthUser,
  DashboardSummary,
  GiftSetRequest,
  Order,
  OrderStatus,
  Product,
  Voucher,
} from '../../types';
import { ThemeMode } from '../../hooks/useTheme';
import { LotusLogo } from '../LotusLogo';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { AmbassadorManagement } from './AmbassadorManagement';
import { DashboardOverview } from './DashboardOverview';
import { GiftRequestManagement } from './GiftRequestManagement';
import { OrderManagement } from './OrderManagement';
import { ProductManagement } from './ProductManagement';
import { UserManagement } from './UserManagement';
import { VoucherManagement } from './VoucherManagement';
import { AdminProfileView } from '../profile/AdminProfileView';

interface AdminViewProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  currentUser: AuthUser;
  onUserUpdated?: (user: AuthUser) => void;
  onLogout: () => void;
  backendError: string | null;
  summary: DashboardSummary | null;
  products: Product[];
  orders: Order[];
  vouchers: Voucher[];
  ambassadors: AdminAmbassador[];
  users: AdminUser[];
  giftRequests: GiftSetRequest[];
  loading: boolean;
  onDataChanged: () => Promise<void> | void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  onThemeChange: (mode: ThemeMode) => void;
}

interface AdminNavItem {
  id: AdminTab;
  label: string;
  pageTitle: string;
  pageSubtitle: string;
  badge?: number;
}

export const AdminView: React.FC<AdminViewProps> = ({
  activeTab,
  onTabChange,
  currentUser,
  onUserUpdated,
  onLogout,
  backendError,
  summary,
  products,
  orders,
  vouchers,
  ambassadors,
  users,
  giftRequests,
  loading,
  onDataChanged,
  notify,
  themeMode,
  resolvedTheme,
  onThemeChange,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [productInitialStockFilter, setProductInitialStockFilter] = useState<'ALL' | 'LOW'>('ALL');
  const [orderInitialStatusFilter, setOrderInitialStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const profileRef = useRef<HTMLDivElement | null>(null);

  const navigateAdminTab = (tab: AdminTab) => {
    if (tab !== 'products') setProductInitialStockFilter('ALL');
    if (tab !== 'orders') setOrderInitialStatusFilter('ALL');
    onTabChange(tab);
  };

  useEffect(() => {
    if (!profileOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [profileOpen]);

  const navItems: AdminNavItem[] = [
    {
      id: 'dashboard',
      label: 'Tổng quan',
      pageTitle: 'Tổng quan',
      pageSubtitle: 'Theo dõi chỉ số doanh thu, đơn hàng, sản phẩm và đối tác B2A2C',
    },
    {
      id: 'products',
      label: 'Sản phẩm',
      pageTitle: 'Quản lý Sản phẩm',
      pageSubtitle: 'Danh mục sản phẩm Sen, giá bán và tồn kho thời gian thực',
      badge: products.length,
    },
    {
      id: 'orders',
      label: 'Đơn hàng',
      pageTitle: 'Quản lý Đơn hàng',
      pageSubtitle: 'Xem chi tiết đơn hàng, thông tin Đại sứ và điều phối trạng thái',
      badge: orders.length,
    },
    {
      id: 'ambassadors',
      label: 'Đại sứ',
      pageTitle: 'Đại sứ & Hoa hồng',
      pageSubtitle: 'Quản lý doanh số B2A2C, tỷ lệ hoa hồng và trạng thái hoạt động',
      badge: ambassadors.length,
    },
    {
      id: 'users',
      label: 'Người dùng',
      pageTitle: 'Quản lý Người dùng',
      pageSubtitle: 'Danh sách tài khoản theo vai trò, phân quyền và khóa/mở khóa',
      badge: users.length,
    },
    {
      id: 'gift-requests',
      label: 'Set Quà',
      pageTitle: 'Dự án Set Quà B2A',
      pageSubtitle: 'Yêu cầu thiết kế hộp quà doanh nghiệp, CLB & báo giá dịch vụ',
      badge: giftRequests.length,
    },
    {
      id: 'vouchers',
      label: 'Voucher',
      pageTitle: 'Quản lý Voucher',
      pageSubtitle: 'Mã giảm giá sự kiện, mức ưu đãi và điều kiện áp dụng',
      badge: vouchers.length,
    },
    {
      id: 'profile',
      label: 'Hồ sơ',
      pageTitle: 'Hồ sơ Quản trị viên',
      pageSubtitle: 'Không gian cá nhân quản trị, chỉ số vận hành và bảng điều phối nhanh',
    },
  ];

  const activeNav = navItems.find((item) => item.id === activeTab) ?? navItems[0];

  const handleManualRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onDataChanged();
      notify('info', 'Đã làm mới dữ liệu', 'Tất cả số liệu quản trị đã được đồng bộ từ cơ sở dữ liệu.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-[#111827]">
      {/* ==================== SINGLE-ROW HORIZONTAL TOP NAVBAR (MATCHING HOMEPAGE) ==================== */}
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <nav
            className="flex h-16 flex-nowrap items-center justify-between gap-2 whitespace-nowrap xl:gap-4"
            aria-label="Điều hướng Quản trị LotusShop"
          >
            {/* Left: Unified lotus Brand Logo */}
            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => {
                  onTabChange('dashboard');
                  setMobileMenuOpen(false);
                }}
                className="brand-logo inline-flex shrink-0 items-center transition hover:opacity-80"
                aria-label="Trang Tổng quan Quản trị lotus"
              >
                <LotusLogo size="md" />
              </button>
            </div>

            {/* Center: Single-Row Horizontal Admin Navigation Tabs */}
            <div className="no-scrollbar hidden min-w-0 flex-1 flex-nowrap items-center justify-center overflow-x-auto lg:flex">
              <div
                className="flex flex-nowrap items-center gap-0.5 rounded-[13px] bg-[#F5F5F7] p-1 whitespace-nowrap"
                role="tablist"
                aria-label="Các phân hệ Quản trị"
              >
                {navItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => navigateAdminTab(item.id)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-[9px] px-2 py-1.5 text-[12px] whitespace-nowrap transition xl:px-2.5 xl:text-[13px] ${
                        isActive
                          ? 'bg-[#F5F3FF] font-semibold text-[#7C3AED] shadow-[0_1px_4px_rgba(124,58,237,0.12)] ring-1 ring-[#EDE9FE]'
                          : 'font-normal text-[#374151] hover:bg-white hover:text-[#7C3AED]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {typeof item.badge === 'number' && (
                        <span
                          className={`inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold leading-none ${
                            isActive
                              ? 'bg-[#EDE9FE] text-[#6D28D9]'
                              : 'bg-white/90 text-[#6B7280]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Compact Refresh + Admin Account Dropdown + Mobile Menu Toggle */}
            <div className="flex shrink-0 flex-nowrap items-center gap-2 whitespace-nowrap">
              <button
                type="button"
                disabled={refreshing || loading}
                onClick={() => void handleManualRefresh()}
                title="Làm mới dữ liệu thực từ cơ sở dữ liệu"
                aria-label="Làm mới dữ liệu quản trị"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-[#374151] shadow-sm transition hover:border-[#7C3AED]/60 hover:text-[#7C3AED] disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing || loading ? 'animate-spin text-[#7C3AED]' : ''}`} />
              </button>

              {/* Admin Profile Dropdown */}
              <div className="relative shrink-0" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white py-1 pl-1.5 pr-2.5 text-left text-xs font-medium text-[#111827] shadow-sm transition hover:border-[#7C3AED]/50"
                >
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#111827] text-[#FACC15]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </span>
                  <span className="hidden max-w-[105px] truncate font-medium sm:inline xl:max-w-[130px]">
                    {currentUser.fullName}
                  </span>
                  <span className="hidden rounded-full bg-[#F5F3FF] px-2 py-0.5 text-[10px] font-semibold text-[#7C3AED] sm:inline">
                    ADMIN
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
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#111827] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#FACC15]">
                        <ShieldCheck className="h-3 w-3" />
                        Quản trị hệ thống (ADMIN)
                      </span>
                      <p className="mt-2 truncate text-sm font-semibold text-[#111827]">
                        {currentUser.fullName}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-[#6B7280]">
                        @{currentUser.username}
                        {currentUser.phone ? ` • ${currentUser.phone}` : ''}
                      </p>
                    </div>

                    <div className="my-1.5 space-y-0.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          onTabChange('profile');
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#374151] transition hover:bg-[#F5F3FF] hover:text-[#6D28D9]"
                      >
                        <User className="h-3.5 w-3.5 text-[#7C3AED]" />
                        <span>Hồ sơ Quản trị</span>
                      </button>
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
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#c81e68] transition hover:bg-[#ffeef5]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Mobile / Tablet Dropdown Menu Toggle (< lg) */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Đóng menu quản trị' : 'Mở menu quản trị'}
                aria-expanded={mobileMenuOpen}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-[#111827] shadow-sm transition hover:border-[#7C3AED] hover:text-[#7C3AED] lg:hidden"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </nav>

          {/* Responsive Top Dropdown Menu (< lg) */}
          {mobileMenuOpen && (
            <div className="pb-3 pt-1 lg:hidden">
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-gray-200 bg-white p-2 shadow-[0_14px_34px_rgba(17,14,32,0.08)] sm:grid-cols-3">
                {navItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onTabChange(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                        isActive
                          ? 'bg-[#F5F3FF] font-semibold text-[#7C3AED]'
                          : 'font-medium text-[#374151] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      {typeof item.badge === 'number' && (
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold ${
                            isActive
                              ? 'bg-[#EDE9FE] text-[#6D28D9]'
                              : 'bg-[#F3F4F6] text-[#6B7280]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* ==================== FULL-WIDTH CENTERED CONTENT AREA (max-w-[1440px]) ==================== */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-10">
        {/* Clean Active Page Heading Strip */}
        {activeTab !== 'profile' && (
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-xl font-bold tracking-[-0.4px] text-[#111827] sm:text-2xl">
                {activeNav.pageTitle}
              </h1>
              <p className="mt-1 text-xs text-[#6B7280] sm:text-sm">{activeNav.pageSubtitle}</p>
            </div>
          </div>
        )}

        {backendError && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#fbc7de] bg-[#ffeef5] p-4 text-[#111827]">
            <div className="flex items-start gap-3">
              <ServerCrash className="mt-0.5 h-5 w-5 shrink-0 text-[#ff559d]" />
              <div className="text-sm">
                <p className="font-semibold text-[#111827]">
                  Chưa kết nối được với API Backend LotusShop
                </p>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  {backendError}. Đảm bảo Spring Boot đang chạy tại cổng 8080.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleManualRefresh()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#6D28D9]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        )}

        <div className="space-y-6">
          {activeTab === 'dashboard' && (
            <DashboardOverview
              summary={summary}
              products={products}
              orders={orders}
              vouchersCount={vouchers.length}
              ambassadors={ambassadors}
              users={users}
              loading={loading}
              onDataChanged={onDataChanged}
              notify={notify}
              onJumpToProducts={() => {
                setProductInitialStockFilter('ALL');
                onTabChange('products');
              }}
              onJumpToLowStock={() => {
                setProductInitialStockFilter('LOW');
                onTabChange('products');
              }}
              onJumpToOrders={() => {
                setOrderInitialStatusFilter('ALL');
                onTabChange('orders');
              }}
              onJumpToOrdersByStatus={(st) => {
                setOrderInitialStatusFilter(st);
                onTabChange('orders');
              }}
              onJumpToAmbassadors={() => onTabChange('ambassadors')}
              onJumpToUsers={() => onTabChange('users')}
              onJumpToVouchers={() => onTabChange('vouchers')}
            />
          )}

          {activeTab === 'products' && (
            <ProductManagement
              products={products}
              initialStockFilter={productInitialStockFilter}
              loading={loading}
              onChanged={onDataChanged}
              notify={notify}
            />
          )}

          {activeTab === 'orders' && (
            <OrderManagement
              orders={orders}
              initialStatusFilter={orderInitialStatusFilter}
              loading={loading}
              onChanged={onDataChanged}
              notify={notify}
            />
          )}

          {activeTab === 'ambassadors' && (
            <AmbassadorManagement
              ambassadors={ambassadors}
              loading={loading}
              onChanged={onDataChanged}
              notify={notify}
            />
          )}

          {activeTab === 'users' && (
            <UserManagement
              users={users}
              ambassadors={ambassadors}
              currentUser={currentUser}
              loading={loading}
              onChanged={onDataChanged}
              notify={notify}
            />
          )}

          {activeTab === 'gift-requests' && (
            <GiftRequestManagement
              giftRequests={giftRequests}
              ambassadors={ambassadors}
              loading={loading}
              onChanged={onDataChanged}
              notify={notify}
            />
          )}

          {activeTab === 'vouchers' && (
            <VoucherManagement
              vouchers={vouchers}
              onVouchersChanged={onDataChanged}
              notify={notify}
            />
          )}

          {activeTab === 'profile' && (
            <AdminProfileView
              currentUser={currentUser}
              onUserUpdated={onUserUpdated}
              summary={summary}
              products={products}
              orders={orders}
              ambassadors={ambassadors}
              users={users}
              giftRequests={giftRequests}
              onNavigateTab={navigateAdminTab}
              onJumpToLowStock={() => {
                setProductInitialStockFilter('LOW');
                onTabChange('products');
              }}
              onJumpToPendingOrders={() => {
                setOrderInitialStatusFilter('PENDING');
                onTabChange('orders');
              }}
              notify={notify}
            />
          )}
        </div>
      </main>

      {/* Subtle Bottom Footer aligned to max-w-[1440px] */}
      <footer className="mt-auto border-t border-gray-200 bg-white/80">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-[12px] text-[#6B7280] sm:px-6 lg:px-10">
          <span>
            <strong className="font-semibold text-[#111827]">lotus</strong> — Khu vực Quản trị Hệ
            sinh thái B2A2C
          </span>
          <span>Spring Boot 3 • Spring Security 6 JWT RBAC • React TypeScript</span>
        </div>
      </footer>
    </div>
  );
};
