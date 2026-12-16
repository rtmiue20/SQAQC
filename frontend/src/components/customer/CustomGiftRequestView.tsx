import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  FileSearch,
  Gift,
  Phone,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { api } from '../../api/client';
import { Ambassador, AuthUser, GiftSetRequest } from '../../types';
import {
  DEFAULT_GIFT_COMMISSION_RATE,
  GIFT_STATUS_META,
  formatDateTime,
  formatVND,
} from '../../utils/format';
import { ConfirmModal } from '../ConfirmModal';

interface CustomGiftRequestViewProps {
  ambassadors: Ambassador[];
  selectedAmbassador: Ambassador | null;
  currentUser?: AuthUser | null;
  onRequestCreated: () => Promise<void> | void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

const GIFT_PRESETS = [
  {
    label: 'Hội thảo / CLB Sinh viên',
    occasion: 'Quà tri ân Diễn giả & Ban tổ chức Hội thảo',
    quantity: '30',
    budgetPerSet: '450000',
    customEngraving: 'Khắc laser logo CLB/Khoa lên hộp tre & thiệp giấy hạt giống',
  },
  {
    label: 'Doanh nghiệp & Đối tác',
    occasion: 'Quà tặng Đối tác Chiến lược & Sự kiện ESG',
    quantity: '50',
    budgetPerSet: '750000',
    customEngraving: 'Dập nổi logo doanh nghiệp + QR câu chuyện vùng sen Đồng Tháp',
  },
  {
    label: 'Tri ân Thầy Cô / Lễ Tết',
    occasion: 'Set Quà Sen Tri ân Dịp Lễ & Kỷ niệm Thành lập',
    quantity: '20',
    budgetPerSet: '550000',
    customEngraving: 'Thiệp thư pháp cá nhân hóa từng khách mời',
  },
];

export const CustomGiftRequestView: React.FC<CustomGiftRequestViewProps> = ({
  ambassadors,
  selectedAmbassador,
  currentUser = null,
  onRequestCreated,
  notify,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'create' | 'track'>('create');
  const [requesterName, setRequesterName] = useState(currentUser?.fullName ?? '');
  const [requesterPhone, setRequesterPhone] = useState(currentUser?.phone ?? '');
  const [organizationName, setOrganizationName] = useState('');
  const [occasion, setOccasion] = useState('');
  const [quantity, setQuantity] = useState('20');
  const [budgetPerSet, setBudgetPerSet] = useState('450000');
  const [customEngraving, setCustomEngraving] = useState('');
  const [ambassadorCode, setAmbassadorCode] = useState(selectedAmbassador?.code ?? '');
  const [ambassadorConfirmed, setAmbassadorConfirmed] = useState(Boolean(selectedAmbassador));
  const [ambassadorError, setAmbassadorError] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<GiftSetRequest | null>(null);

  // Tracking / Lookup states
  const [trackPhone, setTrackPhone] = useState(currentUser?.phone ?? '');
  const [trackRequestCode, setTrackRequestCode] = useState('');
  const [trackedRequests, setTrackedRequests] = useState<GiftSetRequest[]>([]);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackSearched, setTrackSearched] = useState(false);
  const [cancellingRequest, setCancellingRequest] = useState<GiftSetRequest | null>(null);
  const [cancellingLoading, setCancellingLoading] = useState(false);

  useEffect(() => {
    if (selectedAmbassador) {
      setAmbassadorCode(selectedAmbassador.code);
      setAmbassadorConfirmed(true);
      setAmbassadorError(null);
    }
  }, [selectedAmbassador]);

  useEffect(() => {
    if (!currentUser) return;
    setRequesterName((prev) => (prev.trim() ? prev : currentUser.fullName || ''));
    setRequesterPhone((prev) => (prev.trim() ? prev : currentUser.phone || ''));
    setTrackPhone((prev) => (prev.trim() ? prev : currentUser.phone || ''));
  }, [currentUser]);

  const loadMyRequests = async () => {
    if (!currentUser) return;
    setTrackLoading(true);
    try {
      const list = await api.getMyGiftRequests();
      setTrackedRequests(list);
      setTrackSearched(true);
    } catch {
      // Keep quiet on initial passive load
    } finally {
      setTrackLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser && activeSubTab === 'track') {
      void loadMyRequests();
    }
  }, [currentUser?.username, activeSubTab]);

