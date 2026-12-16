import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Download,
  Eye,
  MapPin,
  PackageCheck,
  Phone,
  Printer,
  Search,
  Truck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../../api/client';
import { Order, OrderStatus } from '../../types';
import {
  FALLBACK_PRODUCT_IMAGE,
  formatDateTime,
  formatVND,
  ORDER_STATUS_META,
} from '../../utils/format';
import { ConfirmModal } from '../ConfirmModal';

interface OrderManagementProps {
  orders: Order[];
  initialStatusFilter?: OrderStatus | 'ALL';
  loading: boolean;
  onChanged: () => Promise<void> | void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

const FILTER_OPTIONS: { value: OrderStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ xác nhận' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'SHIPPING', label: 'Đang giao hàng' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const NEXT_VALID_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'SHIPPING', 'CANCELLED'],
  CONFIRMED: ['SHIPPING', 'CANCELLED'],
  SHIPPING: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export const OrderManagement: React.FC<OrderManagementProps> = ({
  orders,
  initialStatusFilter = 'ALL',
  loading,
  onChanged,
  notify,
}) => {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>(initialStatusFilter);
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const handleExportCsv = () => {
    if (filteredOrders.length === 0) {
      notify('info', 'Không có đơn hàng để xuất CSV');
      return;
    }
    const header = ['MaDon', 'KhachHang', 'SDT', 'DaiSu', 'TamTinh', 'GiamGia', 'ThanhTien', 'TrangThai', 'HoaHong', 'NgayTao'];
    const rows = filteredOrders.map((o) => [
      o.orderCode,
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerPhone,
      o.ambassadorCode ?? '',
      o.subtotal,
      o.discountAmount,
      o.finalTotal,
      o.status,
      o.commissionAmount,
      o.createdAt,
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'lotusshop-orders.csv';
    link.click();
    URL.revokeObjectURL(link.href);
    notify('success', 'Đã xuất danh sách đơn hàng CSV');
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        (o.ambassadorCode ?? '').toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  const countsByStatus = useMemo(() => {
    const map: Record<string, number> = { ALL: orders.length };
    for (const o of orders) {
      map[o.status] = (map[o.status] ?? 0) + 1;
    }
    return map;
  }, [orders]);

  const handleTransition = async (order: Order, nextStatus: OrderStatus) => {
    setUpdatingId(order.id);
    try {
      const updated = await api.updateAdminOrderStatus(order.id, nextStatus);
      await onChanged();
      setDetailOrder((prev) => (prev && prev.id === updated.id ? updated : prev));
      notify(
        'success',
        `Cập nhật ${updated.orderCode} → ${updated.statusLabel}`,
        nextStatus === 'CANCELLED'
          ? 'Đã hủy đơn và hoàn lại số lượng tồn kho cho sản phẩm.'
          : 'Trạng thái mới đã được lưu xuống cơ sở dữ liệu.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể cập nhật trạng thái';
      notify('error', 'Thao tác thất bại', msg);
    } finally {
      setUpdatingId(null);
      setCancelTarget(null);
    }
  };

  const handleSelectStatusChange = (order: Order, nextStatus: OrderStatus) => {
    if (nextStatus === order.status) return;
    if (nextStatus === 'CANCELLED') {
      setCancelTarget(order);
      return;
    }
    void handleTransition(order, nextStatus);
  };

  return (
    <div className="space-y-6">
      {/* BLOCK 1: Header, Search & Status Filter */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-base font-semibold text-[#14121a]">
              Quản lý Đơn hàng &amp; Điều phối Vận chuyển
            </h2>
            <p className="mt-0.5 text-xs text-[#6f6d78]">
              Luồng xử lý chuẩn: Chờ xác nhận → Đã xác nhận → Đang giao hàng → Hoàn thành (hủy đơn tự động hoàn kho)
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
            <div className="relative flex-1 lg:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f6d78]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã đơn, tên/SĐT, mã Đại sứ..."
                className="w-full rounded-xl border border-gray-200 bg-[#f7f7f9] py-2.5 pl-10 pr-3.5 text-sm text-[#14121a] placeholder-[#9e9ca8] outline-none transition focus:border-[#5e27f7] focus:bg-white"
              />
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs font-medium text-[#14121a] transition hover:border-[#5e27f7]"
            >
              <Download className="h-4 w-4" />
              <span>Xuất CSV</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            const count = countsByStatus[opt.value] ?? 0;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#111827] text-white shadow-sm'
                    : 'border border-gray-200 bg-[#f7f7f9] text-[#3a3745] hover:border-[#5e27f7] hover:text-[#5e27f7]'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    active ? 'bg-[#ffce2b] text-[#111827]' : 'bg-white text-[#6f6d78]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* BLOCK 2: Full-Width Orders Table */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-[#f7f7f9] text-[11px] font-semibold uppercase tracking-wider text-[#6f6d78]">
                <th className="px-5 py-3.5">Mã đơn &amp; Thời gian</th>
                <th className="px-4 py-3.5">Khách hàng</th>
                <th className="px-4 py-3.5">Sản phẩm</th>
                <th className="px-4 py-3.5">Đại sứ giới thiệu</th>
                <th className="px-4 py-3.5 text-right">Thành tiền</th>
                <th className="px-4 py-3.5 text-center">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                [1, 2, 3].map((n) => (
                  <tr key={n}>
                    <td colSpan={7} className="px-5 py-3">
                      <div className="h-12 animate-pulse rounded-xl bg-[#f5f5f7]" />
                    </td>
                  </tr>
                ))
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <PackageCheck className="mx-auto h-10 w-10 text-[#9e9ca8]" />
                    <p className="mt-2.5 text-sm font-medium text-[#14121a]">
                      Không có đơn hàng nào phù hợp
                    </p>
                    <p className="mt-0.5 text-xs text-[#6f6d78]">
                      Chưa có đơn hàng khớp với bộ lọc trạng thái hoặc từ khóa tìm kiếm.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  const isBusy = updatingId === order.id;

                  return (
                    <tr key={order.id} className="transition hover:bg-[#f7f7f9]/60">
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <p className="font-mono font-semibold text-[#14121a]">{order.orderCode}</p>
                        <p className="mt-0.5 text-[11px] text-[#6f6d78]">
                          {formatDateTime(order.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#14121a]">{order.customerName}</p>
                        <p className="font-mono text-xs text-[#6f6d78]">{order.customerPhone}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#3a3745]">
                        <p className="max-w-[210px] truncate font-medium text-[#14121a]">
                          {order.items[0]?.productName ?? '—'}
                        </p>
                        <p className="text-[11px] text-[#6f6d78]">
                          {order.items.reduce((acc, it) => acc + it.quantity, 0)} sản phẩm
                          {order.items.length > 1 ? ` (${order.items.length} loại)` : ''}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {order.ambassadorCode ? (
                          <div>
                            <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#ffeef5] px-2.5 py-0.5 text-[11px] font-semibold text-[#c81e68] ring-1 ring-[#fbc7de]">
                              <Award className="h-3 w-3 shrink-0" />
                              {order.ambassadorCode}
                            </span>
                            <p className="mt-0.5 text-[11px] text-[#8f2454]">
                              HH: {formatVND(order.commissionAmount)}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-[#9e9ca8]">Đơn trực tiếp</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <p className="font-display font-semibold text-[#14121a]">
                          {formatVND(order.finalTotal)}
                        </p>
                        {order.discountAmount > 0 && (
                          <p className="text-[11px] text-[#5e27f7]">
                            Giảm -{formatVND(order.discountAmount)}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                          {meta.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex flex-nowrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailOrder(order)}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#14121a] transition hover:border-[#5e27f7] hover:text-[#5e27f7]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Chi tiết</span>
                          </button>

                          {NEXT_VALID_STATUSES[order.status].length > 0 && (
                            <select
                              aria-label={`Đổi trạng thái đơn ${order.orderCode}`}
                              disabled={isBusy}
                              value={order.status}
                              onChange={(e) =>
                                handleSelectStatusChange(order, e.target.value as OrderStatus)
                              }
                              className="rounded-lg border border-gray-200 bg-[#f7f7f9] px-2.5 py-1.5 text-xs font-medium text-[#14121a] outline-none transition hover:border-[#5e27f7] focus:border-[#5e27f7] focus:bg-white disabled:opacity-60"
                            >
                              <option value={order.status}>
                                {ORDER_STATUS_META[order.status].label}
                              </option>
                              {NEXT_VALID_STATUSES[order.status].map((nextSt) => (
                                <option key={nextSt} value={nextSt}>
                                  → {ORDER_STATUS_META[nextSt].label}
                                </option>
                              ))}
                            </select>
                          )}

                          {order.status === 'PENDING' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleTransition(order, 'CONFIRMED')}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0b5cad] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#084788] disabled:opacity-60"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Xác nhận</span>
                            </button>
                          )}

                          {order.status === 'CONFIRMED' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleTransition(order, 'SHIPPING')}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#5e27f7] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#4c1ae1] disabled:opacity-60"
                            >
                              <Truck className="h-3.5 w-3.5" />
                              <span>Giao hàng</span>
                            </button>
                          )}

                          {order.status === 'SHIPPING' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleTransition(order, 'COMPLETED')}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#231f31] disabled:opacity-60"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#ffce2b]" />
                              <span>Hoàn thành</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Order Detail Modal */}
      {detailOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0b14]/55 p-4 backdrop-blur-sm"
          onClick={() => setDetailOrder(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-[0_28px_80px_rgba(17,14,32,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="font-display text-lg font-semibold text-[#14121a]">
                  Chi tiết đơn hàng {detailOrder.orderCode}
                </h3>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    ORDER_STATUS_META[detailOrder.status].badgeClass
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      ORDER_STATUS_META[detailOrder.status].dotClass
                    }`}
                  />
                  {ORDER_STATUS_META[detailOrder.status].label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-[#14121a] transition hover:bg-[#111827] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-200 bg-[#f7f7f9] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6f6d78]">
                    Thông tin khách hàng
                  </p>
                  <div className="mt-2.5 space-y-1.5 text-xs text-[#3a3745]">
                    <p className="flex items-center gap-2 text-sm font-semibold text-[#14121a]">
                      <User className="h-4 w-4 text-[#5e27f7]" />
                      {detailOrder.customerName}
                    </p>
                    <p className="flex items-center gap-2 font-mono">
                      <Phone className="h-3.5 w-3.5 text-[#6f6d78]" />
                      {detailOrder.customerPhone}
                    </p>
                    <p className="flex items-start gap-2 leading-relaxed">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6f6d78]" />
                      <span>{detailOrder.customerAddress}</span>
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#fbc7de] bg-[#ffeef5]/50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#c81e68]">
                    Thông tin Đại sứ giới thiệu (B2A2C)
                  </p>
                  {detailOrder.ambassadorCode ? (
                    <div className="mt-2.5 space-y-1.5 text-xs text-[#6e3b53]">
                      <p className="flex items-center gap-2 text-sm font-semibold text-[#c81e68]">
                        <Award className="h-4 w-4" />
                        {detailOrder.ambassadorName ?? detailOrder.ambassadorCode}
                      </p>
                      <p>
                        Mã Đại sứ:{' '}
                        <strong className="font-mono text-[#14121a]">
                          {detailOrder.ambassadorCode}
                        </strong>
                      </p>
                      <p>
                        Hoa hồng ghi nhận:{' '}
                        <strong className="font-display text-sm text-[#ff559d]">
                          {formatVND(detailOrder.commissionAmount)}
                        </strong>
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-[#6f6d78]">
                      Đơn hàng mua trực tiếp tại cửa hàng (không gắn mã Đại sứ).
                    </p>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#6f6d78]">
                  Danh sách sản phẩm ({detailOrder.items.length})
                </p>
                <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                  {detailOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.productImageUrl || FALLBACK_PRODUCT_IMAGE}
                          alt={item.productName}
                          onError={(e) => {
                            if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                            }
                          }}
                          className="h-11 w-11 rounded-xl object-cover ring-1 ring-gray-200"
                        />
                        <div>
                          <p className="text-sm font-medium text-[#14121a]">{item.productName}</p>
                          <p className="text-xs text-[#6f6d78]">
                            {formatVND(item.unitPrice)} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-display text-sm font-semibold text-[#14121a]">
                        {formatVND(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-[#f7f7f9] p-4">
                <div className="space-y-1.5 text-xs text-[#6f6d78]">
                  <div className="flex justify-between">
                    <span>Thời gian tạo đơn:</span>
                    <span className="font-medium text-[#14121a]">
                      {formatDateTime(detailOrder.createdAt)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tạm tính:</span>
                    <span className="font-medium text-[#14121a]">
                      {formatVND(detailOrder.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>
                      Giảm giá {detailOrder.voucherCode ? `(Mã ${detailOrder.voucherCode})` : ''}:
                    </span>
                    <span className="font-medium text-[#5e27f7]">
                      -{formatVND(detailOrder.discountAmount)}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-3 font-display text-base font-semibold text-[#14121a]">
                  <span>Tổng thanh toán:</span>
                  <span className="text-[#ff559d]">{formatVND(detailOrder.finalTotal)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-gray-200 pt-4 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-[#14121a] transition hover:bg-[#f7f7f9]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>In phiếu</span>
                </button>
                {detailOrder.status === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      disabled={updatingId === detailOrder.id}
                      onClick={() => setCancelTarget(detailOrder)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#fbc7de] bg-[#ffeef5] px-4 py-2 text-xs font-semibold text-[#c81e68] transition hover:bg-[#ff559d] hover:text-white"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Hủy đơn &amp; Hoàn kho</span>
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === detailOrder.id}
                      onClick={() => void handleTransition(detailOrder, 'CONFIRMED')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b5cad] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#084788]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Xác nhận đơn</span>
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === detailOrder.id}
                      onClick={() => void handleTransition(detailOrder, 'SHIPPING')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#5e27f7] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#4c1ae1]"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      <span>Chuyển sang Đang giao</span>
                    </button>
                  </>
                )}

                {detailOrder.status === 'CONFIRMED' && (
                  <>
                    <button
                      type="button"
                      disabled={updatingId === detailOrder.id}
                      onClick={() => setCancelTarget(detailOrder)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#fbc7de] bg-[#ffeef5] px-4 py-2 text-xs font-semibold text-[#c81e68] transition hover:bg-[#ff559d] hover:text-white"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Hủy đơn &amp; Hoàn kho</span>
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === detailOrder.id}
                      onClick={() => void handleTransition(detailOrder, 'SHIPPING')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#5e27f7] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#4c1ae1]"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      <span>Bàn giao Vận chuyển</span>
                    </button>
                  </>
                )}

                {detailOrder.status === 'SHIPPING' && (
                  <>
                    <button
                      type="button"
                      disabled={updatingId === detailOrder.id}
                      onClick={() => setCancelTarget(detailOrder)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#fbc7de] bg-[#ffeef5] px-4 py-2 text-xs font-semibold text-[#c81e68] transition hover:bg-[#ff559d] hover:text-white"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Hủy đơn &amp; Hoàn kho</span>
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === detailOrder.id}
                      onClick={() => void handleTransition(detailOrder, 'COMPLETED')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#231f31]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#ffce2b]" />
                      <span>Xác nhận Hoàn thành</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setDetailOrder(null)}
                  className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-[#14121a] transition hover:bg-[#f7f7f9]"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={`Xác nhận hủy đơn ${cancelTarget?.orderCode ?? ''}?`}
        description="Hệ thống sẽ chuyển trạng thái đơn sang Đã hủy, đặt lại hoa hồng về 0đ và tự động hoàn lại số lượng tồn kho cho các sản phẩm trong đơn."
        confirmText="Xác nhận hủy & hoàn kho"
        cancelText="Đóng"
        variant="danger"
        isLoading={updatingId !== null}
        onConfirm={() => {
          if (cancelTarget) {
            void handleTransition(cancelTarget, 'CANCELLED');
          }
        }}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
};
