import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Download,
  Edit3,
  Gift,
  KeyRound,
  Link2,
  Mail,
  Phone,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  User,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { resolveAmbassadorAvatar } from '../data/b2aPagesContent';
import {
  Ambassador,
  AmbassadorDashboard,
  AmbassadorTab,
  AuthUser,
  OrderStatus,
  Product,
} from '../types';
import {
  buildReferralLink,
  DEFAULT_GIFT_COMMISSION_RATE,
  FALLBACK_PRODUCT_IMAGE,
  formatDateTime,
  formatVND,
  GIFT_STATUS_META,
  ORDER_STATUS_META,
} from '../utils/format';

interface AmbassadorProfilePageProps {
  currentUser: AuthUser;
  dashboard: AmbassadorDashboard | null;
  products: Product[];
  loading: boolean;
  onRefreshDashboard: () => Promise<void> | void;
  onProfileUpdated?: (updated: Ambassador) => Promise<void> | void;
  onNavigateTab: (tab: AmbassadorTab) => void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

type OrderFilter = 'ALL' | OrderStatus;

export const AmbassadorProfilePage: React.FC<AmbassadorProfilePageProps> = ({
  currentUser,
  dashboard,
  products,
  loading,
  onRefreshDashboard,
  onProfileUpdated,
  onNavigateTab,
  notify,
}) => {
  const amb = dashboard?.ambassador ?? null;

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('ALL');
  const [orderSearch, setOrderSearch] = useState('');

  // Password modal state
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [name, setName] = useState('');
  const [segment, setSegment] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [curatedIds, setCuratedIds] = useState<number[]>([]);

  useEffect(() => {
    if (!amb) return;
    setName(amb.name);
    setSegment(amb.segment);
    setPhone(amb.phone);
    setEmail(amb.email);
    setBio(amb.bio);
    setAvatarUrl(amb.avatarUrl);
    setCuratedIds(amb.curatedProductIds ?? []);
  }, [amb]);

  const curatedProducts = useMemo(() => {
    if (!amb) return [];
    const ids = editing ? curatedIds : amb.curatedProductIds ?? [];
    return products.filter((p) => ids.includes(p.id));
  }, [amb, editing, curatedIds, products]);

  const filteredOrders = useMemo(() => {
    const list = dashboard?.referredOrders ?? [];
    const q = orderSearch.trim().toLowerCase();
    return list.filter((o) => {
      if (orderFilter !== 'ALL' && o.status !== orderFilter) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q)
      );
    });
  }, [dashboard?.referredOrders, orderFilter, orderSearch]);

  const handleCopyCode = () => {
    if (!amb) return;
    void navigator.clipboard?.writeText(amb.code);
    setCopiedCode(true);
    notify(
      'success',
      `Đã sao chép mã ${amb.code}`,
      `Khách hàng nhập mã này sẽ nhận ưu đãi -${amb.partnerDiscountRate}% và ghi nhận hoa hồng ${amb.commissionRate}%.`
    );
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyReferralLink = () => {
    if (!amb) return;
    const url = buildReferralLink(amb.code);
    void navigator.clipboard?.writeText(url);
    notify('success', `Đã sao chép Link giới thiệu ${amb.code}`, url);
  };

  const handleExportOrdersCsv = () => {
    if (!amb || filteredOrders.length === 0) {
      notify('info', 'Không có đơn hàng để xuất CSV');
      return;
    }
    const header = ['MaDon', 'KhachHang', 'SDT', 'ThucThu', 'TrangThai', 'HoaHong', 'NgayTao'];
    const rows = filteredOrders.map((o) => [
      o.orderCode,
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerPhone,
      o.finalTotal,
      o.status,
      o.commissionAmount,
      o.createdAt,
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ho-so-${amb.code.toLowerCase()}-orders.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify('success', 'Đã xuất CSV đơn hàng giới thiệu');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      notify('warning', 'Thiếu mật khẩu', 'Nhập mật khẩu hiện tại và mật khẩu mới.');
      return;
    }
    if (newPassword.length < 6) {
      notify('warning', 'Mật khẩu quá ngắn', 'Mật khẩu mới tối thiểu 6 ký tự.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      notify('warning', 'Mật khẩu xác nhận chưa khớp');
      return;
    }
    setSavingPassword(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      notify('success', 'Đã đổi mật khẩu tài khoản thành công');
      setPasswordModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      notify('error', 'Đổi mật khẩu thất bại', err instanceof Error ? err.message : 'Vui lòng kiểm tra lại');
    } finally {
      setSavingPassword(false);
    }
  };

  const toggleCuratedProduct = (productId: number) => {
    setCuratedIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleCancelEdit = () => {
    if (amb) {
      setName(amb.name);
      setSegment(amb.segment);
      setPhone(amb.phone);
      setEmail(amb.email);
      setBio(amb.bio);
      setAvatarUrl(amb.avatarUrl);
      setCuratedIds(amb.curatedProductIds ?? []);
    }
    setEditing(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amb) return;

    const trimmedPhone = phone.trim();
    if (!/^[0-9]{9,12}$/.test(trimmedPhone)) {
      notify('error', 'Số điện thoại không hợp lệ', 'Vui lòng nhập số điện thoại từ 9 đến 12 chữ số.');
      return;
    }

    setSaving(true);
    try {
      const updated = await api.updateAmbassadorProfile(amb.code, {
        name: name.trim(),
        segment: segment.trim(),
        phone: trimmedPhone,
        email: email.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
        curatedProductIds: curatedIds,
      });
      await onRefreshDashboard();
      if (onProfileUpdated) {
        await onProfileUpdated(updated);
      }
      setEditing(false);
      notify(
        'success',
        'Đã cập nhật Hồ sơ Đại sứ',
        'Thông tin cá nhân và Góc Tuyển Chọn đã được lưu trực tiếp vào cơ sở dữ liệu.'
      );
    } catch (err) {
      notify(
        'error',
        'Không thể lưu Hồ sơ Đại sứ',
        err instanceof Error ? err.message : 'Vui lòng kiểm tra lại thông tin đã nhập.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading && !dashboard) {
    return (
      <div className="rounded-[26px] ring-1 ring-[#ecebf0] bg-white p-10 text-center text-sm text-[#6f6d78]">
        Đang tải Hồ sơ Đại sứ từ cơ sở dữ liệu...
      </div>
    );
  }

  if (!amb || !dashboard) {
    return (
      <div className="rounded-[26px] ring-1 ring-[#ecebf0] bg-white p-10 text-center space-y-3">
        <p className="text-base font-semibold text-[#14121a]">
          Không tìm thấy hồ sơ Đại sứ cho tài khoản @{currentUser.username}
        </p>
        <button
          type="button"
          onClick={() => void onRefreshDashboard()}
          className="inline-flex items-center gap-2 rounded-full bg-[#5e27f7] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#4918d4]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Tải lại hồ sơ
        </button>
      </div>
    );
  }

  const displayAvatar = resolveAmbassadorAvatar(amb);

  return (
    <div className="space-y-8 pb-6">
      {/* SECTION 1: PROFILE IDENTITY HERO */}
      <section className="rounded-[28px] ring-1 ring-[#ecebf0] bg-white overflow-hidden shadow-sm">
        <div
          className="px-6 py-7 sm:px-8 text-white"
          style={{
            background:
              'linear-gradient(125deg, #14121a 0%, #3d12c6 45%, #5e27f7 78%, #ff559d 100%)',
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <img
                src={displayAvatar}
                alt={amb.name}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                }}
                className="h-24 w-24 rounded-2xl object-cover border-2 border-[#ffce2b] shadow-lg bg-white/10 shrink-0"
              />
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                    <User className="h-3.5 w-3.5 text-[#ffce2b]" />
                    Hồ sơ Đại sứ Thương hiệu
                  </span>
                  <span className="rounded-full bg-[#ffce2b] px-3 py-1 text-xs font-extrabold text-[#14121a]">
                    {dashboard.tier}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                      amb.active
                        ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/40'
                        : 'bg-rose-400/20 text-rose-100 border border-rose-300/40'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {amb.active ? 'Đang hoạt động' : 'Tạm khóa'}
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  {amb.name}
                </h1>
                <p className="text-xs sm:text-sm text-white/85">
                  {amb.segment} • Tài khoản <span className="font-mono">@{currentUser.username}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-2 rounded-full bg-[#ffce2b] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#14121a] shadow-sm transition hover:bg-[#f5c218]"
              >
                {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedCode ? 'Đã sao chép' : `Mã ${amb.code}`}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyReferralLink}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25"
              >
                <Link2 className="h-4 w-4" />
                <span>Link (?ref)</span>
              </button>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25"
              >
                <KeyRound className="h-4 w-4" />
                <span>Đổi mật khẩu</span>
              </button>
              {!editing ? (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-xs sm:text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25"
                >
                  <Edit3 className="h-4 w-4" />
                  Chỉnh sửa hồ sơ
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-xs sm:text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25"
                >
                  <X className="h-4 w-4" />
                  Hủy chỉnh sửa
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Contact & Policy Strip */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-6 bg-[#f7f7f9] border-t border-[#ecebf0]">
          <div className="rounded-2xl ring-1 ring-[#ecebf0] bg-white p-4">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6f6d78]">
              Email liên hệ
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-sm font-bold text-[#14121a] break-all">
              <Mail className="h-4 w-4 shrink-0 text-[#5e27f7]" />
              {amb.email}
            </p>
          </div>
          <div className="rounded-2xl ring-1 ring-[#ecebf0] bg-white p-4">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6f6d78]">
              Số điện thoại
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-sm font-bold text-[#14121a] font-mono">
              <Phone className="h-4 w-4 shrink-0 text-[#fa7921]" />
              {amb.phone}
            </p>
          </div>
          <div className="rounded-2xl ring-1 ring-[#ecebf0] bg-white p-4">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6f6d78]">
              Tỷ lệ Hoa hồng / Ưu đãi
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-sm font-extrabold text-[#5e27f7]">
              <Award className="h-4 w-4 shrink-0 text-[#ff559d]" />
              {amb.commissionRate}% hoa hồng • -{amb.partnerDiscountRate}% khách
            </p>
          </div>
          <div className="rounded-2xl ring-1 ring-[#ecebf0] bg-white p-4">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6f6d78]">
              Góc Tuyển Chọn
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-sm font-extrabold text-[#14121a]">
              <Store className="h-4 w-4 shrink-0 text-emerald-600" />
              {curatedProducts.length} / {products.length} sản phẩm Sen
            </p>
          </div>
        </div>

        {/* Bio display (when not editing) */}
        {!editing && (
          <div className="px-6 py-5 bg-white border-t border-[#ecebf0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#6f6d78]">
                Giới thiệu Đại sứ
              </p>
              <p className="mt-1 text-sm text-[#3a3745] leading-relaxed">{amb.bio}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateTab('b2a-impact')}
                className="rounded-xl ring-1 ring-[#e2e1e8] bg-[#f7f7f9] px-3.5 py-2 text-xs font-bold text-[#14121a] hover:ring-[#5e27f7] transition"
              >
                Xem Hiệu quả B2A
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('overview')}
                className="rounded-xl bg-[#14121a] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#5e27f7] transition"
              >
                Về Portal Đại sứ
              </button>
            </div>
          </div>
        )}
      </section>

      {/* SECTION 2: LIVE EDIT PROFILE & CURATED PRODUCTS FORM (PERSISTED TO DB) */}
      {editing && (
        <section className="rounded-[26px] border-2 border-[#5e27f7] bg-white p-6 sm:p-8 shadow-md space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5e27f7]/10 px-3 py-1 text-xs font-extrabold text-[#5e27f7]">
                <Edit3 className="h-3.5 w-3.5" />
                Cập nhật trực tiếp vào cơ sở dữ liệu
              </span>
              <h2 className="mt-1.5 font-display text-xl font-bold text-[#14121a]">
                Chỉnh Sửa Thông Tin Hồ Sơ &amp; Góc Tuyển Chọn ({amb.code})
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Tỷ lệ hoa hồng ({amb.commissionRate}%) và ưu đãi (-{amb.partnerDiscountRate}%) do Quản trị viên cấu hình.
            </p>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Tên hiển thị Đại sứ *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border-2 border-slate-300 bg-[#f7f7f9] px-3.5 py-2.5 text-sm font-medium text-[#14121a] focus:border-[#5e27f7] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Phân khúc / Vai trò cộng đồng *
                </label>
                <input
                  type="text"
                  required
                  value={segment}
                  onChange={(e) => setSegment(e.target.value)}
                  className="w-full rounded-xl border-2 border-slate-300 bg-[#f7f7f9] px-3.5 py-2.5 text-sm font-medium text-[#14121a] focus:border-[#5e27f7] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Số điện thoại (9–12 chữ số) *
                </label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border-2 border-slate-300 bg-[#f7f7f9] px-3.5 py-2.5 text-sm font-mono font-medium text-[#14121a] focus:border-[#5e27f7] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Email liên hệ *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border-2 border-slate-300 bg-[#f7f7f9] px-3.5 py-2.5 text-sm font-medium text-[#14121a] focus:border-[#5e27f7] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Đường dẫn ảnh đại diện (URL hoặc đường dẫn cục bộ)
                </label>
                <input
                  type="text"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="/images/ambassadors/amb-uehgreen.jpg hoặc https://..."
                  className="w-full rounded-xl border-2 border-slate-300 bg-[#f7f7f9] px-3.5 py-2.5 text-sm text-[#14121a] focus:border-[#5e27f7] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Giới thiệu Đại sứ *
                </label>
                <textarea
                  rows={3}
                  required
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl border-2 border-slate-300 bg-[#f7f7f9] px-3.5 py-2.5 text-sm text-[#14121a] focus:border-[#5e27f7] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Curated products picker from live DB */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Sản phẩm trong Góc Tuyển Chọn ({curatedIds.length} đã chọn)
                </label>
                <span className="text-xs text-slate-500">Nhấn vào sản phẩm để bật/tắt</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {products.map((product) => {
                  const selected = curatedIds.includes(product.id);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => toggleCuratedProduct(product.id)}
                      className={`rounded-2xl border-2 p-3 text-left transition flex items-center gap-3 ${
                        selected
                          ? 'border-[#5e27f7] bg-[#5e27f7]/5 shadow-sm'
                          : 'border-slate-300 bg-[#f7f7f9] hover:border-slate-400'
                      }`}
                    >
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                        }}
                        className="h-12 w-12 rounded-xl object-cover shrink-0 border border-slate-200"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#14121a] line-clamp-2">
                          {product.name}
                        </p>
                        <p className="text-[11px] font-semibold text-[#5e27f7] mt-0.5">
                          {formatVND(product.price)}
                        </p>
                      </div>
                      <span
                        className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 ${
                          selected ? 'bg-[#5e27f7] text-white' : 'border border-slate-400 bg-white'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleCancelEdit}
                className="rounded-full border-2 border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full bg-[#5e27f7] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#4918d4] disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Đang lưu vào DB...' : 'Lưu Hồ sơ Đại sứ'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* SECTION 3: LIVE DB FINANCIAL KPI STRIP */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl ring-1 ring-[#ecebf0] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-[#6f6d78]">
            <span>Doanh thu hoàn thành</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#14121a]">
            {formatVND(dashboard.completedNetRevenue)}
          </p>
          <p className="mt-1 text-xs text-[#6f6d78]">
            {dashboard.completedOrdersCount} đơn hoàn thành / {dashboard.totalReferredOrders} tổng đơn
          </p>
        </div>

        <div className="rounded-2xl ring-1 ring-[#ecebf0] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-[#6f6d78]">
            <span>Hoa hồng bán lẻ ({amb.commissionRate}%)</span>
            <Coins className="h-4 w-4 text-[#5e27f7]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#5e27f7]">
            {formatVND(dashboard.earnedCommission)}
          </p>
          <p className="mt-1 text-xs text-[#6f6d78]">
            Chờ đối soát: {formatVND(dashboard.pendingCommission)} ({dashboard.pendingOrdersCount} đơn)
          </p>
        </div>

        <div className="rounded-2xl ring-1 ring-[#ecebf0] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-[#6f6d78]">
            <span>Hoa hồng Set Quà B2B ({DEFAULT_GIFT_COMMISSION_RATE}%)</span>
            <Gift className="h-4 w-4 text-[#fa7921]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#fa7921]">
            {formatVND(dashboard.giftServiceCommission)}
          </p>
          <p className="mt-1 text-xs text-[#6f6d78]">
            Chờ chốt: {formatVND(dashboard.pendingGiftCommission ?? 0)} ({dashboard.referredGiftRequests.length} dự án)
          </p>
        </div>

        <div className="rounded-2xl bg-[#14121a] p-5 text-white shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-white/75">
            <span>Tổng quỹ hoa hồng khả dụng</span>
            <Sparkles className="h-4 w-4 text-[#ffce2b]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#ffce2b]">
            {formatVND(dashboard.totalPayoutEligible)}
          </p>
          <p className="mt-1 text-xs text-white/70">
            Cộng gộp hoa hồng bán lẻ đã chốt + Set Quà hoàn thành
          </p>
        </div>
      </section>

      {/* SECTION 4: LIVE REFERRAL ORDERS & GIFT SET PROJECTS FROM DB */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-[26px] ring-1 ring-[#ecebf0] bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#14121a]">
                Lịch Sử Đơn Hàng Qua Mã {amb.code} ({filteredOrders.length})
              </h2>
              <p className="text-xs text-[#6f6d78]">
                Dữ liệu thời gian thực từ cơ sở dữ liệu — hoa hồng chỉ chốt trên đơn Hoàn thành
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9e9ca8]" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Tìm mã đơn / khách..."
                  className="w-40 rounded-full border border-[#e2e1e8] bg-[#f7f7f9] py-1.5 pl-8 pr-3 text-xs text-[#14121a] outline-none focus:border-[#5e27f7]"
                />
              </div>
              <button
                type="button"
                onClick={handleExportOrdersCsv}
                className="inline-flex items-center gap-1 rounded-full bg-[#f7f7f9] px-3 py-1.5 text-xs font-semibold text-[#14121a] ring-1 ring-[#e2e1e8] hover:ring-[#5e27f7]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'] as OrderFilter[]).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderFilter(st)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    orderFilter === st
                      ? 'bg-[#14121a] text-white'
                      : 'bg-[#f7f7f9] text-[#6f6d78] ring-1 ring-[#ecebf0] hover:text-[#14121a]'
                  }`}
                >
                  {st === 'ALL' ? 'Tất cả' : ORDER_STATUS_META[st].label}
                </button>
              )
            )}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d8d6e2] bg-[#f7f7f9] p-8 text-center text-sm text-[#6f6d78]">
              Chưa có đơn hàng nào ở trạng thái này.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const meta = ORDER_STATUS_META[order.status];
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl ring-1 ring-[#ecebf0] bg-[#f7f7f9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-[#5e27f7]">
                          {order.orderCode}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-[11px] text-[#6f6d78]">
                          {formatDateTime(order.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#14121a]">{order.customerName}</p>
                      <p className="text-xs text-[#6f6d78]">
                        {order.items.length} sản phẩm • Thực thu {formatVND(order.finalTotal)}
                      </p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <p className="text-[11px] font-semibold text-[#6f6d78]">Hoa hồng ghi nhận</p>
                      <p className="font-display text-base font-extrabold text-emerald-700">
                        {formatVND(order.commissionAmount)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Gift Set Projects & Curated Storefront Quick View */}
        <div className="space-y-6">
          <div className="rounded-[26px] ring-1 ring-[#ecebf0] bg-white p-6 shadow-sm space-y-4">
            <h2 className="font-display text-lg font-bold text-[#14121a] flex items-center gap-2">
              <Gift className="h-5 w-5 text-[#fa7921]" />
              Dự án Set Quà ({dashboard.referredGiftRequests.length})
            </h2>
            {dashboard.referredGiftRequests.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#d8d6e2] bg-[#f7f7f9] p-5 text-center text-xs text-[#6f6d78]">
                Chưa có dự án Set Quà B2B nào gắn mã {amb.code}.
              </p>
            ) : (
              <div className="space-y-3">
                {dashboard.referredGiftRequests.map((g) => {
                  const meta = GIFT_STATUS_META[g.status];
                  return (
                    <div
                      key={g.id}
                      className="rounded-2xl ring-1 ring-[#ecebf0] bg-[#f7f7f9] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-extrabold text-[#14121a]">
                          {g.requestCode}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#14121a]">
                        {g.organizationName || g.requesterName}
                      </p>
                      <p className="text-[11px] text-[#6f6d78]">
                        {g.quantity} set • {g.occasion}
                      </p>
                      <p className="text-xs font-extrabold text-[#fa7921]">
                        Hoa hồng dự kiến: {formatVND(g.estimatedCommission)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-[26px] ring-1 ring-[#ecebf0] bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#14121a] flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#5e27f7]" />
                Góc Tuyển Chọn ({curatedProducts.length})
              </h2>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="text-xs font-bold text-[#5e27f7] hover:underline"
              >
                Tùy chỉnh
              </button>
            </div>
            <div className="space-y-2.5">
              {curatedProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 rounded-xl ring-1 ring-[#ecebf0] bg-[#f7f7f9] p-2.5"
                >
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                    }}
                    className="h-11 w-11 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#14121a]">{p.name}</p>
                    <p className="text-[11px] text-[#6f6d78]">
                      {formatVND(p.price)} • Kho: {p.stock}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Change Password Modal */}
      {passwordModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#100d1c]/60 p-4 backdrop-blur-sm"
          onClick={() => setPasswordModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Đổi mật khẩu tài khoản Đại sứ"
            className="w-full max-w-md rounded-[26px] bg-white p-6 shadow-2xl ring-1 ring-[#ecebf0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#ecebf0] pb-3">
              <h3 className="font-display text-lg font-semibold text-[#14121a]">
                Đổi mật khẩu tài khoản
              </h3>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="rounded-full p-1.5 text-[#6f6d78] hover:bg-[#f7f7f9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-3" noValidate>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                  Mật khẩu hiện tại *
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                  Mật khẩu mới (≥ 6 ký tự) *
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                  Xác nhận mật khẩu mới *
                </label>
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="btn-outline-pill !py-2 !text-xs"
                >
                  Hủy
                </button>
                <button type="submit" disabled={savingPassword} className="btn-violet !py-2 !text-xs">
                  {savingPassword ? 'Đang lưu...' : 'Cập nhật mật khẩu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