  const trimmedAmbCode = ambassadorCode.trim().toUpperCase();
  const matchedGiftAmbassador = trimmedAmbCode
    ? ambassadors.find((a) => a.active && a.code.toUpperCase() === trimmedAmbCode) ?? null
    : null;
  const isAmbInputInvalid = Boolean(trimmedAmbCode) && !matchedGiftAmbassador;
  const isSelfReferral = Boolean(
    currentUser?.ambassadorCode &&
      matchedGiftAmbassador &&
      currentUser.ambassadorCode.toUpperCase() === matchedGiftAmbassador.code.toUpperCase()
  );

  const handleConfirmGiftAmbassador = () => {
    const code = ambassadorCode.trim().toUpperCase();
    if (!code) {
      setAmbassadorConfirmed(false);
      setAmbassadorError(null);
      return;
    }
    const found = ambassadors.find((a) => a.active && a.code.toUpperCase() === code) ?? null;
    if (!found) {
      setAmbassadorConfirmed(false);
      setAmbassadorError('Mã Đại sứ không tồn tại hoặc đã tạm ngưng.');
      notify('warning', 'Mã Đại sứ không hợp lệ', `Không tìm thấy mã "${code}" trong hệ thống.`);
      return;
    }
    if (
      currentUser?.ambassadorCode &&
      currentUser.ambassadorCode.toUpperCase() === found.code.toUpperCase()
    ) {
      setAmbassadorConfirmed(false);
      setAmbassadorError('Không thể tự áp mã Đại sứ của chính tài khoản bạn.');
      notify('warning', 'Không thể tự giới thiệu', 'Hệ thống chặn tự hưởng hoa hồng dịch vụ.');
      return;
    }
    setAmbassadorCode(found.code);
    setAmbassadorConfirmed(true);
    setAmbassadorError(null);
    notify(
      'success',
      `Đã xác nhận mã ${found.code}`,
      `Ưu đãi đối tác -${found.partnerDiscountRate}% & ghi nhận kết nối từ ${found.name}.`
    );
  };

