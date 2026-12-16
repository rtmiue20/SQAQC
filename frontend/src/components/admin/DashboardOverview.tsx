import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  DollarSign,
  Package,
  RotateCcw,
  ShoppingCart,
  Tag,
  Users,
} from 'lucide-react';
import { api } from '../../api/client';
import {
  AdminAmbassador,
  AdminUser,
  DashboardSummary,
  Order,
  OrderStatus,
  Product,
} from '../../types';
import { formatDateTime, formatVND, ORDER_STATUS_META } from '../../utils/format';
import { ConfirmModal } from '../ConfirmModal';

interface DashboardOverviewProps {
  summary: DashboardSummary | null;
  products: Product[];
  orders: Order[];
  vouchersCount?: number;
  ambassadors: AdminAmbassador[];
  users: AdminUser[];
  loading: boolean;
  onDataChanged?: () => Promise<void> | void;
  notify?: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
  onJumpToProducts: () => void;
  onJumpToLowStock?: () => void;
  onJumpToOrders: () => void;
  onJumpToOrdersByStatus?: (status: OrderStatus) => void;
  onJumpToAmbassadors: () => void;
  onJumpToUsers: () => void;
  onJumpToVouchers?: () => void;
}

type ChartMode = 'daily' | 'category';

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  summary,
  products,
  orders,
  vouchersCount = 0,
  ambassadors,
  users,
  loading,
  onDataChanged,
  notify,
  onJumpToProducts,
  onJumpToLowStock,
  onJumpToOrders,
  onJumpToOrdersByStatus,
  onJumpToAmbassadors,
  onJumpToUsers,
  onJumpToVouchers,
}) => {
  const [chartMode, setChartMode] = useState<ChartMode>('daily');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resettingSeed, setResettingSeed] = useState(false);

  const handleResetSeed = async () => {
    setResettingSeed(true);
    try {
      const res = await api.resetSeedData();
      await onDataChanged?.();
      notify?.('success', 'Đã khôi phục dữ liệu mẫu QA', res.message);
      setResetConfirmOpen(false);
    } catch (err) {
      notify?.(
        'error',
        'Không thể khôi phục dữ liệu mẫu',
        err instanceof Error ? err.message : 'Vui lòng kiểm tra cấu hình app.seed.reset-enabled'
      );
    } finally {
      setResettingSeed(false);
    }
  };

  if (loading || !summary) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-gray-200 bg-white p-5"
            />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl border border-gray-200 bg-white p-6" />
        <div className="h-64 animate-pulse rounded-2xl border border-gray-200 bg-white p-6" />
      </div>
    );
  }

  const maxDailyValue = Math.max(
    1,
    ...summary.dailyRevenue.map((d) => Math.max(d.completedRevenue, d.totalOrderValue))
  );
  const maxCategoryValue = Math.max(1, ...summary.categoryRevenue.map((c) => c.revenue));

  const statusOrder: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'];
  const totalProductsCount = summary.totalProducts ?? products.length;
  const totalUsersCount = summary.totalUsers ?? users.length;
  const totalAmbassadorsCount = summary.totalAmbassadors ?? ambassadors.length;
  const activeAmbassadorsCount =
    summary.activeAmbassadors ?? ambassadors.filter((a) => a.active).length;
  const customerUsersCount =
    summary.totalCustomers ?? users.filter((u) => u.role === 'CUSTOMER').length;
  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* BLOCK 1: KPI ROW (4 Harmonized LotusShop Cards) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6f6d78]">Tổng Doanh Thu (Hoàn thành)</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3eeff] text-[#5e27f7]">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold tracking-[-0.6px] text-[#14121a]">
            {formatVND(summary.totalCompletedRevenue)}
          </p>
          <p className="mt-2 text-xs text-[#6f6d78]">
            AOV: <strong className="font-semibold text-[#14121a]">{formatVND(summary.averageOrderValue)}</strong> •{' '}
            {summary.statusCounts.COMPLETED ?? 0} đơn hoàn tất
          </p>
        </div>

        <button
          type="button"
          onClick={onJumpToOrders}
          className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-[0_2px_10px_rgba(20,18,26,0.03)] transition hover:border-[#5e27f7]/40"
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-xs font-medium text-[#6f6d78]">Tổng Đơn Hàng</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111827] text-[#ffce2b]">
              <ShoppingCart className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.8px] text-[#14121a]">
            {summary.totalOrders}
          </p>
          <p className="mt-2 text-xs text-[#6f6d78]">
            <span className="font-medium text-[#8a6100]">{summary.statusCounts.PENDING ?? 0} chờ</span> •{' '}
            <span className="font-medium text-[#0b5cad]">{summary.statusCounts.CONFIRMED ?? 0} xác nhận</span> •{' '}
            <span className="font-medium text-[#5e27f7]">{summary.statusCounts.SHIPPING ?? 0} đang giao</span>
          </p>
        </button>

        <button
          type="button"
          onClick={onJumpToProducts}
          className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-[0_2px_10px_rgba(20,18,26,0.03)] transition hover:border-[#5e27f7]/40"
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-xs font-medium text-[#6f6d78]">Sản Phẩm &amp; Kho</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff8db] text-[#8a6100]">
              <Package className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.8px] text-[#14121a]">
            {totalProductsCount}
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-xs">
            {summary.lowStockCount > 0 ? (
              <span className="inline-flex items-center gap-1 font-medium text-[#c81e68]">
                <AlertTriangle className="h-3.5 w-3.5" />
                {summary.lowStockCount} sản phẩm sắp hết / hết hàng
              </span>
            ) : (
              <span className="font-medium text-[#0d7a4b]">Tất cả sản phẩm đều đủ kho</span>
            )}
          </p>
        </button>

        <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6f6d78]">Đại Sứ &amp; Khách Hàng</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ffeef5] text-[#ff559d]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <button
              type="button"
              onClick={onJumpToAmbassadors}
              className="inline-flex items-baseline gap-1 hover:underline"
            >
              <span className="font-display text-3xl font-semibold tracking-[-0.8px] text-[#ff559d]">
                {activeAmbassadorsCount}
              </span>
              <span className="text-xs font-medium text-[#6f6d78]">Đại sứ</span>
            </button>
            <span className="text-gray-300">•</span>
            <button
              type="button"
              onClick={onJumpToUsers}
              className="inline-flex items-baseline gap-1 hover:underline"
            >
              <span className="font-display text-3xl font-semibold tracking-[-0.8px] text-[#14121a]">
                {customerUsersCount}
              </span>
              <span className="text-xs font-medium text-[#6f6d78]">Khách hàng</span>
            </button>
          </div>
          <p className="mt-2 text-xs text-[#6f6d78]">
            Tổng {totalUsersCount} tài khoản • {totalAmbassadorsCount} đối tác B2A2C
          </p>
          {onJumpToVouchers && (
            <button
              type="button"
              onClick={onJumpToVouchers}
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#5e27f7] hover:underline"
            >
              <Tag className="h-3 w-3" />
              <span>
                {summary.activeVouchers ?? 0}/{summary.totalVouchers ?? vouchersCount} Voucher đang mở →
              </span>
            </button>
          )}
        </div>
      </section>

      {summary.seedResetEnabled && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#fde68a] bg-[#fff8db] px-5 py-3 text-xs text-[#8a6100]">
          <span>
            <strong>Môi trường QA / Demo:</strong> Có thể khôi phục toàn bộ sản phẩm, đơn hàng &amp;
            đại sứ về bộ dữ liệu mẫu ban đầu.
          </span>
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#14121a] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5e27f7]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Khôi phục Dữ liệu Mẫu QA</span>
          </button>
        </div>
      )}

      {/* BLOCK 2: FULL-WIDTH REVENUE & ORDERS ANALYTICS CHART (Stacked Vertically) */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f3eeff] text-[#5e27f7]">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold tracking-[-0.3px] text-[#14121a]">
                Biểu Đồ Doanh Thu &amp; Đơn Hàng
              </h2>
              <p className="text-xs text-[#6f6d78]">
                {chartMode === 'daily'
                  ? 'Doanh thu hoàn thành và tổng giá trị đặt hàng 7 ngày gần nhất'
                  : 'Doanh thu đơn Hoàn thành phân bổ theo 3 danh mục Sen'}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-[#f5f5f7] p-1">
            <button
              type="button"
              onClick={() => setChartMode('daily')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                chartMode === 'daily'
                  ? 'bg-[#111827] text-white shadow-sm'
                  : 'text-[#6f6d78] hover:text-[#14121a]'
              }`}
            >
              7 ngày gần nhất
            </button>
            <button
              type="button"
              onClick={() => setChartMode('category')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                chartMode === 'category'
                  ? 'bg-[#111827] text-white shadow-sm'
                  : 'text-[#6f6d78] hover:text-[#14121a]'
              }`}
            >
              Theo danh mục
            </button>
          </div>
        </div>

        {chartMode === 'daily' ? (
          <div className="mt-5 rounded-xl border border-gray-100 bg-[#f7f7f9] p-5">
            <div className="mb-4 flex flex-wrap items-center gap-5 text-xs text-[#6f6d78]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#5e27f7]" />
                Doanh thu Hoàn thành
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff6bab]" />
                Tổng giá trị đặt hàng (gồm Chờ / Đang giao)
              </span>
            </div>

            <div className="grid h-56 grid-cols-7 items-end gap-3 pt-6">
              {summary.dailyRevenue.map((point) => {
                const completedPct = Math.round((point.completedRevenue / maxDailyValue) * 100);
                const totalPct = Math.round((point.totalOrderValue / maxDailyValue) * 100);

                return (
                  <div
                    key={point.date}
                    className="group relative flex h-full flex-col items-center justify-end"
                  >
                    <div className="pointer-events-none absolute -top-4 left-1/2 z-20 hidden w-max -translate-x-1/2 rounded-xl bg-[#111827] px-3 py-2 text-[11px] text-white shadow-lg group-hover:block">
                      <p className="font-medium">
                        {point.label} ({point.orderCount} đơn)
                      </p>
                      <p className="text-[#ffce2b]">
                        Hoàn thành: {formatVND(point.completedRevenue)}
                      </p>
                      <p className="text-[#fcd5e6]">
                        Tổng đặt: {formatVND(point.totalOrderValue)}
                      </p>
                    </div>

                    <div className="flex h-40 w-full items-end justify-center gap-1.5">
                      <div
                        className="w-5 rounded-t-lg bg-[#5e27f7] transition-all duration-300 group-hover:bg-[#4c1ae1] sm:w-6"
                        style={{
                          height: `${
                            point.completedRevenue > 0 ? Math.max(completedPct, 8) : 3
                          }%`,
                          opacity: point.completedRevenue > 0 ? 1 : 0.18,
                        }}
                      />
                      <div
                        className="w-5 rounded-t-lg bg-[#f8a7cb] transition-all duration-300 group-hover:bg-[#ff6bab] sm:w-6"
                        style={{
                          height: `${point.totalOrderValue > 0 ? Math.max(totalPct, 8) : 3}%`,
                          opacity: point.totalOrderValue > 0 ? 1 : 0.25,
                        }}
                      />
                    </div>

                    <span className="mt-2.5 text-xs font-medium text-[#6f6d78]">
                      {point.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4 rounded-xl border border-gray-100 bg-[#f7f7f9] p-5">
            {summary.categoryRevenue.map((cat, idx) => {
              const pct = Math.round((cat.revenue / maxCategoryValue) * 100);
              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-[#14121a]">{cat.category}</span>
                    <div>
                      <span className="font-display font-semibold text-[#5e27f7]">
                        {formatVND(cat.revenue)}
                      </span>
                      <span className="ml-2 text-xs text-[#6f6d78]">
                        ({cat.unitsSold} sản phẩm)
                      </span>
                    </div>
                  </div>
                  <div className="h-7 w-full overflow-hidden rounded-lg bg-white ring-1 ring-gray-200/70">
                    <div
                      className="wollo-bar-animate flex h-full items-center justify-end rounded-lg pr-3 text-xs font-medium text-white"
                      style={{
                        width: `${cat.revenue > 0 ? Math.max(pct, 10) : 0}%`,
                        background: 'linear-gradient(90deg, #5e27f7 0%, #ff6bab 100%)',
                        animationDelay: `${idx * 80}ms`,
                      }}
                    >
                      {cat.revenue > 0 ? `${pct}%` : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* BLOCK 3: ORDER STATUS SUMMARY & LOW STOCK ALERTS (Clean 2-Column Stacked Section) */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#14121a]">
              Phân bổ trạng thái đơn hàng
            </h3>
            <button
              type="button"
              onClick={onJumpToOrders}
              className="text-xs font-medium text-[#5e27f7] hover:underline"
            >
              Quản lý đơn →
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {statusOrder.map((st) => {
              const meta = ORDER_STATUS_META[st];
              const count = summary.statusCounts[st] ?? 0;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() =>
                    onJumpToOrdersByStatus ? onJumpToOrdersByStatus(st) : onJumpToOrders()
                  }
                  className="flex items-center justify-between rounded-xl border border-gray-200/80 bg-[#f7f7f9] px-3.5 py-2.5 text-left transition hover:border-[#5e27f7]/40"
                >
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                    {meta.label}
                  </span>
                  <span className="font-display text-lg font-semibold text-[#14121a]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-display text-base font-semibold text-[#14121a]">
              <AlertTriangle className="h-4 w-4 text-[#fa7921]" />
              Cảnh báo tồn kho (&lt; 5)
            </h3>
            <button
              type="button"
              onClick={onJumpToLowStock ?? onJumpToProducts}
              className="text-xs font-medium text-[#5e27f7] hover:underline"
            >
              Xem kho →
            </button>
          </div>

          {summary.lowStockProducts.length === 0 ? (
            <p className="mt-4 text-xs text-[#6f6d78]">
              Tất cả sản phẩm Sen đều đạt mức tồn kho an toàn.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {summary.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-gray-200/80 bg-[#f7f7f9] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#14121a]">{p.name}</p>
                    <p className="text-[11px] text-[#6f6d78]">{p.category}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      p.stock === 0
                        ? 'bg-[#ffeef5] text-[#c81e68]'
                        : 'bg-[#fff8db] text-[#8a6100]'
                    }`}
                  >
                    {p.stock === 0 ? 'Hết hàng (0)' : `Còn ${p.stock}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* BLOCK 4: FULL-WIDTH RECENT ORDERS TABLE */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-6 py-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#14121a]">
              Đơn hàng mới nhất
            </h3>
            <p className="text-xs text-[#6f6d78]">
              Danh sách đơn hàng cập nhật trực tiếp từ cơ sở dữ liệu
            </p>
          </div>
          <button
            type="button"
            onClick={onJumpToOrders}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#231f31]"
          >
            <span>Xem tất cả đơn hàng</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[#6f6d78]">
            Chưa có đơn hàng nào được ghi nhận.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-[#f7f7f9] text-[11px] font-semibold uppercase tracking-wider text-[#6f6d78]">
                  <th className="px-6 py-3">Mã đơn</th>
                  <th className="px-4 py-3">Khách hàng</th>
                  <th className="px-4 py-3">Đại sứ giới thiệu</th>
                  <th className="px-4 py-3 text-right">Thành tiền</th>
                  <th className="px-4 py-3 text-center">Trạng thái</th>
                  <th className="px-6 py-3 text-right">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  return (
                    <tr key={order.id} className="transition hover:bg-[#f7f7f9]/60">
                      <td className="px-6 py-3.5 font-mono font-semibold text-[#14121a]">
                        {order.orderCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#14121a]">{order.customerName}</p>
                        <p className="font-mono text-[11px] text-[#6f6d78]">
                          {order.customerPhone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        {order.ambassadorCode ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ffeef5] px-2.5 py-0.5 text-[11px] font-medium text-[#c81e68] ring-1 ring-[#fbc7de]">
                            <Award className="h-3 w-3" />
                            {order.ambassadorCode}
                          </span>
                        ) : (
                          <span className="text-xs text-[#9e9ca8]">Trực tiếp</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-display font-semibold text-[#14121a]">
                        {formatVND(order.finalTotal)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right text-xs text-[#6f6d78]">
                        {formatDateTime(order.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        open={resetConfirmOpen}
        title="Khôi phục Dữ liệu Mẫu QA?"
        description="Toàn bộ đơn hàng, sản phẩm, đại sứ và voucher sẽ được đưa về trạng thái chuẩn ban đầu."
        confirmText="Khôi phục ngay"
        cancelText="Hủy"
        variant="primary"
        isLoading={resettingSeed}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => void handleResetSeed()}
      />
    </div>
  );
};
