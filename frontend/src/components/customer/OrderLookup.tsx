import React, { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Eye,
  Lock,
  MapPin,
  Package,
  Phone,
  Printer,
  Search,
  User,
  X,
} from 'lucide-react';
import { api } from '../../api/client';
import { AuthUser, Order } from '../../types';
import {
  FALLBACK_PRODUCT_IMAGE,
  formatDateTime,
  formatVND,
  ORDER_STATUS_META,
} from '../../utils/format';
import { ConfirmModal } from '../ConfirmModal';

interface OrderLookupProps {
  initialPhone?: string;
  currentUser?: AuthUser | null;
  onRequestLogin?: () => void;
  onOrderCancelled: () => Promise<void> | void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

export const OrderLookup: React.FC<OrderLookupProps> = ({
  initialPhone,
  currentUser,
  onRequestLogin,
  onOrderCancelled,
  notify,
}) => {
  const [phoneInput, setPhoneInput] = useState(initialPhone ?? currentUser?.phone ?? '');
  const [orderCodeInput, setOrderCodeInput] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastQuery, setLastQuery] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const loadMyOrders = useCallback(async () => {
    setLoading(true);
    setHasSearched(true);
    setValidationError(null);
    setLastQuery('Tài khoản của tôi');
    try {
      const myList = await api.getMyOrders();
      setOrders(myList);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tải đơn hàng cá nhân';
      notify('error', 'Lỗi tải đơn hàng', msg);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const performLookup = useCallback(
    async (query: string, orderCode?: string) => {
      const normalized = query.trim().replace(/\s+/g, '');
      // Strict fail-closed validation on client matching backend normalizePhone
      if (!/^[0-9]{9,12}$/.test(normalized)) {
        setValidationError('Vui lòng nhập số điện thoại hợp lệ gồm 9–12 chữ số.');
        setOrders([]);
        setHasSearched(false);
        return;
      }

      const cleanCode = orderCode?.trim().toUpperCase();
      setValidationError(null);
      setLoading(true);
      setHasSearched(true);
      setLastQuery(cleanCode ? `${normalized} • ${cleanCode}` : normalized);
      try {
        const result = await api.lookupOrders(normalized, cleanCode || undefined);
        setOrders(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Không thể tra cứu đơn hàng';
        notify('error', 'Lỗi tra cứu', msg);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    if (initialPhone && initialPhone.trim()) {
      setPhoneInput(initialPhone);
      void performLookup(initialPhone);
    } else if (currentUser) {
      void loadMyOrders();
    }
  }, [initialPhone, currentUser, performLookup, loadMyOrders]);

  useEffect(() => {
    if (!receiptOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReceiptOrder(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [receiptOrder]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(phoneInput, orderCodeInput);
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const updated = await api.customerCancelOrder(cancelTarget.id);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setCancelTarget(null);
      await onOrderCancelled();
      notify(
        'success',
        `Đã hủy đơn ${updated.orderCode}`,
        'Đơn hàng đã chuyển sang Đã hủy và tồn kho sản phẩm đã được hoàn lại đầy đủ.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể hủy đơn hàng';
      notify('error', 'Hủy đơn thất bại', msg);
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6 py-2">
      <div className="rounded-[28px] bg-[#f7f7f9] p-6 sm:p-8">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-display text-[clamp(24px,3.2vw,38px)] font-light tracking-[-1.2px] text-[#14121a]">
              Tra Cứu Lịch Sử Đơn Hàng Sen
            </h1>
            {currentUser && (
              <button
                type="button"
                onClick={() => void loadMyOrders()}
                className="rounded-full bg-[#f3eeff] px-4 py-1.5 text-xs font-medium text-[#5e27f7] ring-1 ring-[#5e27f7]/25 transition hover:bg-[#5e27f7] hover:text-white"
              >
                Xem Đơn hàng của {currentUser.fullName}
              </button>
            )}
          </div>
          <p className="mt-1.5 text-sm text-[#6f6d78]">
            Nhập chính xác số điện thoại (9–12 chữ số) để xem trạng thái vận chuyển trực tiếp từ
            MariaDB. Để hủy đơn hàng chờ xác nhận, bạn cần đăng nhập đúng tài khoản chủ đơn.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row" noValidate>
            <div className="relative flex-1">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f6d78]" />
              <input
                type="text"
                value={phoneInput}
                onChange={(e) => {
                  setPhoneInput(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Nhập SĐT khách hàng (9–12 chữ số)..."
                className="w-full rounded-[14px] border border-[#e2e1e8] bg-white py-3 pl-10 pr-4 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
              />
            </div>
            <div className="relative sm:w-48">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f6d78]" />
              <input
                type="text"
                value={orderCodeInput}
                onChange={(e) => setOrderCodeInput(e.target.value.toUpperCase())}
                placeholder="Mã đơn (tuỳ chọn)"
                className="w-full rounded-[14px] border border-[#e2e1e8] bg-white py-3 pl-10 pr-3 font-mono text-xs uppercase text-[#14121a] outline-none transition placeholder:font-sans placeholder:normal-case focus:border-[#5e27f7]"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-violet !py-3">
              <Search className="h-4 w-4" />
              <span>{loading ? 'Đang tìm...' : 'Tìm kiếm'}</span>
            </button>
          </form>

          {validationError && (
            <p className="mt-2 text-xs font-medium text-[#c81e68]">{validationError}</p>
          )}

          <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-[#6f6d78]">
            {currentUser?.phone ? (
              <button
                type="button"
                onClick={() => {
                  const userPhone = currentUser.phone ?? '';
                  setPhoneInput(userPhone);
                  void performLookup(userPhone, orderCodeInput);
                }}
                className="rounded-full border border-[#e2e1e8] bg-white px-3 py-1 font-medium text-[#14121a] transition hover:border-[#5e27f7] hover:text-[#5e27f7]"
              >
                Điền SĐT của tôi (<span className="font-mono">{currentUser.phone}</span>)
              </button>
            ) : (
              <span>Bảo mật thông tin: Vui lòng nhập chính xác số điện thoại đặt hàng để tra cứu.</span>
            )}
          </div>
        </div>
      </div>

      {!hasSearched ? (
        <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-[#d8d6e2] bg-[#f7f7f9] px-6 py-14 text-center">
          <Search className="h-10 w-10 text-[#9e9ca8]" />
          <h3 className="mt-3 text-base font-medium text-[#14121a]">
            Nhập số điện thoại hợp lệ để bắt đầu tra cứu
          </h3>
        </div>
      ) : loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-[24px] bg-[#f7f7f9] p-6" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-[#d8d6e2] bg-[#f7f7f9] px-6 py-14 text-center">
          <Package className="h-10 w-10 text-[#9e9ca8]" />
          <h3 className="mt-3 text-base font-medium text-[#14121a]">Không tìm thấy đơn hàng nào</h3>
          <p className="mt-1 text-sm text-[#6f6d78]">
            Không có đơn hàng nào khớp với{' '}
            <span className="font-medium text-[#14121a]">"{lastQuery}"</span>.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-[#6f6d78]">
            Hiển thị <span className="font-semibold text-[#14121a]">{orders.length}</span> đơn hàng
            cho <span className="font-mono font-medium text-[#5e27f7]">{lastQuery}</span>
          </p>

          {orders.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const isOwnedByCurrentUser = Boolean(
              currentUser &&
                ((order.ownerUsername && order.ownerUsername === currentUser.username) ||
                  (!order.ownerUsername && order.customerPhone === currentUser.phone))
            );
            const canCancel = order.status === 'PENDING' && isOwnedByCurrentUser;

            return (
              <div
                key={order.id}
                className="overflow-hidden rounded-[24px] bg-white shadow-sm ring-1 ring-[#ecebf0]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ecebf0] bg-[#f7f7f9] px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-sm font-semibold text-[#14121a]">
                      {order.orderCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${meta.badgeClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                      {meta.label}
                    </span>
                    <span className="text-xs text-[#6f6d78]">{formatDateTime(order.createdAt)}</span>
                    {order.ambassadorCode && (
                      <span className="rounded-full bg-[#ffeef5] px-2.5 py-0.5 text-[11px] font-medium text-[#c81e68]">
                        Đại sứ: {order.ambassadorCode}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReceiptOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-[12px] bg-white px-3 py-1.5 text-xs font-medium text-[#14121a] ring-1 ring-[#e2e1e8] transition hover:ring-[#5e27f7] hover:text-[#5e27f7]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Phiếu đơn</span>
                    </button>

                    {order.status === 'PENDING' &&
                      (canCancel ? (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(order)}
                          className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#ffeef5] px-3.5 py-1.5 text-xs font-medium text-[#c81e68] ring-1 ring-[#fbc7de] transition hover:bg-[#ff6bab] hover:text-white"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          <span>Hủy đơn &amp; Hoàn kho</span>
                        </button>
                      ) : !currentUser ? (
                        <button
                          type="button"
                          onClick={onRequestLogin}
                          className="inline-flex items-center gap-1.5 rounded-[12px] bg-white px-3.5 py-1.5 text-xs font-medium text-[#14121a] ring-1 ring-[#e2e1e8] transition hover:ring-[#5e27f7] hover:text-[#5e27f7]"
                        >
                          <Lock className="h-3.5 w-3.5 text-[#5e27f7]" />
                          <span>Đăng nhập chủ đơn để hủy</span>
                        </button>
                      ) : null)}
                  </div>
                </div>

                <div className="grid gap-3 border-b border-[#ecebf0] px-5 py-3.5 text-xs text-[#6f6d78] sm:grid-cols-3">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 shrink-0 text-[#9e9ca8]" />
                    <span className="font-medium text-[#14121a]">{order.customerName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-[#9e9ca8]" />
                    <span className="font-mono">{order.customerPhone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-[#9e9ca8]" />
                    <span className="truncate">{order.customerAddress}</span>
                  </div>
                </div>

                <div className="divide-y divide-[#ecebf0] px-5 py-2">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.productImageUrl || FALLBACK_PRODUCT_IMAGE}
                          alt={item.productName}
                          onError={(e) => {
                            if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                            }
                          }}
                          className="h-11 w-11 rounded-xl object-cover"
                        />
                        <div>
                          <p className="text-sm font-medium text-[#14121a]">{item.productName}</p>
                          <p className="text-xs text-[#6f6d78]">
                            {formatVND(item.unitPrice)} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-display text-sm font-medium text-[#14121a]">
                        {formatVND(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ecebf0] bg-[#f7f7f9] px-5 py-3 text-xs">
                  <div className="text-[#6f6d78]">
                    Tạm tính: <strong className="text-[#14121a]">{formatVND(order.subtotal)}</strong>
                    {order.discountAmount > 0 && (
                      <span className="ml-2 text-[#5e27f7]">
                        • Giảm: -{formatVND(order.discountAmount)}
                        {order.voucherCode ? ` (${order.voucherCode})` : ''}
                      </span>
                    )}
                  </div>
                  <div className="font-display text-sm font-semibold text-[#ff559d]">
                    Tổng thanh toán: {formatVND(order.finalTotal)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={`Hủy đơn hàng ${cancelTarget?.orderCode ?? ''}?`}
        description="Hệ thống sẽ xác thực quyền sở hữu đơn hàng, chuyển trạng thái sang Đã hủy và hoàn trả đầy đủ số lượng sản phẩm vào kho."
        confirmText="Xác nhận hủy đơn"
        cancelText="Giữ lại đơn"
        variant="danger"
        isLoading={cancelling}
        onConfirm={handleConfirmCancelOrder}
        onCancel={() => setCancelTarget(null)}
      />

      {receiptOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#100d1c]/60 p-4 backdrop-blur-sm"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Chi tiết đơn hàng ${receiptOrder.orderCode}`}
            className="w-full max-w-lg rounded-[26px] bg-white p-6 shadow-2xl ring-1 ring-[#ecebf0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#ecebf0] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5e27f7]">
                  Phiếu đơn hàng LotusShop
                </p>
                <h3 className="mt-0.5 font-mono text-lg font-bold text-[#14121a]">
                  {receiptOrder.orderCode}
                </h3>
                <p className="text-xs text-[#6f6d78]">
                  Ngày tạo: {formatDateTime(receiptOrder.createdAt)} •{' '}
                  {ORDER_STATUS_META[receiptOrder.status].label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-[#14121a]"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl bg-[#f7f7f9] p-4 text-xs text-[#3a3745]">
              <p>
                <strong>Người nhận:</strong> {receiptOrder.customerName} ({receiptOrder.customerPhone})
              </p>
              <p>
                <strong>Địa chỉ giao:</strong> {receiptOrder.customerAddress}
              </p>
              {receiptOrder.ambassadorCode && (
                <p>
                  <strong>Đại sứ đồng hành:</strong> {receiptOrder.ambassadorCode}
                </p>
              )}
            </div>

            <div className="mt-4 divide-y divide-[#ecebf0] text-xs">
              {receiptOrder.items.map((item) => (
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

            <div className="mt-3 space-y-1 border-t border-[#ecebf0] pt-3 text-xs">
              <div className="flex justify-between text-[#6f6d78]">
                <span>Tạm tính</span>
                <span>{formatVND(receiptOrder.subtotal)}</span>
              </div>
              {receiptOrder.discountAmount > 0 && (
                <div className="flex justify-between text-[#5e27f7]">
                  <span>Giảm giá {receiptOrder.voucherCode ? `(${receiptOrder.voucherCode})` : ''}</span>
                  <span>-{formatVND(receiptOrder.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#14121a]">
                <span>Tổng thanh toán</span>
                <span className="text-[#ff559d]">{formatVND(receiptOrder.finalTotal)}</span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-outline-pill !py-2 !text-xs"
              >
                <Printer className="h-3.5 w-3.5" />
                In phiếu đơn
              </button>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="btn-violet !py-2 !text-xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