  const parsedQty = Math.max(0, Number(quantity) || 0);
  const parsedBudget = Math.max(0, Number(budgetPerSet) || 0);
  const estimatedTotal = parsedQty * parsedBudget;
  const estimatedCommissionPreview = matchedGiftAmbassador
    ? Math.round((estimatedTotal * DEFAULT_GIFT_COMMISSION_RATE) / 100)
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requesterName.trim() || !requesterPhone.trim() || !occasion.trim()) {
      notify('warning', 'Thiếu thông tin bắt buộc', 'Vui lòng điền Họ tên, SĐT và Dịp tặng quà.');
      return;
    }
    const cleanPhone = requesterPhone.trim().replace(/\s+/g, '');
    if (!/^[0-9]{9,12}$/.test(cleanPhone)) {
      notify('warning', 'Số điện thoại chưa hợp lệ', 'Vui lòng nhập SĐT từ 9–12 chữ số.');
      return;
    }
    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 5) {
      notify(
        'warning',
        'Số lượng tối thiểu 5 set',
        'Dịch vụ thiết kế riêng áp dụng từ 5 hộp quà Sen trở lên.'
      );
      return;
    }
    if (Number(budgetPerSet) < 150000) {
      notify(
        'warning',
        'Ngân sách tối thiểu 150.000đ/set',
        'Vui lòng nhập ngân sách từ 150.000đ cho mỗi set quà.'
      );
      return;
    }
    if (isAmbInputInvalid) {
      setAmbassadorError('Mã Đại sứ không tồn tại hoặc đã tạm ngưng. Vui lòng xóa hoặc nhập đúng.');
      notify('warning', 'Mã Đại sứ không hợp lệ', 'Kiểm tra lại mã Đại sứ trước khi gửi.');
      return;
    }
    if (isSelfReferral) {
      setAmbassadorError('Không thể tự áp mã Đại sứ của chính bạn.');
      notify('warning', 'Không hỗ trợ tự giới thiệu', 'Vui lòng xóa mã Đại sứ của chính bạn.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createGiftRequest({
        requesterName: requesterName.trim(),
        requesterPhone: cleanPhone,
        organizationName: organizationName.trim(),
        occasion: occasion.trim(),
        quantity: Number(quantity),
        budgetPerSet: Number(budgetPerSet),
        customEngraving: customEngraving.trim(),
        ambassadorCode: matchedGiftAmbassador?.code ?? null,
        notes: notes.trim(),
      });
      setSubmittedRequest(created);
      setTrackPhone(cleanPhone);
      await onRequestCreated();
      notify(
        'success',
        `Đã gửi yêu cầu thiết kế ${created.requestCode}`,
        'Đội ngũ kỹ thuật & chế tác Lotus Shop sẽ gửi phương án demo nhanh chóng.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể gửi yêu cầu set quà';
      notify('error', 'Gửi yêu cầu thất bại', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupTrack = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanPhone = trackPhone.trim().replace(/\s+/g, '');
    if (!/^[0-9]{9,12}$/.test(cleanPhone)) {
      notify('warning', 'Số điện thoại không hợp lệ', 'Vui lòng nhập SĐT đúng 9–12 chữ số để tra cứu.');
      return;
    }
    setTrackLoading(true);
    setTrackSearched(true);
    try {
      const data = await api.lookupGiftRequests(cleanPhone, trackRequestCode.trim() || undefined);
      setTrackedRequests(data);
      if (data.length === 0) {
        notify('info', 'Không tìm thấy yêu cầu báo giá khớp thông tin');
      }
    } catch (err) {
      notify(
        'error',
        'Tra cứu thất bại',
        err instanceof Error ? err.message : 'Không thể tải danh sách yêu cầu set quà'
      );
    } finally {
      setTrackLoading(false);
    }
  };

  const handleConfirmCancelGift = async () => {
    if (!cancellingRequest) return;
    setCancellingLoading(true);
    try {
      const updated = await api.customerCancelGiftRequest(cancellingRequest.id);
      setTrackedRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      await onRequestCreated();
      notify('success', `Đã hủy yêu cầu ${updated.requestCode}`);
      setCancellingRequest(null);
    } catch (err) {
      notify(
        'error',
        'Không thể hủy yêu cầu',
        err instanceof Error ? err.message : 'Yêu cầu có thể đã chuyển trạng thái xử lý'
      );
    } finally {
      setCancellingLoading(false);
    }
  };

  return (
    <div className="grid gap-8 py-2 lg:grid-cols-12">
      {/* Service overview + Wollo Stat Estimator */}
      <div className="space-y-5 lg:col-span-5">
        <div
          className="rounded-[28px] p-7 text-white shadow-[0_24px_60px_rgba(45,12,152,0.18)]"
          style={{
            background: 'radial-gradient(circle at 22% 18%, #5e27f7 0%, #4315cc 55%, #2d0b9b 100%)',
          }}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-[#ffce2b]">
            <Gift className="h-3.5 w-3.5" />
            Thương mại hóa Dịch vụ B2A2C
          </span>
          <h1 className="mt-3.5 font-display text-[clamp(24px,3.2vw,36px)] font-light leading-[1.15] tracking-[-1.2px]">
            Dịch Vụ Thiết Kế
            <br />
            Set Quà Sen Cá Nhân Hóa
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/85">
            Giải pháp trọn gói dành cho CLB Sinh viên, Khoa/Viện trường Kinh tế và Doanh nghiệp đối
            tác: phối hợp trà búp sen, tinh dầu liên hoa, lụa tơ sen &amp; gốm thủ công theo đúng
            ngân sách.
          </p>

          <ul className="mt-5 space-y-2.5 text-xs text-white/95">
            <li className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[#ffce2b]" />
              <span>Khắc laser logo CLB / Doanh nghiệp lên hộp tre &amp; ly gốm men sen</span>
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[#ffce2b]" />
              <span>Thiệp câu chuyện Sen thiết kế riêng kèm QR truy xuất nguồn gốc Đồng Tháp</span>
            </li>
            <li className="flex items-center gap-2">
              <Award className="h-4 w-4 shrink-0 text-[#ff6bab]" />
              <span>Ghi nhận 8% hoa hồng dịch vụ minh bạch cho Đại sứ kết nối dự án</span>
            </li>
          </ul>
        </div>

        {/* Wollo Yellow & Pink Live Estimator Cards */}
        <div className="rounded-[28px] bg-[#f7f7f9] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#6f6d78]">
            Tạm tính quy mô dự án thời gian thực
          </p>

          <div className="mt-3.5 grid grid-cols-2 gap-3">
            <div className="rounded-[20px] bg-[#ffce2b] p-4 text-[#14121a]">
              <span className="text-xs">Quy mô đặt hàng</span>
              <p className="mt-2 font-display text-3xl font-light tracking-[-1.2px]">
                {parsedQty} set
              </p>
              <p className="mt-1 text-[11px] opacity-80">{formatVND(parsedBudget)} / hộp</p>
            </div>

            <div className="rounded-[20px] bg-[#ff6bab] p-4 text-white">
              <span className="text-xs">Tổng giá trị dự kiến</span>
              <p className="mt-2 font-display text-xl font-medium tracking-[-0.5px] sm:text-2xl">
                {formatVND(estimatedTotal)}
              </p>
              <p className="mt-1 text-[11px] opacity-90">
                {matchedGiftAmbassador
                  ? `HH ${matchedGiftAmbassador.code} (${DEFAULT_GIFT_COMMISSION_RATE}%): ${formatVND(estimatedCommissionPreview)}`
                  : isAmbInputInvalid
                  ? 'Mã Đại sứ không hợp lệ'
                  : 'Chưa chọn mã Đại sứ'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column Form / Tracker */}
      <div className="lg:col-span-7 space-y-4">
        {/* Sub-tab Switcher */}
        <div className="inline-flex rounded-full bg-[#f7f7f9] p-1 ring-1 ring-[#ecebf0]">
          <button
            type="button"
            onClick={() => setActiveSubTab('create')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
              activeSubTab === 'create'
                ? 'bg-[#14121a] text-white shadow-sm'
                : 'text-[#6f6d78] hover:text-[#14121a]'
            }`}
          >
            <Gift className="h-3.5 w-3.5" />
            Gửi yêu cầu thiết kế
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('track')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
              activeSubTab === 'track'
                ? 'bg-[#5e27f7] text-white shadow-sm'
                : 'text-[#6f6d78] hover:text-[#14121a]'
            }`}
          >
            <FileSearch className="h-3.5 w-3.5" />
            Theo dõi Báo giá Set Quà
          </button>
        </div>

        {activeSubTab === 'track' ? (
          <div className="space-y-4 rounded-[28px] bg-[#f7f7f9] p-6 ring-1 ring-[#ecebf0] sm:p-8">
            <div>
              <h2 className="font-display text-2xl font-light tracking-[-0.8px] text-[#14121a]">
                Theo dõi Báo giá &amp; Tiến độ Dự án Quà
              </h2>
              <p className="mt-0.5 text-xs text-[#6f6d78]">
                {currentUser
                  ? 'Tự động tải yêu cầu thuộc tài khoản của bạn hoặc tra cứu theo SĐT liên hệ.'
                  : 'Nhập đúng SĐT đã đăng ký để tra cứu báo giá Set Quà từ LotusShop.'}
              </p>
            </div>

            <form onSubmit={handleLookupTrack} className="grid gap-2.5 sm:grid-cols-12">
              <div className="relative sm:col-span-5">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9e9ca8]" />
                <input
                  type="tel"
                  value={trackPhone}
                  onChange={(e) => setTrackPhone(e.target.value)}
                  placeholder="SĐT người liên hệ *"
                  className="w-full rounded-[13px] border border-[#e2e1e8] bg-white py-2.5 pl-9 pr-3 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                />
              </div>
              <div className="relative sm:col-span-4">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9e9ca8]" />
                <input
                  type="text"
                  value={trackRequestCode}
                  onChange={(e) => setTrackRequestCode(e.target.value.toUpperCase())}
                  placeholder="Mã YC (tuỳ chọn)"
                  className="w-full rounded-[13px] border border-[#e2e1e8] bg-white py-2.5 pl-9 pr-3 font-mono text-xs uppercase text-[#14121a] outline-none focus:border-[#5e27f7]"
                />
              </div>
              <button
                type="submit"
                disabled={trackLoading}
                className="btn-violet sm:col-span-3 !py-2.5 text-xs"
              >
                {trackLoading ? 'Đang tìm...' : 'Tra cứu'}
              </button>
            </form>

            {currentUser && (
              <button
                type="button"
                onClick={() => void loadMyRequests()}
                className="text-xs font-semibold text-[#5e27f7] hover:underline"
              >
                ↻ Tải yêu cầu của tài khoản ({currentUser.fullName})
              </button>
            )}

            {trackLoading ? (
              <div className="rounded-[20px] bg-white p-8 text-center text-sm text-[#6f6d78]">
                Đang tải danh sách yêu cầu set quà...
              </div>
            ) : !trackSearched ? (
              <div className="rounded-[20px] bg-white p-8 text-center text-sm text-[#6f6d78]">
                Nhập số điện thoại liên hệ rồi nhấn <strong>Tra cứu</strong> để xem tiến độ.
              </div>
            ) : trackedRequests.length === 0 ? (
              <div className="rounded-[20px] bg-white p-8 text-center text-sm text-[#6f6d78]">
                Chưa có yêu cầu thiết kế nào khớp thông tin tìm kiếm.
              </div>
            ) : (
              <div className="space-y-3">
                {trackedRequests.map((req) => {
                  const meta = GIFT_STATUS_META[req.status];
                  const canCancel =
                    req.status === 'NEW' &&
                    Boolean(
                      currentUser &&
                        req.ownerUsername &&
                        req.ownerUsername === currentUser.username
                    );
                  return (
                    <div
                      key={req.id}
                      className="rounded-[20px] bg-white p-4 ring-1 ring-[#ecebf0]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#5e27f7]">
                              {req.requestCode}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                            >
                              {req.statusLabel || meta.label}
                            </span>
                            {req.ambassadorCode && (
                              <span className="rounded-full bg-[#ffeef5] px-2.5 py-0.5 text-[11px] font-medium text-[#c81e68]">
                                {req.ambassadorCode}
                              </span>
                            )}
                          </div>
                          <h4 className="mt-1.5 text-sm font-semibold text-[#14121a]">
                            {req.occasion}
                          </h4>
                          <p className="mt-0.5 text-xs text-[#6f6d78]">
                            {req.organizationName || req.requesterName} • {req.quantity} set ×{' '}
                            {formatVND(req.budgetPerSet)} •{' '}
                            <span className="text-[#14121a]">
                              {formatDateTime(req.createdAt)}
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-display text-base font-semibold text-[#5e27f7]">
                            {formatVND(req.estimatedTotal)}
                          </p>
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => setCancellingRequest(req)}
                              className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#ffeef5] px-2.5 py-1 text-[11px] font-semibold text-[#c81e68] transition hover:bg-[#fbd5e5]"
                            >
                              <XCircle className="h-3 w-3" />
                              Hủy yêu cầu
                            </button>
                          )}
                        </div>
                      </div>
                      {req.notes && (
                        <p className="mt-2 rounded-xl bg-[#f7f7f9] px-3 py-2 text-xs text-[#3a3745]">
                          Ghi chú / Phản hồi: {req.notes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : submittedRequest ? (
          <div className="rounded-[28px] bg-[#f7f7f9] p-8 text-center ring-1 ring-[#ecebf0]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e9fbf2] text-[#0d7a4b]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="mt-4 font-display text-2xl font-normal text-[#14121a]">
              Đã ghi nhận yêu cầu {submittedRequest.requestCode}
            </h3>
            <p className="mt-1.5 text-sm text-[#6f6d78]">
              Quy mô: <strong className="text-[#14121a]">{submittedRequest.quantity} set</strong> •
              Tổng dự kiến:{' '}
              <strong className="text-[#5e27f7]">
                {formatVND(submittedRequest.estimatedTotal)}
              </strong>
            </p>
            {submittedRequest.ambassadorCode && (
              <p className="mt-1 text-xs font-medium text-[#ff559d]">
                Đại sứ kết nối: {submittedRequest.ambassadorCode} (Hoa hồng dự kiến 8%:{' '}
                {formatVND(submittedRequest.estimatedCommission)})
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setTrackPhone(submittedRequest.requesterPhone);
                  setTrackRequestCode(submittedRequest.requestCode);
                  setSubmittedRequest(null);
                  setActiveSubTab('track');
                }}
                className="btn-outline-pill"
              >
                Theo dõi báo giá vừa gửi
              </button>
              <button
                type="button"
                onClick={() => setSubmittedRequest(null)}
                className="btn-violet"
              >
                Tạo thêm yêu cầu thiết kế mới
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-4 rounded-[28px] bg-[#f7f7f9] p-6 ring-1 ring-[#ecebf0] sm:p-8"
          >
            <div>
              <h2 className="font-display text-2xl font-light tracking-[-0.8px] text-[#14121a]">
                Phiếu Đặt Thiết Kế &amp; Báo Giá Set Quà Sen
              </h2>
              <p className="mt-0.5 text-xs text-[#6f6d78]">
                Điền nhanh thông tin bên dưới hoặc chọn mẫu gợi ý để nhận phương án phối quà chuẩn B2A2C.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {GIFT_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setOccasion(preset.occasion);
                      setQuantity(preset.quantity);
                      setBudgetPerSet(preset.budgetPerSet);
                      setCustomEngraving(preset.customEngraving);
                    }}
                    className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[#3a3745] ring-1 ring-[#e2e1e8] transition hover:text-[#5e27f7] hover:ring-[#5e27f7]"
                  >
                    + Mẫu: {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                  Họ tên người liên hệ <span className="text-[#ff559d]">*</span>
                </label>
                <input
                  type="text"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  placeholder="Nguyễn Minh Anh"
                  className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                  Số điện thoại <span className="text-[#ff559d]">*</span>
                </label>
                <input
                  type="tel"
                  value={requesterPhone}
                  onChange={(e) => setRequesterPhone(e.target.value)}
                  placeholder="0903112233"
                  className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                  Tên CLB / Khoa / Doanh nghiệp
                </label>
                <input
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="VD: CLB Khởi Nghiệp Xanh UEH"
                  className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
                />
              </div>

              <div>
                <label
                  htmlFor="gift-ambassador-input"
                  className="mb-1.5 block text-xs font-medium text-[#3a3745]"
                >
                  Mã Đại sứ giới thiệu (B2A2C)
                </label>
                <div className="relative">
                  <input
                    id="gift-ambassador-input"
                    type="text"
                    value={ambassadorCode}
                    onChange={(e) => {
                      setAmbassadorCode(e.target.value.toUpperCase());
                      setAmbassadorConfirmed(false);
                      setAmbassadorError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleConfirmGiftAmbassador();
                      }
                    }}
                    placeholder="Nhập mã Đại sứ rồi nhấn Enter..."
                    autoComplete="off"
                    className="w-full rounded-[14px] border border-[#e2e1e8] bg-white py-2.5 pl-3.5 pr-24 font-mono text-xs font-semibold uppercase text-[#14121a] outline-none transition placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-[#9e9ca8] focus:border-[#5e27f7]"
                  />
                  {matchedGiftAmbassador ? (
                    <span
                      className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white ${
                        ambassadorConfirmed ? 'bg-[#16A34A]' : 'bg-[#ff559d]'
                      }`}
                    >
                      -{matchedGiftAmbassador.partnerDiscountRate}%
                    </span>
                  ) : (
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md bg-[#f7f7f9] px-2 py-0.5 text-[10px] font-medium text-[#9e9ca8]">
                      Enter ↵
                    </span>
                  )}
                </div>
                {ambassadorError && (
                  <p className="mt-1 text-[11px] font-medium text-[#EF4444]">{ambassadorError}</p>
                )}
                {matchedGiftAmbassador && !ambassadorError && (
                  <p className="mt-1 text-[11px] font-medium text-[#16A34A]">
                    {ambassadorConfirmed
                      ? `Đã xác nhận: ${matchedGiftAmbassador.name} (Ưu đãi -${matchedGiftAmbassador.partnerDiscountRate}%)`
                      : `${matchedGiftAmbassador.name} (-${matchedGiftAmbassador.partnerDiscountRate}%) — Nhấn Enter để xác nhận`}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                Dịp tặng quà / Tên sự kiện <span className="text-[#ff559d]">*</span>
              </label>
              <input
                type="text"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                placeholder="VD: Quà tri ân Diễn giả / Hội thảo CLB Sinh viên..."
                className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                  Số lượng hộp quà (Chuẩn tối thiểu ≥ 5 set)
                </label>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                  Ngân sách dự kiến mỗi hộp (VNĐ, ≥ 150.000đ)
                </label>
                <input
                  type="number"
                  value={budgetPerSet}
                  onChange={(e) => setBudgetPerSet(e.target.value)}
                  className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                Yêu cầu khắc logo / cá nhân hóa thông điệp
              </label>
              <input
                type="text"
                value={customEngraving}
                onChange={(e) => setCustomEngraving(e.target.value)}
                placeholder="VD: Khắc laser logo lên hộp tre & thiệp giấy hạt giống hoa sen..."
                className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                Ghi chú thời gian &amp; địa điểm bàn giao
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="VD: Nhận mẫu demo tại Cơ sở B UEH trước ngày sự kiện 1 tuần..."
                className="w-full resize-none rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-violet w-full !py-3.5 !text-sm !font-medium"
            >
              {submitting ? 'Đang gửi yêu cầu...' : 'Gửi Yêu Cầu Thiết Kế & Nhận Báo Giá'}
            </button>
          </form>
        )}
      </div>

      <ConfirmModal
        open={Boolean(cancellingRequest)}
        title="Hủy yêu cầu thiết kế Set Quà"
        description={
          cancellingRequest
            ? `Bạn chắc chắn muốn hủy yêu cầu ${cancellingRequest.requestCode} (${cancellingRequest.occasion})?`
            : ''
        }
        confirmText="Xác nhận hủy"
        cancelText="Giữ lại"
        variant="danger"
        isLoading={cancellingLoading}
        onCancel={() => setCancellingRequest(null)}
        onConfirm={() => void handleConfirmCancelGift()}
      />
    </div>
  );
};
