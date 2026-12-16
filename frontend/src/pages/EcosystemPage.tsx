import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Flower2,
  Gift,
  Orbit,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  Users,
} from 'lucide-react';
import {
  B2A2C_NODES,
  ECOSYSTEM_BENTO_PILLARS,
  EcosystemNodeId,
  VALUE_CHAIN_STEPS,
} from '../data/pagesContent';
import { resolveAmbassadorAvatar } from '../data/b2aPagesContent';
import { Ambassador, B2AAnalytics, CustomerTab, Product, Voucher } from '../types';
import { buildReferralLink, formatVND } from '../utils/format';

interface EcosystemPageProps {
  viewerRole?: 'customer' | 'ambassador';
  products: Product[];
  ambassadors: Ambassador[];
  vouchers: Voucher[];
  b2aAnalytics?: B2AAnalytics | null;
  selectedAmbassador: Ambassador | null;
  onSelectAmbassador: (amb: Ambassador, openProducts?: boolean) => void;
  onNavigateTab: (tab: CustomerTab) => void;
  onOpenAmbassadorPortal: () => void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

const NODE_ICONS: Record<EcosystemNodeId, React.ReactNode> = {
  business: <Store className="h-5 w-5" />,
  ambassador: <Award className="h-5 w-5" />,
  customer: <Users className="h-5 w-5" />,
};

export const EcosystemPage: React.FC<EcosystemPageProps> = ({
  viewerRole = 'customer',
  products,
  ambassadors,
  vouchers,
  selectedAmbassador,
  onSelectAmbassador,
  onNavigateTab,
  onOpenAmbassadorPortal,
  notify,
}) => {
  const [activeNodeId, setActiveNodeId] = useState<EcosystemNodeId>('ambassador');
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const activeNode = useMemo(
    () => B2A2C_NODES.find((node) => node.id === activeNodeId) ?? B2A2C_NODES[0],
    [activeNodeId]
  );

  const activeValueStep = VALUE_CHAIN_STEPS[activeStepIndex] ?? VALUE_CHAIN_STEPS[0];
  const activeVouchers = useMemo(() => vouchers.filter((v) => v.active), [vouchers]);

  const handleCopyVoucher = async (code: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      }
      setCopiedCode(code);
      notify('success', `Đã sao chép mã ${code}`, 'Bạn có thể dán mã này ngay khi thanh toán giỏ hàng.');
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 2500);
    } catch {
      notify('info', `Mã ưu đãi: ${code}`, 'Hãy nhập trực tiếp mã này tại bước thanh toán giỏ hàng.');
    }
  };

  const getBentoGradient = (theme: 'amber' | 'rose' | 'emerald') => {
    if (theme === 'amber') {
      return {
        bg: 'linear-gradient(145deg, #fb842b, #f26a12)',
        icon: <Award className="h-7 w-7 text-white" />,
      };
    }
    if (theme === 'rose') {
      return {
        bg: 'linear-gradient(145deg, #ff76b3, #f9579f)',
        icon: <Flower2 className="h-7 w-7 text-white" />,
      };
    }
    return {
      bg: 'linear-gradient(145deg, #6733fb, #4d19e3)',
      icon: <Gift className="h-7 w-7 text-white" />,
    };
  };

  return (
    <div className="space-y-14 py-2">
      {/* 1. Deep Indigo Outcrowd Hero + Interactive 3-Node B2A2C Visualizer */}
      <section
        className="relative overflow-hidden rounded-[32px] px-6 py-10 text-white shadow-[0_28px_65px_rgba(45,12,152,0.22)] sm:px-10 sm:py-12"
        style={{
          background: 'radial-gradient(circle at 22% 18%, #5421e8 0%, #3f13cb 52%, #2c0b9a 100%)',
        }}
      >
        <div className="relative z-10 space-y-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
                <Orbit className="h-3.5 w-3.5 text-[#ffce2b]" />
                <span>Hệ Sinh Thái Thương Mại B2A2C</span>
              </div>

              <h1 className="mt-4 font-display text-[clamp(32px,4.5vw,56px)] font-light leading-[1.12] tracking-[-1.8px] text-white">
                Hệ Sinh Thái Sen Việt
                <br />
                <span className="text-[#ffce2b]">Kết Nối Từ Vùng Sen Đến Cộng Đồng</span>
              </h1>

              <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-[15px]">
                Mô hình kết nối trực tiếp xưởng chế tác sen thiên nhiên, mạng lưới đại sứ thương
                hiệu UEH/KOC và khách hàng tổ chức — đảm bảo đồng nhất chất lượng, ưu đãi và đối
                soát minh bạch trên từng đơn hàng.
              </p>
            </div>

            {/* Live Ecosystem Counts from DB */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-[20px] bg-[#ffce2b] px-4 py-3 text-center text-[#14121a]">
                <p className="font-display text-2xl font-medium">{products.length}</p>
                <p className="mt-0.5 text-[11px] font-medium">Sản phẩm Sen</p>
              </div>
              <div className="rounded-[20px] bg-[#ff6bab] px-4 py-3 text-center text-white">
                <p className="font-display text-2xl font-medium">{ambassadors.length}</p>
                <p className="mt-0.5 text-[11px] font-medium">Đại sứ Xanh</p>
              </div>
              <div className="rounded-[20px] bg-white/15 px-4 py-3 text-center text-white backdrop-blur-sm">
                <p className="font-display text-2xl font-medium">{activeVouchers.length}</p>
                <p className="mt-0.5 text-[11px] font-medium">Voucher mở</p>
              </div>
            </div>
          </div>

          {/* Interactive 3-Node B2A2C Visualizer */}
          <div className="rounded-[26px] bg-white/10 p-4 backdrop-blur-md sm:p-6">
            <div className="grid items-center gap-3 md:grid-cols-11">
              {B2A2C_NODES.map((node, index) => {
                const isSelected = node.id === activeNodeId;
                return (
                  <React.Fragment key={node.id}>
                    <button
                      type="button"
                      onClick={() => setActiveNodeId(node.id)}
                      className={`md:col-span-3 flex flex-col items-start rounded-[20px] p-4 text-left transition ${
                        isSelected
                          ? 'bg-white text-[#14121a] shadow-lg'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                            isSelected ? 'bg-[#5e27f7] text-white' : 'bg-white/15 text-[#ffce2b]'
                          }`}
                        >
                          {NODE_ICONS[node.id]}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            isSelected
                              ? 'bg-[#ffeef5] text-[#c81e68]'
                              : 'bg-white/15 text-white'
                          }`}
                        >
                          {node.shortLabel}
                        </span>
                      </div>
                      <p className="mt-3 font-display text-base font-medium">{node.title}</p>
                      <p className={`mt-1 text-xs ${isSelected ? 'text-[#6f6d78]' : 'text-white/75'}`}>
                        {node.roleTag}
                      </p>
                    </button>

                    {index < B2A2C_NODES.length - 1 && (
                      <div className="hidden items-center justify-center md:col-span-1 md:flex">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[#ffce2b]">
                          <ArrowRight className="h-4 w-4" />
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            <div className="mt-5 flex flex-col justify-between gap-6 rounded-[20px] bg-[#1b0868]/75 p-5 lg:flex-row lg:items-center">
              <div className="max-w-2xl space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#ffce2b] px-3 py-0.5 text-[11px] font-semibold text-[#14121a]">
                    Vai trò {activeNode.shortLabel}
                  </span>
                  <h2 className="font-display text-xl font-normal text-white">{activeNode.title}</h2>
                </div>
                <p className="text-sm leading-relaxed text-white/85">{activeNode.summary}</p>
                <ul className="grid gap-2 sm:grid-cols-3">
                  {activeNode.commitments.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 rounded-xl bg-white/10 p-2.5 text-xs text-white/95"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffce2b]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() =>
                  onNavigateTab(
                    viewerRole === 'ambassador' && activeNode.targetTab === 'gift-service'
                      ? 'ambassadors'
                      : activeNode.targetTab
                  )
                }
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[13px] bg-[#ff6bab] px-5 py-3 text-sm font-medium text-white shadow-lg transition hover:bg-[#ff559d]"
              >
                <span>
                  {viewerRole === 'ambassador' && activeNode.targetTab === 'gift-service'
                    ? 'Xem Góc Tuyển Chọn của tôi'
                    : activeNode.ctaLabel}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Staggered 3-Card Bento Trio (01 / 02 / 03 Outcrowd Signature Layout) */}
      <section className="space-y-8">
        <div className="text-center">
          <h2 className="display-title">
            Ba Điểm Chạm
            <br />
            Trong Hệ Sinh Thái Lotus
          </h2>
        </div>

        <div className="mx-auto grid max-w-[1060px] gap-6 pt-4 md:grid-cols-3 md:items-start">
          {ECOSYSTEM_BENTO_PILLARS.map((pillar) => {
            const g = getBentoGradient(pillar.theme);
            return (
              <article
                key={pillar.index}
                className={`group flex min-h-[360px] flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-5 transition duration-300 hover:-translate-y-2 hover:shadow-[0_20px_44px_rgba(20,18,26,0.08)] ${
                  pillar.elevated ? 'md:-mt-8' : ''
                }`}
              >
                <div className="px-2 pb-5 pt-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#6f6d78]">
                    {pillar.eyebrow}
                  </p>
                  <h3 className="mt-1.5 text-[18px] font-normal leading-snug text-[#14121a]">
                    {pillar.title}
                  </h3>
                </div>

                <div
                  style={{ background: g.bg }}
                  className="flex min-h-[215px] flex-col justify-between rounded-[22px] p-5 text-white"
                >
                  <div className="flex items-start justify-between">
                    <div className="rounded-2xl bg-white/15 p-2.5 backdrop-blur-sm">{g.icon}</div>
                    <span className="font-display text-[64px] font-light leading-[0.85] tracking-[-3px]">
                      {pillar.index}
                    </span>
                  </div>

                  <p className="my-4 text-xs leading-relaxed text-white/95">{pillar.description}</p>

                  <button
                    type="button"
                    onClick={() =>
                      onNavigateTab(
                        viewerRole === 'ambassador' && pillar.targetTab === 'gift-service'
                          ? 'b2a-impact'
                          : pillar.targetTab
                      )
                    }
                    className="inline-flex w-full items-center justify-between rounded-[13px] bg-white px-4 py-2.5 text-xs font-medium text-[#14121a] transition hover:bg-[#0d0b14] hover:text-white"
                  >
                    <span>
                      {viewerRole === 'ambassador' && pillar.targetTab === 'gift-service'
                        ? 'Xem Hiệu quả B2A'
                        : pillar.ctaLabel}
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. Interactive 4-Step Lotus Value Chain */}
      <section className="rounded-[28px] bg-[#f7f7f9] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-[#5e27f7] shadow-sm">
              Hành trình kiểm soát chất lượng
            </span>
            <h2 className="mt-2.5 font-display text-2xl font-light tracking-[-0.9px] text-[#14121a] sm:text-3xl">
              Quy Trình Từ Vùng Sen Đến Tay Người Nhận
            </h2>
          </div>
          <p className="text-xs text-[#6f6d78] sm:text-sm">
            Chọn từng giai đoạn để xem tiêu chuẩn kiểm soát chất lượng
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {VALUE_CHAIN_STEPS.map((item, idx) => {
            const active = idx === activeStepIndex;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => setActiveStepIndex(idx)}
                className={`flex flex-col items-start rounded-[20px] p-4 text-left transition ${
                  active
                    ? 'bg-[#0d0b14] text-white shadow-md'
                    : 'bg-white text-[#14121a] ring-1 ring-[#ecebf0] hover:ring-[#5e27f7]'
                }`}
              >
                <span
                  className={`font-display text-xs font-semibold uppercase tracking-wider ${
                    active ? 'text-[#ffce2b]' : 'text-[#5e27f7]'
                  }`}
                >
                  Bước {item.step}
                </span>
                <p className="mt-1.5 font-display text-base font-medium">{item.title}</p>
                <p
                  className={`mt-1.5 line-clamp-2 text-xs leading-relaxed ${
                    active ? 'text-white/80' : 'text-[#6f6d78]'
                  }`}
                >
                  {item.summary}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 rounded-[22px] bg-white p-5 ring-1 ring-[#ecebf0]">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#5e27f7]">
            <ShieldCheck className="h-4 w-4" />
            <span>
              Tiêu chuẩn giai đoạn {activeValueStep.step}: {activeValueStep.standard}
            </span>
          </div>
          <h3 className="mt-1.5 font-display text-lg font-medium text-[#14121a]">
            {activeValueStep.title}
          </h3>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {activeValueStep.detailPoints.map((point) => (
              <div
                key={point}
                className="flex items-start gap-2 rounded-[14px] bg-[#f7f7f9] p-3 text-xs text-[#3a3745]"
              >
                <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5e27f7]" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Live Partner & Ambassador Network Directory + Active Vouchers */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffeef5] px-3 py-1 text-xs font-medium text-[#c81e68]">
              <Sparkles className="h-3.5 w-3.5" />
              Mạng lưới đối tác trực tiếp từ DB
            </span>
            <h2 className="mt-2 font-display text-2xl font-light tracking-[-0.9px] text-[#14121a] sm:text-3xl">
              Đại Sứ Đồng Hành &amp; Ưu Đãi Cộng Đồng
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('ambassadors')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5e27f7] hover:underline sm:text-sm"
          >
            <span>Xem Góc Đại sứ đầy đủ</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {ambassadors.length > 0 && (
          <div className="grid gap-5 lg:grid-cols-3">
            {ambassadors.map((amb) => {
              const isSelected = selectedAmbassador?.code === amb.code;
              return (
                <article
                  key={amb.id}
                  className={`flex flex-col justify-between rounded-[24px] bg-[#f7f7f9] p-5 transition ${
                    isSelected ? 'ring-2 ring-[#ff6bab]' : 'hover:bg-[#f2f1f7]'
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <img
                        src={resolveAmbassadorAvatar(amb)}
                        alt={amb.name}
                        className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-2 ring-white"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5e27f7]">
                          {amb.segment}
                        </span>
                        <h3 className="mt-1 font-display text-base font-medium text-[#14121a]">
                          {amb.name}
                        </h3>
                        <p className="mt-0.5 font-mono text-xs font-semibold text-[#ff559d]">
                          {amb.code}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3.5 line-clamp-3 text-xs leading-relaxed text-[#6f6d78]">
                      {amb.bio}
                    </p>

                    <div className="mt-4 flex items-center justify-between rounded-[14px] bg-white px-3.5 py-2.5 text-xs">
                      <span className="text-[#6f6d78]">
                        {amb.curatedProductIds.length} SP tuyển chọn
                      </span>
                      <span className="font-semibold text-[#5e27f7]">
                        Ưu đãi -{amb.partnerDiscountRate}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2">
                    <button
                      type="button"
                      onClick={() => onSelectAmbassador(amb, true)}
                      className={`flex w-full items-center justify-center gap-2 rounded-[13px] px-4 py-2.5 text-xs font-medium transition ${
                        isSelected
                          ? 'bg-[#ff6bab] text-white'
                          : 'bg-[#0d0b14] text-white hover:bg-[#5e27f7]'
                      }`}
                    >
                      <Store className="h-4 w-4" />
                      <span>
                        {isSelected
                          ? `Đang chọn ${amb.code} • Xem sản phẩm`
                          : `Mua qua mã ${amb.code} (-${amb.partnerDiscountRate}%)`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (viewerRole === 'ambassador') {
                          void handleCopyVoucher(buildReferralLink(amb.code));
                        } else {
                          onSelectAmbassador(amb, false);
                          onNavigateTab('gift-service');
                        }
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-[13px] bg-white px-3 py-2 text-xs font-medium text-[#14121a] ring-1 ring-[#e2e1e8] transition hover:ring-[#5e27f7]"
                    >
                      <Gift className="h-3.5 w-3.5 text-[#ff559d]" />
                      <span>
                        {viewerRole === 'ambassador'
                          ? `Sao chép Link ${amb.code}`
                          : `Đặt Set Quà qua ${amb.code}`}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Active Vouchers Strip */}
        {activeVouchers.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {activeVouchers.map((voucher) => {
              const isCopied = copiedCode === voucher.code;
              return (
                <div
                  key={voucher.id}
                  className="flex flex-col justify-between gap-4 rounded-[22px] bg-[#f7f7f9] p-5 ring-1 ring-[#ecebf0] sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0d0b14] px-3 py-1 font-mono text-xs font-semibold text-[#ffce2b]">
                        <Tag className="h-3 w-3" />
                        {voucher.code}
                      </span>
                      <span className="text-xs font-medium text-[#5e27f7]">
                        {voucher.minOrderAmount > 0
                          ? `Đơn tối thiểu ${formatVND(voucher.minOrderAmount)}`
                          : 'Áp dụng cho mọi đơn hàng'}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#6f6d78]">{voucher.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyVoucher(voucher.code)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[12px] bg-white px-3.5 py-2 text-xs font-medium text-[#14121a] ring-1 ring-[#e2e1e8] transition hover:ring-[#5e27f7]"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#5e27f7]" />
                        <span>Đã sao chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Sao chép mã</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Periwinkle Footer CTA */}
        <div
          className="flex flex-col items-start justify-between gap-6 rounded-[28px] p-7 text-white sm:p-9 lg:flex-row lg:items-center"
          style={{
            background: 'linear-gradient(135deg, #7280f4 0%, #6775ef 52%, #5a67e9 100%)',
          }}
        >
          <div className="max-w-2xl">
            <h3 className="font-display text-2xl font-light tracking-[-0.8px] sm:text-3xl">
              Trải Nghiệm Mua Sắm Sen Hoặc Tham Gia Mạng Lưới Đại Sứ
            </h3>
            <p className="mt-1.5 text-sm text-white/85">
              Bắt đầu chọn sản phẩm yêu thích, gửi yêu cầu thiết kế bộ quà riêng cho sự kiện hoặc
              truy cập không gian đối soát hoa hồng dành cho Đại sứ B2A.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {viewerRole === 'customer' && (
              <button
                type="button"
                onClick={() => onNavigateTab('products')}
                className="rounded-[13px] bg-white px-5 py-3 text-xs font-medium text-[#14121a] transition hover:-translate-y-0.5 sm:text-sm"
              >
                Khám phá Cửa hàng Sen
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAmbassadorPortal}
              className="rounded-[13px] border border-white/65 bg-white/10 px-5 py-3 text-xs font-normal text-white backdrop-blur-sm transition hover:bg-white hover:text-[#14121a] sm:text-sm"
            >
              {viewerRole === 'ambassador' ? 'Về Portal Đại sứ' : 'Đăng nhập Portal Đại sứ'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
