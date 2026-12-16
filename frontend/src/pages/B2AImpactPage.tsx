import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Calculator,
  CheckCircle2,
  Flame,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { api } from '../api/client';
import { resolveAmbassadorAvatar } from '../data/b2aPagesContent';
import { Ambassador, B2AAnalytics, CustomerTab, Product, Voucher } from '../types';
import {
  DEFAULT_GIFT_COMMISSION_RATE,
  DEFAULT_PARTNER_DISCOUNT_CAP,
  formatVND,
} from '../utils/format';

interface B2AImpactPageProps {
  viewerRole?: 'customer' | 'ambassador';
  products: Product[];
  ambassadors: Ambassador[];
  vouchers: Voucher[];
  b2aAnalytics?: B2AAnalytics | null;
  selectedAmbassador: Ambassador | null;
  onSelectAmbassador: (amb: Ambassador, openProducts?: boolean) => void;
  onJumpToCategory: (category: string) => void;
  onNavigateTab: (tab: CustomerTab) => void;
  onOpenAmbassadorPortal: () => void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

const CATEGORY_GRADIENTS = [
  'from-[#5e27f7] to-[#6976f0]',
  'from-[#ff559d] to-[#ff6bab]',
  'from-[#fa7921] to-[#ffce2b]',
  'from-[#14121a] to-[#3a3745]',
];

const TAG_TONES = [
  'bg-[#5e27f7] text-white border-[#4c19d8]',
  'bg-[#ff559d] text-white border-[#e23b84]',
  'bg-[#ffce2b] text-[#14121a] border-[#e6b315]',
  'bg-[#fa7921] text-white border-[#dc6210]',
  'bg-[#14121a] text-white border-[#09080c]',
];

function buildSmoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const c = pts[i];
    const n = pts[i + 1];
    const mx = ((c.x + n.x) / 2).toFixed(1);
    d += ` C ${mx} ${c.y.toFixed(1)}, ${mx} ${n.y.toFixed(1)}, ${n.x.toFixed(1)} ${n.y.toFixed(1)}`;
  }
  return d;
}

