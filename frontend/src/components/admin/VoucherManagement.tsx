import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  PauseCircle,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../../api/client';
import { AdminVoucherPayload, Voucher } from '../../types';
import { formatVND } from '../../utils/format';
import { ConfirmModal } from '../ConfirmModal';

interface VoucherManagementProps {
  vouchers: Voucher[];
  onVouchersChanged: () => Promise<void> | void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

export const VoucherManagement: React.FC<VoucherManagementProps> = ({
  vouchers,
  onVouchersChanged,
  notify,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
  const [saving, setSaving] = useState(false);

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENT' | 'FIXED'>('PERCENT');
  const [discountValue, setDiscountValue] = useState('10');
  const [maxDiscount, setMaxDiscount] = useState('50000');
  const [minOrderAmount, setMinOrderAmount] = useState('0');
  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<Voucher | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vouchers.filter((v) => {
      if (statusFilter === 'ACTIVE' && !v.active) return false;
      if (statusFilter === 'INACTIVE' && v.active) return false;
      if (!q) return true;
      return (
        v.code.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q)
      );
    });
  }, [vouchers, search, statusFilter]);

  const openCreateModal = () => {
    setEditingVoucher(null);
    setCode('');
    setDiscountType('PERCENT');
    setDiscountValue('10');
    setMaxDiscount('50000');
    setMinOrderAmount('200000');
    setDescription('');
    setActive(true);
    setModalOpen(true);
  };

  const openEditModal = (v: Voucher) => {
    setEditingVoucher(v);
    setCode(v.code);
    setDiscountType(v.discountType);
    setDiscountValue(String(v.discountValue));
    setMaxDiscount(String(v.maxDiscount ?? 0));
    setMinOrderAmount(String(v.minOrderAmount));
    setDescription(v.description);
    setActive(v.active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedCode = code.trim().toUpperCase();
    const numericValue = Number(discountValue);
    const numericMin = Number(minOrderAmount);

    if (!/^[A-Z0-9_-]{3,40}$/.test(normalizedCode)) {
      notify('warning', 'Mã voucher chưa hợp lệ', 'Mã phải gồm 3–40 ký tự chữ hoa, số, dấu - hoặc _.');
      return;
    }
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      notify('warning', 'Giá trị giảm chưa hợp lệ', 'Vui lòng nhập giá trị lớn hơn 0.');
      return;
    }
    if (discountType === 'PERCENT' && numericValue > 100) {
      notify('warning', 'Phần trăm vượt quá 100%', 'Giảm theo % chỉ nằm trong khoảng 1–100%.');
      return;
    }
    if (!Number.isFinite(numericMin) || numericMin < 0) {
      notify('warning', 'Đơn tối thiểu không hợp lệ', 'Đơn tối thiểu phải >= 0.');
      return;
    }
    if (!description.trim()) {
      notify('warning', 'Thiếu mô tả ưu đãi', 'Vui lòng nhập mô tả ngắn để khách hàng hiểu điều kiện áp dụng.');
      return;
    }

    const payload: AdminVoucherPayload = {
      code: normalizedCode,
      discountType,
      discountValue: numericValue,
      maxDiscount: Math.max(0, Number(maxDiscount) || 0),
      minOrderAmount: numericMin,
      description: description.trim(),
      active,
    };

    setSaving(true);
    try {
      if (editingVoucher) {
        await api.updateAdminVoucher(editingVoucher.id, payload);
        notify('success', `Đã cập nhật voucher ${normalizedCode}`);
      } else {
        await api.createAdminVoucher(payload);
        notify('success', `Đã tạo mới voucher ${normalizedCode}`);
      }
      await onVouchersChanged();
      setModalOpen(false);
    } catch (err) {
      notify(
        'error',
        editingVoucher ? 'Cập nhật voucher thất bại' : 'Tạo voucher thất bại',
        err instanceof Error ? err.message : 'Vui lòng kiểm tra dữ liệu'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (v: Voucher) => {
    setTogglingId(v.id);
    try {
      await api.updateAdminVoucherStatus(v.id, !v.active);
      await onVouchersChanged();
      notify('success', `${!v.active ? 'Đã kích hoạt' : 'Đã tạm ngưng'} mã ${v.code}`);
    } catch (err) {
      notify('error', 'Không thể đổi trạng thái', err instanceof Error ? err.message : '');
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteAdminVoucher(deleteTarget.id);
      await onVouchersChanged();
      notify('success', `Đã xóa voucher ${deleteTarget.code}`);
      setDeleteTarget(null);
    } catch (err) {
      notify('error', 'Không thể xóa voucher', err instanceof Error ? err.message : '');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-[#f7f7f9] p-6 ring-1 ring-[#ecebf0]">
        <div>
          <h2 className="font-display text-2xl font-light tracking-[-0.6px] text-[#14121a]">
            Quản lý Mã Khuyến Mãi &amp; Voucher ({vouchers.length})
          </h2>
          <p className="mt-1 text-xs text-[#6f6d78]">
            Cấu hình trực tiếp các mã ưu đãi hiển thị trên trang chủ và tự động xác thực khi thanh toán giỏ hàng.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="btn-violet inline-flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          <span>Tạo Voucher mới</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9e9ca8]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã hoặc mô tả..."
            className="w-full rounded-[14px] border border-[#e2e1e8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {([
            { id: 'ALL', label: `Tất cả (${vouchers.length})` },
            { id: 'ACTIVE', label: `Đang mở (${vouchers.filter((v) => v.active).length})` },
            { id: 'INACTIVE', label: `Tạm tắt (${vouchers.filter((v) => !v.active).length})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                statusFilter === tab.id
                  ? 'bg-[#14121a] text-white'
                  : 'bg-[#f7f7f9] text-[#6f6d78] ring-1 ring-[#ecebf0] hover:text-[#14121a]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Voucher Table */}
      <div className="overflow-x-auto rounded-[24px] bg-white ring-1 ring-[#ecebf0]">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-[#ecebf0] bg-[#f7f7f9] text-xs uppercase text-[#6f6d78]">
            <tr>
              <th className="px-4 py-3">Mã Voucher</th>
              <th className="px-4 py-3">Ưu đãi</th>
              <th className="px-4 py-3">Đơn tối thiểu</th>
              <th className="px-4 py-3">Mô tả hiển thị</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ecebf0]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#6f6d78]">
                  Không tìm thấy voucher nào khớp bộ lọc.
                </td>
              </tr>
            ) : (
              filtered.map((v) => (
                <tr key={v.id} className="hover:bg-[#f7f7f9]/60">
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eeff] px-3 py-1 font-mono text-xs font-bold text-[#5e27f7]">
                      <Tag className="h-3 w-3" />
                      {v.code}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-[#14121a]">
                    {v.discountType === 'PERCENT'
                      ? `Giảm ${v.discountValue}%`
                      : `Giảm ${formatVND(v.discountValue)}`}
                  </td>
                  <td className="px-4 py-3.5 text-[#6f6d78]">
                    {v.minOrderAmount > 0 ? formatVND(v.minOrderAmount) : 'Không yêu cầu'}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3.5 text-[#3a3745]" title={v.description}>
                    {v.description}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        v.active
                          ? 'bg-[#e9fbf2] text-[#0d7a4b]'
                          : 'bg-[#f7f7f9] text-[#6f6d78]'
                      }`}
                    >
                      {v.active ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Đang áp dụng
                        </>
                      ) : (
                        <>
                          <PauseCircle className="h-3 w-3" />
                          Tạm ngưng
                        </>
                      )}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={togglingId === v.id}
                        onClick={() => void handleToggleActive(v)}
                        className="rounded-lg bg-[#f7f7f9] px-2.5 py-1 text-xs font-medium text-[#14121a] ring-1 ring-[#e2e1e8] hover:ring-[#5e27f7] disabled:opacity-50"
                      >
                        {v.active ? 'Tạm tắt' : 'Mở lại'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(v)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#f3eeff] text-[#5e27f7] hover:bg-[#5e27f7] hover:text-white"
                        aria-label={`Sửa voucher ${v.code}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(v)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#ffeef5] text-[#c81e68] hover:bg-[#ff559d] hover:text-white"
                        aria-label={`Xóa voucher ${v.code}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Voucher Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#100d1c]/60 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingVoucher ? 'Cập nhật Voucher' : 'Tạo Voucher mới'}
            className="w-full max-w-lg rounded-[26px] bg-white p-6 shadow-2xl ring-1 ring-[#ecebf0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#ecebf0] pb-3">
              <h3 className="font-display text-lg font-semibold text-[#14121a]">
                {editingVoucher ? `Cập nhật Voucher ${editingVoucher.code}` : 'Tạo Mã Voucher Mới'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 text-[#6f6d78] hover:bg-[#f7f7f9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5" noValidate>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                    Mã Voucher *
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="VD: LOTUS15"
                    className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 font-mono text-sm uppercase text-[#14121a] outline-none focus:border-[#5e27f7]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                    Loại giảm giá *
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as 'PERCENT' | 'FIXED')}
                    className="w-full rounded-[13px] border border-[#e2e1e8] bg-white px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                  >
                    <option value="PERCENT">Phần trăm (%)</option>
                    <option value="FIXED">Số tiền cố định (VNĐ)</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                    {discountType === 'PERCENT' ? 'Mức giảm (%) *' : 'Số tiền giảm (VNĐ) *'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={discountType === 'PERCENT' ? 100 : undefined}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                    Giảm tối đa (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={maxDiscount}
                    onChange={(e) => setMaxDiscount(e.target.value)}
                    className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                    Đơn tối thiểu (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(e.target.value)}
                    className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                  Mô tả ưu đãi *
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="VD: Giảm 15% cho bộ sưu tập Quà Sen Tri ân"
                  className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#f7f7f9] px-3 py-2 text-xs text-[#3a3745]">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[#5e27f7]"
                />
                <span>Kích hoạt ngay để khách hàng sử dụng</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-outline-pill !py-2 !text-xs"
                >
                  Hủy
                </button>
                <button type="submit" disabled={saving} className="btn-violet !py-2 !text-xs">
                  {saving ? 'Đang lưu...' : editingVoucher ? 'Lưu thay đổi' : 'Tạo Voucher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Xóa voucher ${deleteTarget?.code ?? ''}?`}
        description="Khách hàng sẽ không còn nhìn thấy hoặc áp dụng mã khuyến mãi này nữa."
        confirmText="Xác nhận xóa"
        cancelText="Giữ lại"
        variant="danger"
        isLoading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
};
