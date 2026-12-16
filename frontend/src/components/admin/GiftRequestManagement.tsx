import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Edit3, FileText, Gift, Search, X, XCircle } from 'lucide-react';
import { api } from '../../api/client';
import { AdminAmbassador, GiftRequestStatus, GiftSetRequest } from '../../types';
import { DEFAULT_GIFT_COMMISSION_RATE, formatDateTime, formatVND, GIFT_STATUS_META } from '../../utils/format';
import { ConfirmModal } from '../ConfirmModal';

interface GiftRequestManagementProps {
  giftRequests: GiftSetRequest[];
  ambassadors?: AdminAmbassador[];
  loading: boolean;
  onChanged: () => Promise<void> | void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

const GIFT_FILTERS: { value: GiftRequestStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'NEW', label: 'Mới tiếp nhận' },
  { value: 'QUOTED', label: 'Đã báo giá' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

export const GiftRequestManagement: React.FC<GiftRequestManagementProps> = ({
  giftRequests,
  ambassadors = [],
  loading,
  onChanged,
  notify,
}) => {
  const [statusFilter, setStatusFilter] = useState<GiftRequestStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<GiftSetRequest | null>(null);

  // Quote & Response Modal states
  const [editingRequest, setEditingRequest] = useState<GiftSetRequest | null>(null);
  const [quoteStatus, setQuoteStatus] = useState<GiftRequestStatus>('QUOTED');
  const [quoteBudgetPerSet, setQuoteBudgetPerSet] = useState('450000');
  const [quoteAmbassadorCode, setQuoteAmbassadorCode] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [savingQuote, setSavingQuote] = useState(false);

  const openQuoteModal = (req: GiftSetRequest, suggestedStatus?: GiftRequestStatus) => {
    setEditingRequest(req);
    setQuoteStatus(suggestedStatus ?? (req.status === 'NEW' ? 'QUOTED' : req.status));
    setQuoteBudgetPerSet(String(req.budgetPerSet));
    setQuoteAmbassadorCode(req.ambassadorCode ?? '');
    setQuoteNotes(req.notes ?? '');
  };

  const handleSaveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest) return;
    const numericBudget = Number(quoteBudgetPerSet);
    if (!Number.isFinite(numericBudget) || numericBudget < 150000) {
      notify('warning', 'Ngân sách chưa hợp lệ', 'Ngân sách mỗi set phải >= 150.000đ.');
      return;
    }
    setSavingQuote(true);
    try {
      const updated = await api.updateAdminGiftRequestStatus(editingRequest.id, {
        status: quoteStatus,
        budgetPerSet: numericBudget,
        ambassadorCode: quoteAmbassadorCode.trim() || null,
        notes: quoteNotes.trim(),
      });
      await onChanged();
      setEditingRequest(null);
      notify(
        'success',
        `Đã cập nhật dự án ${updated.requestCode}`,
        `Trạng thái: ${updated.statusLabel} • Tổng mới: ${formatVND(updated.estimatedTotal)}`
      );
    } catch (err) {
      notify('error', 'Cập nhật dự án thất bại', err instanceof Error ? err.message : '');
    } finally {
      setSavingQuote(false);
    }
  };

  const countsByStatus = useMemo(() => {
    const map: Record<string, number> = { ALL: giftRequests.length };
    for (const g of giftRequests) {
      map[g.status] = (map[g.status] ?? 0) + 1;
    }
    return map;
  }, [giftRequests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return giftRequests.filter((g) => {
      if (statusFilter !== 'ALL' && g.status !== statusFilter) return false;
      if (!q) return true;
      return (
        g.requestCode.toLowerCase().includes(q) ||
        g.requesterName.toLowerCase().includes(q) ||
        g.requesterPhone.toLowerCase().includes(q) ||
        (g.organizationName ?? '').toLowerCase().includes(q) ||
        (g.ambassadorCode ?? '').toLowerCase().includes(q)
      );
    });
  }, [giftRequests, statusFilter, search]);

