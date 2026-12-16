import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Coins,
  Copy,
  Download,
  Eye,
  Gift,
  Link2,
  Search,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { api } from '../../api/client';
import { resolveAmbassadorAvatar } from '../../data/b2aPagesContent';
import { AmbassadorProfilePage } from '../../pages/AmbassadorProfilePage';
import { B2AImpactPage } from '../../pages/B2AImpactPage';
import { EcosystemPage } from '../../pages/EcosystemPage';
import {
  Ambassador,
  AmbassadorDashboard,
  AmbassadorTab,
  AuthUser,
  B2AAnalytics,
  CustomerTab,
  Order,
  OrderStatus,
  Product,
  Voucher,
} from '../../types';
import {
  buildReferralLink,
  computeEffectiveProductPrice,
  computeEstimatedCommission,
  DEFAULT_GIFT_COMMISSION_RATE,
  FALLBACK_PRODUCT_IMAGE,
  formatDateTime,
  formatVND,
  GIFT_STATUS_META,
  ORDER_STATUS_META,
} from '../../utils/format';

interface AmbassadorPortalViewProps {
  activeTab: AmbassadorTab;
  onTabChange: (tab: AmbassadorTab) => void;
  ambassadors: Ambassador[];
  products: Product[];
  vouchers: Voucher[];
  b2aAnalytics?: B2AAnalytics | null;
  currentUser: AuthUser;
  onProfileUpdated?: (updated: Ambassador) => Promise<void> | void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

export const AmbassadorPortalView: React.FC<AmbassadorPortalViewProps> = ({
  activeTab,
  onTabChange,
  ambassadors,
  products,
  vouchers,
  b2aAnalytics = null,
  currentUser,
  onProfileUpdated,
  notify,
}) => {
  const ambassadorCode = useMemo(() => {
    if (currentUser.ambassadorCode) return currentUser.ambassadorCode;
    return ambassadors[0]?.code ?? 'AMB-UEHGREEN';
  }, [currentUser.ambassadorCode, ambassadors]);

  const ownAmbassadorProfile = useMemo(
    () =>
      ambassadors.find((a) => a.code.toLowerCase() === ambassadorCode.toLowerCase()) ??
      ambassadors[0] ??
      null,
    [ambassadors, ambassadorCode]
  );

  const [dashboard, setDashboard] = useState<AmbassadorDashboard | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [orderQuery, setOrderQuery] = useState('');
  const [curatedCategoryFilter, setCuratedCategoryFilter] = useState<string>('ALL');
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  const loadDashboard = useCallback(
    async (code: string) => {
      if (!code) return;
      setLoading(true);
      try {
        const res = await api.getAmbassadorDashboard(code);
        setDashboard(res);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Không thể tải Dashboard Đại sứ';
        notify('error', 'Lỗi tải dữ liệu Đại sứ', msg);
      } finally {
        setLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    void loadDashboard(ambassadorCode);
  }, [ambassadorCode, loadDashboard]);

  const curatedProducts = useMemo(() => {
    if (!dashboard) return [];
    const ids = dashboard.ambassador.curatedProductIds ?? [];
    return products.filter((p) => ids.includes(p.id));
  }, [dashboard, products]);

  const filteredCuratedProducts = useMemo(() => {
    if (curatedCategoryFilter === 'ALL') return curatedProducts;
    return curatedProducts.filter((p) => p.category === curatedCategoryFilter);
  }, [curatedProducts, curatedCategoryFilter]);

  const filteredReferredOrders = useMemo(() => {
    const list = dashboard?.referredOrders ?? [];
    const q = orderQuery.trim().toLowerCase();
    return list.filter((order) => {
      if (orderStatusFilter !== 'ALL' && order.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        order.orderCode.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.includes(q)
      );
    });
  }, [dashboard?.referredOrders, orderStatusFilter, orderQuery]);

  const handleCopyCode = (codeOverride?: string) => {
    const code = codeOverride ?? dashboard?.ambassador.code;
    if (!code) return;
    void navigator.clipboard?.writeText(code);
    notify(
      'success',
      `Đã sao chép mã ${code}`,
      'Chia sẻ mã này cho khách hàng hoặc CLB để nhận ưu đãi đối tác và ghi nhận hoa hồng.'
    );
  };

  const handleCopyReferralLink = (codeOverride?: string) => {
    const code = codeOverride ?? dashboard?.ambassador.code;
    if (!code) return;
    const url = buildReferralLink(code);
    void navigator.clipboard?.writeText(url);
    notify('success', `Đã sao chép Link giới thiệu ${code}`, url);
  };

  const handleExportOrdersCsv = () => {
    if (filteredReferredOrders.length === 0) {
      notify('info', 'Không có đơn hàng để xuất CSV');
      return;
    }
    const header = ['MaDon', 'KhachHang', 'SDT', 'TamTinh', 'ThucThu', 'TrangThai', 'HoaHong', 'NgayTao'];
    const rows = filteredReferredOrders.map((o) => [
      o.orderCode,
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerPhone,
      o.subtotal,
      o.finalTotal,
      o.status,
      o.commissionAmount,
      o.createdAt,
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `don-hang-dai-su-${ambassadorCode.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify('success', 'Đã xuất bảng đơn hàng CSV');
  };

  const handleInternalB2ANav = (targetTab: CustomerTab) => {
    if (targetTab === 'ecosystem') onTabChange('ecosystem');
    else if (targetTab === 'b2a-impact') onTabChange('b2a-impact');
    else if (targetTab === 'products') {
      setCuratedCategoryFilter('ALL');
      onTabChange('curated');
    } else onTabChange('overview');
  };

  // Dedicated B2A Ecosystem & B2A Impact views strictly inside Ambassador Portal
  if (activeTab === 'ecosystem') {
    return (
      <EcosystemPage
        products={products}
        ambassadors={ambassadors}
        vouchers={vouchers}
        selectedAmbassador={ownAmbassadorProfile}
        viewerRole="ambassador"
        onSelectAmbassador={(amb) => {
          handleCopyCode(amb.code);
          onTabChange('curated');
        }}
        onNavigateTab={handleInternalB2ANav}
        onOpenAmbassadorPortal={() => onTabChange('overview')}
        notify={notify}
      />
    );
  }

  if (activeTab === 'profile') {
    return (
      <AmbassadorProfilePage
        currentUser={currentUser}
        dashboard={dashboard}
        products={products}
        loading={loading}
        onRefreshDashboard={() => loadDashboard(ambassadorCode)}
        onProfileUpdated={onProfileUpdated}
        onNavigateTab={onTabChange}
        notify={notify}
      />
    );
  }

  if (activeTab === 'b2a-impact') {
    return (
      <B2AImpactPage
        products={products}
        ambassadors={ambassadors}
        vouchers={vouchers}
        b2aAnalytics={b2aAnalytics}
        selectedAmbassador={ownAmbassadorProfile}
        viewerRole="ambassador"
        onSelectAmbassador={(amb) => {
          handleCopyCode(amb.code);
          onTabChange('curated');
        }}
        onJumpToCategory={(cat) => {
          setCuratedCategoryFilter(cat);
          onTabChange('curated');
        }}
        onNavigateTab={handleInternalB2ANav}
        onOpenAmbassadorPortal={() => onTabChange('overview')}
        notify={notify}
      />
    );
  }

  return (
    <div className="space-y-7">
      {/* Top Ambassador Profile Header */}
      <div
        className="rounded-[30px] p-6 text-white shadow-[0_24px_60px_rgba(45,12,152,0.2)] sm:p-8"
        style={{
          background: 'radial-gradient(circle at 20% 20%, #5e27f7 0%, #4315cc 55%, #2b0b96 100%)',
        }}
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            {dashboard && (
              <img
                src={resolveAmbassadorAvatar(dashboard.ambassador)}
                alt={dashboard.ambassador.name}
                className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-2 ring-[#ffce2b]"
              />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                  <Award className="h-3.5 w-3.5 text-[#ffce2b]" />
                  Portal Đại sứ Thương hiệu B2A2C
                </span>
                {dashboard && (
                  <span className="rounded-full bg-[#ffce2b] px-2.5 py-0.5 text-xs font-semibold text-[#14121a]">
                    {dashboard.tier} • Hoa hồng {dashboard.ambassador.commissionRate}%
                  </span>
                )}
              </div>
              <h1 className="mt-2 font-display text-2xl font-light tracking-[-0.9px] sm:text-3xl">
                {dashboard ? dashboard.ambassador.name : 'Đang tải hồ sơ Đại sứ...'}
              </h1>
              {dashboard && (
                <p className="mt-1 text-xs text-white/80">
                  Mã định danh:{' '}
                  <strong className="font-mono text-[#ffce2b]">{dashboard.ambassador.code}</strong> •
                  SĐT đăng ký: <strong className="font-mono">{dashboard.ambassador.phone}</strong> •{' '}
                  {dashboard.ambassador.email}
                </p>
              )}
            </div>
          </div>

          {dashboard && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleCopyCode()}
                className="inline-flex items-center gap-1.5 rounded-[13px] bg-white/15 px-3.5 py-2.5 text-xs font-medium text-white transition hover:bg-white/25"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy mã {dashboard.ambassador.code}</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopyReferralLink()}
                className="inline-flex items-center gap-1.5 rounded-[13px] bg-[#ffce2b] px-3.5 py-2.5 text-xs font-semibold text-[#14121a] transition hover:bg-[#f5c218]"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Copy Link (?ref)</span>
              </button>
              <button
                type="button"
                onClick={() => onTabChange('curated')}
                className="inline-flex items-center gap-1.5 rounded-[13px] bg-[#ff6bab] px-4 py-2.5 text-xs font-medium text-white shadow-sm transition hover:bg-[#ff559d]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Góc Tuyển Chọn ({curatedProducts.length})</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {loading || !dashboard ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-[24px] bg-[#f7f7f9]" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Stat Cards shown on Overview */}
          {activeTab === 'overview' && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col justify-between rounded-[24px] bg-[#ffce2b] p-5 text-[#14121a]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">Doanh thu Đơn Hoàn Thành</span>
                  <TrendingUp className="h-4 w-4" />
                </div>
                <p className="mt-3 font-display text-2xl font-light tracking-[-1px] sm:text-3xl">
                  {formatVND(dashboard.completedNetRevenue)}
                </p>
                <p className="mt-2 text-xs opacity-80">
                  Tổng gộp giới thiệu: {formatVND(dashboard.referredGrossSubtotal)}
                </p>
              </div>

              <div className="flex flex-col justify-between rounded-[24px] bg-[#ff6bab] p-5 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">
                    Hoa hồng Bán lẻ ({dashboard.ambassador.commissionRate}%)
                  </span>
                  <Coins className="h-4 w-4" />
                </div>
                <p className="mt-3 font-display text-2xl font-light tracking-[-1px] sm:text-3xl">
                  {formatVND(dashboard.earnedCommission)}
                </p>
                <p className="mt-2 text-xs text-white/90">
                  {dashboard.completedOrdersCount} hoàn thành • {dashboard.pendingOrdersCount} chờ xử
                  lý • {dashboard.cancelledOrdersCount} đã hủy
                </p>
              </div>

              <div className="flex flex-col justify-between rounded-[24px] bg-[#f7f7f9] p-5 text-[#14121a] ring-1 ring-[#ecebf0]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6f6d78]">
                    Hoa hồng Set Quà Đã Chốt ({DEFAULT_GIFT_COMMISSION_RATE}%)
                  </span>
                  <Gift className="h-4 w-4 text-[#fa7921]" />
                </div>
                <p className="mt-3 font-display text-2xl font-light tracking-[-1px] sm:text-3xl">
                  {formatVND(dashboard.giftServiceCommission)}
                </p>
                <p className="mt-2 text-xs text-[#6f6d78]">
                  Dự kiến chờ chốt: {formatVND(dashboard.pendingGiftCommission ?? 0)} (
                  {dashboard.referredGiftRequests.length} dự án)
                </p>
              </div>

              <div className="flex flex-col justify-between rounded-[24px] bg-[#5e27f7] p-5 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">Tổng Quỹ Hoa Hồng Khả Dụng</span>
                  <ShoppingBag className="h-4 w-4 text-[#ffce2b]" />
                </div>
                <p className="mt-3 font-display text-2xl font-light tracking-[-1px] sm:text-3xl">
                  {formatVND(dashboard.totalPayoutEligible)}
                </p>
                <p className="mt-2 text-xs text-white/85">
                  Chờ đối soát: {formatVND(dashboard.pendingCommission)}
                </p>
              </div>
            </div>
          )}

          {/* Referred Retail Orders (shown on 'overview' and 'orders') */}
          {(activeTab === 'overview' || activeTab === 'orders') && (
            <div className="rounded-[28px] bg-[#f7f7f9] p-6 ring-1 ring-[#ecebf0]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-normal tracking-[-0.5px] text-[#14121a]">
                    Đơn hàng Khách mua qua mã {dashboard.ambassador.code} ({filteredReferredOrders.length}/
                    {dashboard.totalReferredOrders})
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6f6d78]">
                    Theo dõi trạng thái đơn hàng giới thiệu, doanh thu thực thu và hoa hồng ghi nhận.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9e9ca8]" />
                    <input
                      type="text"
                      value={orderQuery}
                      onChange={(e) => setOrderQuery(e.target.value)}
                      placeholder="Tìm mã đơn / khách..."
                      className="w-44 rounded-full border border-[#e2e1e8] bg-white py-1.5 pl-8 pr-3 text-xs text-[#14121a] outline-none focus:border-[#5e27f7]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleExportOrdersCsv}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-[#14121a] ring-1 ring-[#e2e1e8] transition hover:ring-[#5e27f7]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Xuất CSV</span>
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {(['ALL', 'PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        orderStatusFilter === st
                          ? 'bg-[#14121a] text-white'
                          : 'bg-white text-[#6f6d78] ring-1 ring-[#ecebf0] hover:text-[#14121a]'
                      }`}
                    >
                      {st === 'ALL' ? 'Tất cả' : ORDER_STATUS_META[st].label}
                    </button>
                  )
                )}
              </div>

              {filteredReferredOrders.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#6f6d78]">
                  Chưa có đơn hàng nào khớp bộ lọc hiện tại.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto rounded-[20px] bg-white p-3 ring-1 ring-[#ecebf0]">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-[#ecebf0] text-xs uppercase text-[#6f6d78]">
                      <tr>
                        <th className="px-3 py-2.5">Mã đơn</th>
                        <th className="px-3 py-2.5">Khách hàng</th>
                        <th className="px-3 py-2.5">Tạm tính</th>
                        <th className="px-3 py-2.5">Thực thu</th>
                        <th className="px-3 py-2.5">Trạng thái</th>
                        <th className="px-3 py-2.5 text-right">Hoa hồng ghi nhận</th>
                        <th className="px-3 py-2.5 text-right">Chi tiết</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ecebf0]">
                      {filteredReferredOrders.map((order) => {
                        const meta = ORDER_STATUS_META[order.status];
                        return (
                          <tr key={order.id} className="hover:bg-[#f7f7f9]/60">
                            <td className="px-3 py-3 font-mono font-semibold text-[#14121a]">
                              {order.orderCode}
                            </td>
                            <td className="px-3 py-3">
                              <p className="font-medium text-[#14121a]">{order.customerName}</p>
                              <p className="font-mono text-xs text-[#6f6d78]">
                                {order.customerPhone} • {formatDateTime(order.createdAt)}
                              </p>
                            </td>
                            <td className="px-3 py-3 text-[#6f6d78]">
                              {formatVND(order.subtotal)}
                            </td>
                            <td className="px-3 py-3 font-medium text-[#14121a]">
                              {formatVND(order.finalTotal)}
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                                {meta.label}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-right font-display font-semibold text-[#ff559d]">
                              {formatVND(order.commissionAmount)}
                            </td>
                            <td className="px-3 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setDetailOrder(order)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#f7f7f9] text-[#3a3745] transition hover:bg-[#5e27f7] hover:text-white"
                                aria-label={`Xem đơn ${order.orderCode}`}
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Referred Custom Gift Set Projects (shown on 'overview') */}
          {activeTab === 'overview' && (
            <div className="rounded-[28px] bg-[#f7f7f9] p-6">
              <h2 className="font-display text-xl font-normal tracking-[-0.5px] text-[#14121a]">
                Dự án Set Quà Sen Thiết Kế Riêng do Đại sứ Kết nối (
                {dashboard.referredGiftRequests.length})
              </h2>
              {dashboard.referredGiftRequests.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#6f6d78]">
                  Chưa có yêu cầu thiết kế set quà sự kiện nào gắn mã Đại sứ này.
                </p>
              ) : (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {dashboard.referredGiftRequests.map((req) => {
                    const meta = GIFT_STATUS_META[req.status];
                    return (
                      <div
                        key={req.id}
                        className="rounded-[20px] bg-white p-4 ring-1 ring-[#ecebf0]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#5e27f7]">
                            {req.requestCode}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-sm font-medium text-[#14121a]">{req.occasion}</h3>
                        <p className="mt-0.5 text-xs text-[#6f6d78]">
                          Đơn vị:{' '}
                          <strong className="text-[#14121a]">
                            {req.organizationName || req.requesterName}
                          </strong>{' '}
                          ({req.quantity} set × {formatVND(req.budgetPerSet)})
                        </p>
                        <div className="mt-3 flex items-center justify-between border-t border-[#ecebf0] pt-2.5 text-xs">
                          <span className="text-[#6f6d78]">
                            Tổng dự án:{' '}
                            <strong className="text-[#14121a]">
                              {formatVND(req.estimatedTotal)}
                            </strong>
                          </span>
                          <span className="font-semibold text-[#ff559d]">
                            Hoa hồng 8%: {formatVND(req.estimatedCommission)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Curated Referral Product Showcase inside Ambassador Portal ('curated' tab) */}
          {activeTab === 'curated' && (
            <div className="rounded-[28px] bg-[#f7f7f9] p-6 ring-1 ring-[#ecebf0]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-normal tracking-[-0.5px] text-[#14121a]">
                    Danh mục Sản phẩm Sen Đại sứ Tuyển chọn ({filteredCuratedProducts.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6f6d78]">
                    Chia sẻ mã{' '}
                    <strong className="font-mono text-[#5e27f7]">{dashboard.ambassador.code}</strong>{' '}
                    để khách hàng nhận ưu đãi -{dashboard.ambassador.partnerDiscountRate}% (tối đa 50.000đ) và bạn
                    nhận {dashboard.ambassador.commissionRate}% hoa hồng thực thu.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {curatedCategoryFilter !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setCuratedCategoryFilter('ALL')}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-[#14121a] ring-1 ring-[#e2e1e8]"
                    >
                      Đang lọc: {curatedCategoryFilter}
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopyReferralLink()}
                    className="inline-flex items-center gap-1.5 rounded-[12px] bg-white px-3.5 py-2 text-xs font-medium text-[#14121a] ring-1 ring-[#e2e1e8] transition hover:ring-[#5e27f7]"
                  >
                    <Link2 className="h-3.5 w-3.5 text-[#5e27f7]" />
                    <span>Sao chép Link</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyCode()}
                    className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#5e27f7] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#4c1ae1]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Sao chép mã {dashboard.ambassador.code}</span>
                  </button>
                </div>
              </div>

              {filteredCuratedProducts.length === 0 ? (
                <div className="mt-5 rounded-[20px] bg-white p-8 text-center ring-1 ring-[#ecebf0]">
                  <p className="text-sm font-medium text-[#14121a]">
                    Chưa có sản phẩm nào trong Góc Tuyển Chọn{curatedCategoryFilter !== 'ALL' ? ` thuộc nhóm ${curatedCategoryFilter}` : ''}.
                  </p>
                  <div className="mt-3 flex justify-center gap-2">
                    {curatedCategoryFilter !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => setCuratedCategoryFilter('ALL')}
                        className="btn-outline-pill !py-1.5 !text-xs"
                      >
                        Xem tất cả tuyển chọn
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onTabChange('profile')}
                      className="btn-violet !py-1.5 !text-xs"
                    >
                      Chọn sản phẩm trong Hồ sơ
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {filteredCuratedProducts.map((product) => {
                    const discountedPrice = computeEffectiveProductPrice(
                      product.price,
                      dashboard.ambassador.partnerDiscountRate
                    );
                    const estCommission = computeEstimatedCommission(
                      discountedPrice,
                      dashboard.ambassador.commissionRate
                    );
                    return (
                      <div
                        key={product.id}
                        className="flex flex-col justify-between overflow-hidden rounded-[22px] bg-white p-3.5 ring-1 ring-[#ecebf0]"
                      >
                        <div>
                          <div className="aspect-[4/3] overflow-hidden rounded-[16px] bg-[#f5f5f7]">
                            <img
                              src={product.imageUrl || FALLBACK_PRODUCT_IMAGE}
                              alt={product.name}
                              onError={(e) => {
                                if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                                  e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                                }
                              }}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <span className="mt-2.5 inline-block text-[11px] font-medium text-[#6f6d78]">
                            {product.category}
                          </span>
                          <h3 className="mt-0.5 line-clamp-2 text-sm font-medium text-[#14121a]">
                            {product.name}
                          </h3>
                        </div>

                        <div className="mt-3 space-y-1.5 border-t border-[#ecebf0] pt-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[#6f6d78]">Giá qua Đại sứ:</span>
                            <span className="font-semibold text-[#14121a]">
                              {formatVND(discountedPrice)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[#6f6d78]">Hoa hồng ước tính:</span>
                            <span className="font-semibold text-[#d42672]">
                              +{formatVND(estCommission)}/SP
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {detailOrder && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#100d1c]/60 p-4 backdrop-blur-sm"
              onClick={() => setDetailOrder(null)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`Chi tiết đơn ${detailOrder.orderCode}`}
                className="w-full max-w-lg rounded-[26px] bg-white p-6 shadow-2xl ring-1 ring-[#ecebf0]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between border-b border-[#ecebf0] pb-3">
                  <div>
                    <h3 className="font-mono text-base font-bold text-[#14121a]">
                      Đơn giới thiệu {detailOrder.orderCode}
                    </h3>
                    <p className="text-xs text-[#6f6d78]">
                      {detailOrder.customerName} ({detailOrder.customerPhone}) •{' '}
                      {formatDateTime(detailOrder.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailOrder(null)}
                    aria-label="Đóng chi tiết đơn"
                    className="rounded-full p-1.5 text-[#6f6d78] hover:bg-[#f7f7f9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 divide-y divide-[#ecebf0] text-xs">
                  {detailOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between py-2">
                      <span className="text-[#14121a]">
                        {item.productName} × <strong>{item.quantity}</strong>
                      </span>
                      <span className="font-mono font-semibold text-[#14121a]">
                        {formatVND(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#ecebf0] pt-3 text-xs">
                  <span className="text-[#6f6d78]">
                    Thực thu: <strong className="text-[#14121a]">{formatVND(detailOrder.finalTotal)}</strong>
                  </span>
                  <span className="font-semibold text-[#ff559d]">
                    Hoa hồng: {formatVND(detailOrder.commissionAmount)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