export const B2AImpactPage: React.FC<B2AImpactPageProps> = ({
  viewerRole = 'customer',
  products,
  ambassadors,
  vouchers,
  b2aAnalytics,
  selectedAmbassador,
  onSelectAmbassador,
  onJumpToCategory,
  onNavigateTab,
  onOpenAmbassadorPortal,
  notify,
}) => {
  const [analytics, setAnalytics] = useState<B2AAnalytics | null>(b2aAnalytics ?? null);

  const [deckSlide, setDeckSlide] = useState<0 | 1 | 2>(0);
  const [autoPlayDeck, setAutoPlayDeck] = useState(true);
  const [selectedScope, setSelectedScope] = useState<string>('ALL');
  const [chartView, setChartView] = useState<'ambassadors' | 'daily'>('ambassadors');
  const [chartMetric, setChartMetric] = useState<'revenue' | 'orders'>('revenue');
  const [hoveredIdx, setHoveredIdx] = useState<number>(0);

  // Simulator state backed by live DB ambassadors
  const [simAmbCode, setSimAmbCode] = useState<string>(
    selectedAmbassador?.code ?? ambassadors[0]?.code ?? ''
  );
  const [simOrderValue, setSimOrderValue] = useState<number>(1200000);
  const [simOrderCount, setSimOrderCount] = useState<number>(15);
  const [simGiftQty, setSimGiftQty] = useState<number>(20);
  const [simGiftBudget, setSimGiftBudget] = useState<number>(350000);

  const loadAnalytics = useCallback(async () => {
    try {
      const data = await api.getB2AAnalytics();
      setAnalytics(data);
    } catch (err) {
      notify(
        'error',
        'Không thể tải dữ liệu phân tích B2A',
        err instanceof Error ? err.message : 'Vui lòng thử làm mới lại.'
      );
    }
  }, [notify]);

  useEffect(() => {
    if (b2aAnalytics) {
      setAnalytics(b2aAnalytics);
      return;
    }
    void loadAnalytics();
  }, [b2aAnalytics, loadAnalytics]);

  useEffect(() => {
    if (!simAmbCode && ambassadors.length > 0) {
      setSimAmbCode(selectedAmbassador?.code ?? ambassadors[0].code);
    }
  }, [ambassadors, selectedAmbassador, simAmbCode]);

  useEffect(() => {
    if (!autoPlayDeck) return;
    const timer = window.setInterval(() => {
      setDeckSlide((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoPlayDeck]);

  const activeSimAmb = useMemo(
    () => ambassadors.find((a) => a.code === simAmbCode) ?? ambassadors[0] ?? null,
    [ambassadors, simAmbCode]
  );

  const maxPartnerCap = useMemo(() => {
    return (
      analytics?.partnerDiscountCap ??
      activeSimAmb?.partnerDiscountCap ??
      DEFAULT_PARTNER_DISCOUNT_CAP
    );
  }, [analytics, activeSimAmb]);

  const giftServiceCommissionRate =
    analytics?.serviceCommissionRate ?? DEFAULT_GIFT_COMMISSION_RATE;

  const simResults = useMemo(() => {
    const commRate = activeSimAmb?.commissionRate ?? 10;
    const discRate = activeSimAmb?.partnerDiscountRate ?? 5;
    const perOrderDiscount = Math.min(Math.round((simOrderValue * discRate) / 100), maxPartnerCap);
    const netPerOrder = Math.max(0, simOrderValue - perOrderDiscount);
    const retailCommission = Math.round((netPerOrder * commRate) / 100) * simOrderCount;
    const giftTotal = simGiftQty * simGiftBudget;
    const giftCommission = Math.round((giftTotal * giftServiceCommissionRate) / 100);
    return {
      commRate,
      discRate,
      perOrderDiscount,
      netPerOrder,
      retailCommission,
      giftTotal,
      giftCommission,
      totalPayout: retailCommission + giftCommission,
    };
  }, [
    activeSimAmb,
    simOrderValue,
    simOrderCount,
    simGiftQty,
    simGiftBudget,
    maxPartnerCap,
    giftServiceCommissionRate,
  ]);

  const scopedStats = useMemo(() => {
    if (!analytics) return null;
    if (selectedScope === 'ALL') {
      return {
        label: 'Toàn hệ thống B2A2C',
        revenue: analytics.completedB2aRevenue,
        earnedCommission: analytics.totalEarnedCommission,
        pendingCommission: analytics.totalPendingCommission,
        giftCommission: analytics.totalGiftCommission,
        totalOrders: analytics.b2aOrders,
        completedOrders: analytics.ambassadorPerformances.reduce((s, a) => s + a.completedOrders, 0),
        giftRequests: analytics.totalGiftRequests,
        sharePercent: analytics.b2aOrderSharePercent,
      };
    }
    const found = analytics.ambassadorPerformances.find((a) => a.code === selectedScope);
    if (!found) return null;
    const share =
      analytics.b2aOrders > 0 ? Math.round((found.totalOrders * 100) / analytics.b2aOrders) : 0;
    return {
      label: found.name,
      revenue: found.completedRevenue,
      earnedCommission: found.earnedCommission,
      pendingCommission: found.pendingCommission,
      giftCommission: found.giftCommission,
      totalOrders: found.totalOrders,
      completedOrders: found.completedOrders,
      giftRequests: found.giftRequestCount,
      sharePercent: share,
    };
  }, [analytics, selectedScope]);

  const chartBars = useMemo(() => {
    if (!analytics) return [];
    if (chartView === 'ambassadors') {
      return analytics.ambassadorPerformances.map((a) => ({
        key: a.code,
        label: a.code.replace('AMB-', ''),
        fullLabel: a.name,
        primaryValue: chartMetric === 'revenue' ? a.completedRevenue : a.totalOrders,
        secondaryValue:
          chartMetric === 'revenue' ? a.earnedCommission + a.giftCommission : a.completedOrders,
        extraText:
          chartMetric === 'revenue'
            ? `Hoa hồng chốt + Set Quà: ${formatVND(a.earnedCommission + a.giftCommission)}`
            : `${a.completedOrders} hoàn thành • ${a.giftRequestCount} dự án Set Quà`,
      }));
    }
    return analytics.dailySeries.map((d) => ({
      key: d.dateKey,
      label: d.dateLabel,
      fullLabel: `Ngày ${d.dateLabel}`,
      primaryValue: chartMetric === 'revenue' ? d.revenue : d.orderCount,
      secondaryValue: chartMetric === 'revenue' ? d.b2aRevenue : d.b2aOrderCount,
      extraText:
        chartMetric === 'revenue'
          ? `Doanh thu qua Đại sứ: ${formatVND(d.b2aRevenue)}`
          : `Đơn qua Đại sứ: ${d.b2aOrderCount} / ${d.orderCount} tổng đơn`,
    }));
  }, [analytics, chartView, chartMetric]);

  useEffect(() => {
    if (chartBars.length > 0) {
      let bestIdx = 0;
      for (let i = 1; i < chartBars.length; i++) {
        if (chartBars[i].primaryValue > chartBars[bestIdx].primaryValue) {
          bestIdx = i;
        }
      }
      setHoveredIdx(bestIdx);
    }
  }, [chartBars]);

  const activePoint = chartBars[hoveredIdx] ?? chartBars[0] ?? null;

  // SVG dimensions for right interactive chart
  const svgW = 540;
  const svgH = 220;
  const padL = 56;
  const padR = 20;
  const padT = 26;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxChartVal = useMemo(() => {
    const maxRaw = Math.max(1, ...chartBars.map((b) => b.primaryValue));
    if (chartMetric === 'orders') return Math.max(4, Math.ceil(maxRaw * 1.25));
    const step = maxRaw >= 2000000 ? 1000000 : maxRaw >= 500000 ? 250000 : 100000;
    return Math.ceil((maxRaw * 1.15) / step) * step;
  }, [chartBars, chartMetric]);

  const svgPoints = useMemo(() => {
    const n = chartBars.length;
    if (n === 0) return [];
    return chartBars.map((b, i) => {
      const x = n === 1 ? padL + plotW / 2 : padL + (plotW / n) * (i + 0.5);
      const y = padT + plotH - (b.primaryValue / maxChartVal) * plotH;
      return { x, y, item: b };
    });
  }, [chartBars, maxChartVal, plotW, plotH]);

  const statusChartRows = useMemo(() => {
    if (!analytics) return [];
    const sb = analytics.statusBreakdown;
    return [
      { label: 'Đơn Hoàn thành', value: sb.completedOrders, color: '#10b981' },
      { label: 'Đơn Đang giao', value: sb.shippingOrders, color: '#38bdf8' },
      { label: 'Đơn Chờ xử lý (Mới/Xác nhận)', value: sb.pendingOrders, color: '#ffce2b' },
      { label: 'Đơn Đã hủy', value: sb.cancelledOrders, color: '#ff559d' },
      { label: 'Set Quà Hoàn thành', value: sb.completedGifts, color: '#a78bfa' },
      { label: 'Set Quà Đã báo giá / Mới', value: sb.quotedGifts + sb.newGifts, color: '#f472b6' },
      { label: 'Set Quà Đã hủy', value: sb.cancelledGifts, color: '#94a3b8' },
    ];
  }, [analytics]);

  const maxStatusCount = Math.max(1, ...statusChartRows.map((r) => r.value));

  return (
    <div className="space-y-10 pb-6">
      {/* SECTION 1: LIVE HERO BANNER */}
      <section
        className="rounded-[28px] p-6 sm:p-9 text-white border-2 border-[#14121a]/15 shadow-md"
        style={{
          background:
            'linear-gradient(125deg, #1d0c6e 0%, #4b1ee0 48%, #5e27f7 76%, #ff559d 100%)',
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-extrabold backdrop-blur-sm">
              <BarChart3 className="h-3.5 w-3.5 text-[#ffce2b]" />
              <span>Dữ liệu hiệu suất B2A2C trực tiếp từ Cơ sở dữ liệu</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
              Hiệu Quả Mạng Lưới Đại Sứ &amp; Đối Soát Hoa Hồng Minh Bạch
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed">
              Mọi số liệu doanh thu, tỷ lệ đơn hàng, cơ cấu danh mục sản phẩm và quỹ hoa hồng bên
              dưới đều được tổng hợp trực tiếp từ cơ sở dữ liệu Lotus Shop theo thời gian thực.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#b2a-commission-simulator"
                className="inline-flex items-center gap-2 rounded-full bg-[#ffce2b] px-5 py-2.5 text-sm font-extrabold text-[#14121a] shadow-sm hover:bg-[#f5c218] transition"
              >
                <Calculator className="h-4 w-4" />
                Ước tính Hoa hồng &amp; Ưu đãi
              </a>
              <button
                type="button"
                onClick={onOpenAmbassadorPortal}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/25"
              >
                <Award className="h-4 w-4 text-[#ffce2b]" />
                <span>
                  {viewerRole === 'ambassador' ? 'Về Portal Đại sứ' : 'Đăng nhập Portal Đại sứ'}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:w-[320px] shrink-0">
            <div className="rounded-2xl bg-white/12 p-4 border border-white/20 backdrop-blur-sm">
              <p className="font-display text-2xl font-extrabold text-[#ffce2b]">
                {analytics ? `${analytics.minCommissionRate}–${analytics.maxCommissionRate}%` : '—'}
              </p>
              <p className="mt-1 text-xs text-white/80">Hoa hồng bán lẻ (từ DB)</p>
            </div>
            <div className="rounded-2xl bg-white/12 p-4 border border-white/20 backdrop-blur-sm">
              <p className="font-display text-2xl font-extrabold text-white">
                {analytics ? `-${analytics.partnerDiscountRate}%` : '—'}
              </p>
              <p className="mt-1 text-xs text-white/80">Ưu đãi đối tác cho Khách</p>
            </div>
            <div className="rounded-2xl bg-white/12 p-4 border border-white/20 backdrop-blur-sm">
              <p className="font-display text-2xl font-extrabold text-[#ffce2b]">
                {giftServiceCommissionRate}%
              </p>
              <p className="mt-1 text-xs text-white/80">Hoa hồng Set Quà B2B</p>
            </div>
            <div className="rounded-2xl bg-white/12 p-4 border border-white/20 backdrop-blur-sm">
              <p className="font-display text-2xl font-extrabold text-white">
                {analytics ? analytics.activeAmbassadors : ambassadors.length}
              </p>
              <p className="mt-1 text-xs text-white/80">Đại sứ đang hoạt động</p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: INTERACTIVE BENTO ANALYTICS (100% REAL DB) */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5e27f7]/10 border border-[#5e27f7]/25 px-3 py-1 text-xs font-extrabold text-[#5e27f7]">
              <TrendingUp className="h-3.5 w-3.5" />
              Phân tích dữ liệu Sen &amp; Báo cáo B2A2C trực tiếp
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#14121a]">
              Bức Tranh Hiệu Suất Thực Tế Mạng Lưới Đại Sứ
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            Di chuột hoặc nhấn vào từng cột trên biểu đồ để xem chi tiết doanh thu, hoa hồng &amp; số đơn từ DB
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT 5 COLS: 3-SLIDE DB DECK */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5 rounded-[26px] bg-white p-6 shadow-sm ring-1 ring-[#ecebf0]">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffeef5] px-3 py-1 text-[11px] font-semibold text-[#c81e68] ring-1 ring-[#fbcfe3]">
                  <Flame className="h-3.5 w-3.5" />
                  GÓC NHÌN {deckSlide + 1}/3
                </span>
                <button
                  type="button"
                  onClick={() => setAutoPlayDeck((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f7f9] px-3 py-1 text-[11px] font-semibold text-[#3a3745] ring-1 ring-[#ecebf0] hover:ring-[#5e27f7]"
                >
                  {autoPlayDeck ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  {autoPlayDeck ? 'Đang tự chuyển' : 'Đang tạm dừng'}
                </button>
              </div>

              {deckSlide === 0 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#14121a]">
                      Danh Mục &amp; Sản Phẩm Sen Trong Hệ Thống
                    </h3>
                    <p className="text-xs text-[#6f6d78] mt-1">
                      Lấy trực tiếp từ {analytics?.totalProducts ?? products.length} sản phẩm trong DB — nhấn để lọc theo danh mục
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-[#f7f7f9] p-3.5 ring-1 ring-[#ecebf0]">
                    {(analytics?.topProducts ?? products.slice(0, 6)).slice(0, 6).map((p, idx) => {
                      const sold = 'unitsSold' in p ? p.unitsSold : 0;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onJumpToCategory(p.category)}
                          className={`rounded-xl border px-3 py-2.5 text-left transition hover:scale-[1.02] ${
                            TAG_TONES[idx % TAG_TONES.length]
                          }`}
                        >
                          <p className="text-xs font-extrabold line-clamp-1">{p.name}</p>
                          <div className="mt-1 flex items-center justify-between text-[10.5px] opacity-90">
                            <span>{formatVND(p.price)}</span>
                            <span className="rounded-full bg-black/20 px-1.5 py-0.5 font-bold">
                              {sold > 0 ? `Bán ${sold}` : `Kho ${p.stock}`}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {deckSlide === 1 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#14121a]">
                      Cơ Cấu Nhu Cầu Theo Danh Mục Thực Tế
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Tính theo doanh thu và số lượng bán thực tế từ các đơn hàng hợp lệ trong DB
                    </p>
                  </div>
                  <div className="space-y-3 rounded-2xl border-2 border-slate-300 bg-[#f7f7f9] p-4">
                    {(analytics?.categoryDemands ?? []).map((seg, idx) => (
                      <div key={seg.category} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#14121a]">{seg.category}</span>
                          <span className="font-extrabold text-[#5e27f7]">{seg.sharePercent}%</span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${
                              CATEGORY_GRADIENTS[idx % CATEGORY_GRADIENTS.length]
                            }`}
                            style={{ width: `${Math.max(8, seg.sharePercent)}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {seg.productCount} sản phẩm • Tồn kho {seg.totalStock} • Đã bán {seg.unitsSold} ({formatVND(seg.revenue)})
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {deckSlide === 2 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#14121a]">
                      Phân Bổ Trạng Thái Đơn Hàng &amp; Set Quà
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Tổng hợp trực tiếp từ bảng đơn hàng ({analytics?.totalOrders ?? 0}) và yêu cầu Set Quà ({analytics?.totalGiftRequests ?? 0})
                    </p>
                  </div>
                  <div className="rounded-2xl border-2 border-[#14121a] bg-[#14121a] p-4 text-white space-y-3">
                    {statusChartRows.map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-white/85 font-semibold">{row.label}</span>
                          <span className="font-mono font-extrabold text-[#ffce2b]">
                            {row.value}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(6, Math.round((row.value / maxStatusCount) * 100))}%`,
                              backgroundColor: row.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Slide Switcher */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200">
              {[
                { idx: 0 as const, label: '01. Sản phẩm' },
                { idx: 1 as const, label: '02. Danh mục' },
                { idx: 2 as const, label: '03. Trạng thái' },
              ].map((s) => (
                <button
                  key={s.idx}
                  type="button"
                  onClick={() => {
                    setDeckSlide(s.idx);
                    setAutoPlayDeck(false);
                  }}
                  className={`rounded-xl px-2.5 py-2 text-xs font-bold transition border-2 ${
                    deckSlide === s.idx
                      ? 'border-[#5e27f7] bg-[#5e27f7]/10 text-[#5e27f7]'
                      : 'border-slate-200 bg-[#f7f7f9] text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT 7 COLS: LIVE DB PERFORMANCE CHART */}
          <div className="lg:col-span-7 space-y-5 rounded-[26px] bg-white p-6 shadow-sm ring-1 ring-[#ecebf0]">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffeef5] px-3 py-1 text-[11px] font-semibold text-[#c81e68]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {analytics?.activeAmbassadors ?? ambassadors.length} Đại sứ đang hoạt động
                </span>
                <h3 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#14121a]">
                  Biểu Đồ Hiệu Suất Đại Sứ &amp; Doanh Thu Thực Tế
                </h3>
              </div>

              {/* Dynamic Scope Filter from DB Ambassadors */}
              <div className="flex flex-wrap gap-1.5 rounded-2xl bg-[#f7f7f9] p-1.5 ring-1 ring-[#ecebf0]">
                <button
                  type="button"
                  onClick={() => setSelectedScope('ALL')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    selectedScope === 'ALL'
                      ? 'bg-[#5e27f7] text-white shadow-sm'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Toàn hệ thống
                </button>
                {(analytics?.ambassadorPerformances ?? []).map((amb) => (
                  <button
                    key={amb.code}
                    type="button"
                    onClick={() => setSelectedScope(amb.code)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      selectedScope === amb.code
                        ? 'bg-[#5e27f7] text-white shadow-sm'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {amb.code.replace('AMB-', '')}
                  </button>
                ))}
              </div>
            </div>

            {/* 3 Real KPI Readout Boxes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border-2 border-[#ff559d]/35 bg-[#ff559d]/5 p-4">
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#d6337c]">
                  Doanh thu hoàn thành
                </p>
                <p className="mt-1 font-display text-xl font-extrabold text-[#d6337c]">
                  {scopedStats ? formatVND(scopedStats.revenue) : '—'}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  {scopedStats ? `${scopedStats.completedOrders}/${scopedStats.totalOrders} đơn chốt` : ''}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-[#5e27f7]/35 bg-[#5e27f7]/5 p-4">
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#5e27f7]">
                  Quỹ hoa hồng thực nhận
                </p>
                <p className="mt-1 font-display text-xl font-extrabold text-[#5e27f7]">
                  {scopedStats
                    ? formatVND(scopedStats.earnedCommission + scopedStats.giftCommission)
                    : '—'}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  {scopedStats
                    ? `Bán lẻ ${formatVND(scopedStats.earnedCommission)} + Set Quà ${formatVND(scopedStats.giftCommission)}`
                    : ''}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-[#14121a] bg-[#14121a] p-4 text-white">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10.5px] font-bold text-white/75 truncate">
                    {activePoint ? activePoint.fullLabel : 'Đang tải...'}
                  </p>
                  <span className="rounded-full bg-[#5e27f7] px-2 py-0.5 text-[10px] font-extrabold">
                    DB Live
                  </span>
                </div>
                <p className="mt-1 font-display text-xl font-extrabold text-[#ffce2b]">
                  {activePoint
                    ? chartMetric === 'revenue'
                      ? formatVND(activePoint.primaryValue)
                      : `${activePoint.primaryValue} đơn hàng`
                    : '—'}
                </p>
                <p className="mt-0.5 text-[11px] text-white/75 truncate">
                  {activePoint?.extraText ?? ''}
                </p>
              </div>
            </div>

            {/* Interactive SVG Chart Box */}
            <div className="space-y-3 rounded-2xl bg-[#f7f7f9] p-4 ring-1 ring-[#ecebf0] text-[#6f6d78]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl bg-white p-1 text-xs font-semibold ring-1 ring-[#ecebf0]">
                  <button
                    type="button"
                    onClick={() => setChartView('ambassadors')}
                    className={`rounded-lg px-3 py-1 transition ${
                      chartView === 'ambassadors'
                        ? 'bg-[#14121a] text-white'
                        : 'text-slate-600 hover:text-[#14121a]'
                    }`}
                  >
                    Theo từng Đại sứ
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartView('daily')}
                    className={`rounded-lg px-3 py-1 transition ${
                      chartView === 'daily'
                        ? 'bg-[#14121a] text-white'
                        : 'text-slate-600 hover:text-[#14121a]'
                    }`}
                  >
                    7 ngày gần nhất
                  </button>
                </div>

                <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setChartMetric('revenue')}
                    className={`rounded-lg px-3 py-1 transition ${
                      chartMetric === 'revenue'
                        ? 'bg-[#ff559d] text-white'
                        : 'text-slate-600 hover:text-[#14121a]'
                    }`}
                  >
                    Doanh thu (VNĐ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric('orders')}
                    className={`rounded-lg px-3 py-1 transition ${
                      chartMetric === 'orders'
                        ? 'bg-[#5e27f7] text-white'
                        : 'text-slate-600 hover:text-[#14121a]'
                    }`}
                  >
                    Số đơn hàng
                  </button>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full min-w-[420px] h-[220px]"
                  role="img"
                  aria-label="Biểu đồ hiệu suất B2A2C từ dữ liệu thực tế"
                >
                  <defs>
                    <linearGradient id="liveChartFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor={chartMetric === 'revenue' ? '#ff559d' : '#5e27f7'}
                        stopOpacity="0.28"
                      />
                      <stop
                        offset="100%"
                        stopColor={chartMetric === 'revenue' ? '#ff559d' : '#5e27f7'}
                        stopOpacity="0.02"
                      />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Y gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = padT + plotH - ratio * plotH;
                    const val = Math.round(maxChartVal * ratio);
                    const label =
                      chartMetric === 'revenue'
                        ? val >= 1000000
                          ? `${(val / 1000000).toFixed(1)}tr`
                          : val >= 1000
                            ? `${Math.round(val / 1000)}k`
                            : '0'
                        : `${val}`;
                    return (
                      <g key={ratio}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={svgW - padR}
                          y2={y}
                          stroke="#cbd5e1"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        <text
                          x={padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="10"
                          fontWeight="700"
                          fill="currentColor"
                        >
                          {label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars */}
                  {svgPoints.map((pt, i) => {
                    const barW = Math.min(44, Math.max(20, plotW / (svgPoints.length * 2.1)));
                    const barH = Math.max(4, padT + plotH - pt.y);
                    const isActive = i === hoveredIdx;
                    return (
                      <g
                        key={pt.item.key}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(i)}
                        onClick={() => setHoveredIdx(i)}
                      >
                        <rect
                          x={pt.x - barW / 2}
                          y={pt.y}
                          width={barW}
                          height={barH}
                          rx="8"
                          fill={
                            isActive
                              ? chartMetric === 'revenue'
                                ? '#ff559d'
                                : '#5e27f7'
                              : '#cbd5e1'
                          }
                          opacity={isActive ? 0.92 : 0.65}
                        />
                        <text
                          x={pt.x}
                          y={svgH - 10}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight={isActive ? '800' : '600'}
                          fill="currentColor"
                          className={isActive ? 'text-[#14121a]' : 'text-[#6f6d78]'}
                        >
                          {pt.item.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Smooth overlay trendline when daily series */}
                  {chartView === 'daily' && svgPoints.length > 1 && (
                    <>
                      <path
                        d={`${buildSmoothPath(svgPoints)} L ${svgPoints[svgPoints.length - 1].x} ${
                          padT + plotH
                        } L ${svgPoints[0].x} ${padT + plotH} Z`}
                        fill="url(#liveChartFill)"
                      />
                      <path
                        d={buildSmoothPath(svgPoints)}
                        fill="none"
                        stroke={chartMetric === 'revenue' ? '#ff559d' : '#5e27f7'}
                        strokeWidth="2.5"
                      />
                    </>
                  )}

                  {/* Active point indicator */}
                  {svgPoints[hoveredIdx] && (
                    <circle
                      cx={svgPoints[hoveredIdx].x}
                      cy={svgPoints[hoveredIdx].y}
                      r="5.5"
                      fill="#ffffff"
                      stroke={chartMetric === 'revenue' ? '#ff559d' : '#5e27f7'}
                      strokeWidth="3"
                    />
                  )}
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: REAL DB AMBASSADOR LEADERBOARD CARDS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#14121a]">
              Hiệu Quả Chi Tiết Theo Từng Đại Sứ (Dữ Liệu DB)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Mỗi thẻ phản ánh trực tiếp doanh số hoàn thành, quỹ hoa hồng bán lẻ &amp; Set Quà của từng Đại sứ
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('ambassadors')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5e27f7] hover:underline"
          >
            <span>
              {viewerRole === 'ambassador'
                ? 'Xem Góc Tuyển Chọn các Đại sứ'
                : 'Xem danh bạ Đại sứ & Góc Tuyển Chọn'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(analytics?.ambassadorPerformances ?? []).map((perf) => {
            const matchedAmb = ambassadors.find((a) => a.code === perf.code);
            return (
              <div
                key={perf.code}
                className="flex flex-col justify-between gap-4 rounded-[24px] bg-white p-5 shadow-sm ring-1 ring-[#ecebf0]"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveAmbassadorAvatar({ code: perf.code, avatarUrl: perf.avatarUrl })}
                      alt={perf.name}
                      className="h-14 w-14 rounded-2xl object-cover border-2 border-slate-300 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-[#ffce2b] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#14121a]">
                        {perf.tier}
                      </span>
                      <h3 className="mt-1 font-display text-base font-bold text-[#14121a] truncate">
                        {perf.name}
                      </h3>
                      <p className="text-[11px] font-mono font-bold text-[#5e27f7]">{perf.code}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-[#f7f7f9] border border-slate-200 p-2.5">
                      <p className="text-[10.5px] text-slate-500 font-semibold">Doanh thu chốt</p>
                      <p className="font-display text-sm font-extrabold text-[#14121a]">
                        {formatVND(perf.completedRevenue)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#5e27f7]/10 border border-[#5e27f7]/25 p-2.5">
                      <p className="text-[10.5px] text-[#5e27f7] font-semibold">
                        Hoa hồng ({perf.commissionRate}%)
                      </p>
                      <p className="font-display text-sm font-extrabold text-[#5e27f7]">
                        {formatVND(perf.earnedCommission + perf.giftCommission)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between text-xs text-slate-600 pt-1">
                    <span>
                      Đơn hàng: <strong>{perf.completedOrders}</strong>/{perf.totalOrders}
                    </span>
                    <span>
                      Set Quà: <strong>{perf.giftRequestCount}</strong> • SP:{' '}
                      <strong>{perf.curatedProductCount}</strong>
                    </span>
                  </div>
                </div>

                {matchedAmb && (
                  <button
                    type="button"
                    onClick={() => onSelectAmbassador(matchedAmb, true)}
                    className="w-full rounded-xl bg-[#14121a] py-2.5 text-xs font-bold text-white hover:bg-[#5e27f7] transition inline-flex items-center justify-center gap-1.5"
                  >
                    <Store className="h-3.5 w-3.5" />
                    Mở Góc Tuyển Chọn {perf.code} (-{perf.partnerDiscountRate}%)
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: LIVE B2A2C COMMISSION SIMULATOR */}
      <section
        id="b2a-commission-simulator"
        className="space-y-6 rounded-[28px] bg-[#f7f7f9] p-6 shadow-sm ring-1 ring-[#ecebf0] sm:p-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#14121a] ring-1 ring-[#ecebf0]">
              <Calculator className="h-3.5 w-3.5 text-[#5e27f7]" />
              <span>Công cụ ước tính theo tỷ lệ thực trong DB</span>
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#14121a]">
              Mô Phỏng Quỹ Hoa Hồng Bán Lẻ &amp; Set Quà B2B
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {ambassadors.map((a) => (
              <button
                key={a.code}
                type="button"
                onClick={() => setSimAmbCode(a.code)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold border-2 transition ${
                  activeSimAmb?.code === a.code
                    ? 'border-[#5e27f7] bg-[#5e27f7] text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-[#5e27f7]'
                }`}
              >
                {a.code} ({a.commissionRate}%)
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5 rounded-2xl bg-white p-5 ring-1 ring-[#ecebf0]">
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                <span>Giá trị trung bình mỗi đơn bán lẻ</span>
                <span className="text-[#5e27f7]">{formatVND(simOrderValue)}</span>
              </div>
              <input
                type="range"
                min={200000}
                max={3000000}
                step={50000}
                value={simOrderValue}
                onChange={(e) => setSimOrderValue(Number(e.target.value))}
                className="w-full accent-[#5e27f7]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                <span>Số đơn hoàn thành / tháng</span>
                <span className="text-[#5e27f7]">{simOrderCount} đơn</span>
              </div>
              <input
                type="range"
                min={1}
                max={60}
                step={1}
                value={simOrderCount}
                onChange={(e) => setSimOrderCount(Number(e.target.value))}
                className="w-full accent-[#5e27f7]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                  <span>Số lượng Set Quà B2B (tối thiểu 5)</span>
                  <span className="text-[#fa7921]">{simGiftQty} set</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  step={5}
                  value={simGiftQty}
                  onChange={(e) => setSimGiftQty(Number(e.target.value))}
                  className="w-full accent-[#fa7921]"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                  <span>Ngân sách / Set (tối thiểu 150k)</span>
                  <span className="text-[#fa7921]">{formatVND(simGiftBudget)}</span>
                </div>
                <input
                  type="range"
                  min={150000}
                  max={1500000}
                  step={50000}
                  value={simGiftBudget}
                  onChange={(e) => setSimGiftBudget(Number(e.target.value))}
                  className="w-full accent-[#fa7921]"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border-2 border-[#14121a] bg-[#14121a] p-6 text-white flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white/75">
                  Đại sứ: {activeSimAmb?.code ?? '—'}
                </span>
                <span className="rounded-full bg-[#ffce2b] px-2.5 py-0.5 text-[11px] font-extrabold text-[#14121a]">
                  Hoa hồng {simResults.commRate}% • Ưu đãi -{simResults.discRate}%
                </span>
              </div>
              <div className="space-y-2 text-xs text-white/85 pt-2 border-t border-white/15">
                <div className="flex justify-between">
                  <span>Khách tiết kiệm mỗi đơn (tối đa {formatVND(maxPartnerCap)}):</span>
                  <strong className="text-[#ff6bab]">-{formatVND(simResults.perOrderDiscount)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Hoa hồng bán lẻ ({simOrderCount} đơn thực thu):</span>
                  <strong className="text-white">{formatVND(simResults.retailCommission)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Hoa hồng Set Quà B2B ({giftServiceCommissionRate}%):</span>
                  <strong className="text-white">{formatVND(simResults.giftCommission)}</strong>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-white/10 p-4 border border-white/15">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/75">
                Tổng quỹ hoa hồng ước tính / tháng
              </p>
              <p className="mt-1 font-display text-3xl font-extrabold text-[#ffce2b]">
                {formatVND(simResults.totalPayout)}
              </p>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Tính trên giá trị thực thu sau giảm giá của đơn Hoàn thành</span>
            </div>
          </div>
        </div>
      </section>

      {/* ACTIVE VOUCHERS FROM DB */}
      {vouchers.length > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-white p-5 ring-1 ring-[#ecebf0]">
          <div className="flex items-center gap-2.5">
            <Tag className="h-5 w-5 text-[#5e27f7]" />
            <span className="font-display text-sm font-bold text-[#14121a]">
              Mã ưu đãi đang hoạt động trên hệ thống ({vouchers.filter((v) => v.active).length}):
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {vouchers
              .filter((v) => v.active)
              .map((v) => (
                <span
                  key={v.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-[#f7f7f9] px-3 py-1 text-xs font-bold text-[#14121a]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="font-mono text-[#5e27f7]">{v.code}</span>
                  <span className="text-slate-600 font-normal">({v.description})</span>
                </span>
              ))}
          </div>
        </section>
      )}
    </div>
  );
};