  const handleStatusChange = async (req: GiftSetRequest, status: GiftRequestStatus) => {
    setUpdatingId(req.id);
    try {
      const updated = await api.updateAdminGiftRequestStatus(req.id, status);
      await onChanged();
      notify(
        'success',
        `Đã cập nhật ${updated.requestCode}`,
        `Trạng thái mới: ${updated.statusLabel} (đã lưu xuống cơ sở dữ liệu)`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể cập nhật trạng thái';
      notify('error', 'Cập nhật thất bại', msg);
    } finally {
      setUpdatingId(null);
      setCancelTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-base font-semibold text-[#14121a]">
              Quản lý Dự án Set Quà Sen Thiết Kế Riêng (B2A2C)
            </h2>
            <p className="mt-0.5 text-xs text-[#6f6d78]">
              Điều phối báo giá, dựng mẫu khắc logo và nghiệm thu hợp đồng quà tặng cho CLB, Khoa/Viện &amp; Doanh nghiệp.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f6d78]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã dự án, đơn vị, SĐT, Đại sứ..."
              className="w-full rounded-xl border border-gray-200 bg-[#f7f7f9] py-2.5 pl-10 pr-3.5 text-sm text-[#14121a] placeholder-[#9e9ca8] outline-none transition focus:border-[#5e27f7] focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {GIFT_FILTERS.map((opt) => {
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

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-gray-200 bg-white"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <Gift className="mx-auto h-10 w-10 text-[#9e9ca8]" />
          <p className="mt-3 text-sm font-medium text-[#14121a]">Chưa có yêu cầu set quà nào</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const meta = GIFT_STATUS_META[req.status];
            const busy = updatingId === req.id;

            return (
              <div
                key={req.id}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_2px_10px_rgba(20,18,26,0.03)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-[#f7f7f9] px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-[#5e27f7]">
                      {req.requestCode}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    {req.ambassadorCode && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ffeef5] px-2.5 py-0.5 text-[11px] font-medium text-[#c81e68] ring-1 ring-[#fbc7de]">
                        <Award className="h-3 w-3" />
                        Đại sứ: {req.ambassadorCode} (HH {DEFAULT_GIFT_COMMISSION_RATE}%: {formatVND(req.estimatedCommission)})
                      </span>
                    )}
                    <span className="text-xs text-[#6f6d78]">{formatDateTime(req.createdAt)}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openQuoteModal(req)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#14121a] hover:border-[#5e27f7] hover:text-[#5e27f7]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Báo giá &amp; Phản hồi</span>
                    </button>
                    {req.status === 'NEW' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => openQuoteModal(req, 'QUOTED')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e27f7] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#4c1ae1] disabled:opacity-60"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>Gửi Báo giá</span>
                      </button>
                    )}
                    {(req.status === 'NEW' || req.status === 'QUOTED') && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => openQuoteModal(req, 'COMPLETED')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#231f31] disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#ffce2b]" />
                          <span>Nghiệm thu Bàn giao</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setCancelTarget(req)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#fbc7de] bg-[#ffeef5] px-3 py-1.5 text-xs font-medium text-[#c81e68] hover:bg-[#ff559d] hover:text-white disabled:opacity-60"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Hủy</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 p-5 lg:grid-cols-12">
                  <div className="space-y-1 text-xs text-[#6f6d78] lg:col-span-4">
                    <p className="text-sm font-semibold text-[#14121a]">{req.requesterName}</p>
                    {req.organizationName && (
                      <p className="font-medium text-[#5e27f7]">{req.organizationName}</p>
                    )}
                    <p className="font-mono text-[#3a3745]">SĐT: {req.requesterPhone}</p>
                  </div>

                  <div className="space-y-1 text-xs text-[#6f6d78] lg:col-span-5">
                    <p className="text-sm font-medium text-[#14121a]">{req.occasion}</p>
                    {req.customEngraving && <p>Cá nhân hóa: {req.customEngraving}</p>}
                    {req.notes && <p className="italic">Ghi chú: {req.notes}</p>}
                  </div>

                  <div className="flex flex-col justify-center rounded-xl border border-gray-200 bg-[#f7f7f9] p-3.5 text-right lg:col-span-3">
                    <p className="text-xs text-[#6f6d78]">
                      {req.quantity} set × {formatVND(req.budgetPerSet)}
                    </p>
                    <p className="mt-1 font-display text-base font-semibold text-[#ff559d]">
                      {formatVND(req.estimatedTotal)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={`Hủy dự án Set Quà ${cancelTarget?.requestCode ?? ''}?`}
        description="Yêu cầu thiết kế set quà này sẽ chuyển sang trạng thái Đã hủy và không tính hoa hồng dịch vụ."
        confirmText="Xác nhận hủy dự án"
        cancelText="Đóng"
        variant="danger"
        isLoading={updatingId !== null}
        onConfirm={() => {
          if (cancelTarget) {
            void handleStatusChange(cancelTarget, 'CANCELLED');
          }
        }}
        onCancel={() => setCancelTarget(null)}
      />

      {editingRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0b14]/55 p-4 backdrop-blur-sm"
          onClick={() => setEditingRequest(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Báo giá dự án ${editingRequest.requestCode}`}
            className="w-full max-w-lg rounded-[26px] bg-white p-6 shadow-2xl ring-1 ring-[#ecebf0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#ecebf0] pb-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#14121a]">
                  Cập nhật Báo giá &amp; Dự án {editingRequest.requestCode}
                </h3>
                <p className="text-xs text-[#6f6d78]">
                  {editingRequest.organizationName || editingRequest.requesterName} •{' '}
                  {editingRequest.quantity} set
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRequest(null)}
                className="rounded-full p-1.5 text-[#6f6d78] hover:bg-[#f7f7f9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuote} className="mt-4 space-y-3.5" noValidate>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                    Trạng thái xử lý
                  </label>
                  <select
                    value={quoteStatus}
                    onChange={(e) => setQuoteStatus(e.target.value as GiftRequestStatus)}
                    className="w-full rounded-[13px] border border-[#e2e1e8] bg-white px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                  >
                    <option value="NEW">Mới tiếp nhận</option>
                    <option value="QUOTED">Đã báo giá</option>
                    <option value="COMPLETED">Nghiệm thu Hoàn thành</option>
                    <option value="CANCELLED">Đã hủy</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                    Đơn giá / Set chốt (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={150000}
                    step={10000}
                    value={quoteBudgetPerSet}
                    onChange={(e) => setQuoteBudgetPerSet(e.target.value)}
                    className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                  Đại sứ B2A2C phụ trách kết nối
                </label>
                <select
                  value={quoteAmbassadorCode}
                  onChange={(e) => setQuoteAmbassadorCode(e.target.value)}
                  className="w-full rounded-[13px] border border-[#e2e1e8] bg-white px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                >
                  <option value="">Không gắn mã Đại sứ (Đơn trực tiếp)</option>
                  {ambassadors.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} — {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                  Ghi chú báo giá / Phản hồi cho khách hàng
                </label>
                <textarea
                  rows={3}
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  placeholder="Chi tiết phương án set quà, lịch giao demo, điều khoản thanh toán..."
                  className="w-full resize-none rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                />
              </div>

              <div className="rounded-xl bg-[#f7f7f9] px-3.5 py-2.5 text-xs text-[#3a3745]">
                Tổng giá trị mới:{' '}
                <strong className="text-[#5e27f7]">
                  {formatVND(editingRequest.quantity * (Number(quoteBudgetPerSet) || 0))}
                </strong>
                {quoteAmbassadorCode && (
                  <span className="ml-2 text-[#c81e68]">
                    • HH {DEFAULT_GIFT_COMMISSION_RATE}%:{' '}
                    {formatVND(
                      Math.round(
                        (editingRequest.quantity *
                          (Number(quoteBudgetPerSet) || 0) *
                          DEFAULT_GIFT_COMMISSION_RATE) /
                          100
                      )
                    )}
                  </span>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRequest(null)}
                  className="btn-outline-pill !py-2 !text-xs"
                >
                  Hủy
                </button>
                <button type="submit" disabled={savingQuote} className="btn-violet !py-2 !text-xs">
                  {savingQuote ? 'Đang lưu...' : 'Lưu cập nhật dự án'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
