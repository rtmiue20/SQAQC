import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, ChevronDown, Gift, ShoppingBag, Sparkles } from 'lucide-react';
import {
  Ambassador,
  B2AAnalytics,
  CartItem,
  CustomerTab,
  LOTUS_CATEGORIES,
  Product,
  SortOption,
  Voucher,
} from '../../types';
import { resolveAmbassadorAvatar } from '../../data/b2aPagesContent';
import { formatVND } from '../../utils/format';
import { ProductCatalog } from './ProductCatalog';

interface LotusDribbbleLandingProps {
  products: Product[];
  vouchers: Voucher[];
  ambassadors: Ambassador[];
  b2aAnalytics: B2AAnalytics | null;
  selectedAmbassador: Ambassador | null;
  onSelectAmbassador: (amb: Ambassador | null) => void;
  loadingProducts: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  category: string;
  onCategoryChange: (cat: string) => void;
  sort: SortOption;
  onSortChange: (sort: SortOption) => void;
  cartItems: CartItem[];
  onAddToCart: (product: Product, quantity?: number) => void;
  onInspectProduct?: (product: Product) => void;
  onlyAmbassadorCurated: boolean;
  onToggleAmbassadorCurated: (only: boolean) => void;
  onNavigateTab: (tab: CustomerTab) => void;
  onOpenAmbassadorPortal: () => void;
}

export const LotusDribbbleLanding: React.FC<LotusDribbbleLandingProps> = ({
  products,
  vouchers,
  ambassadors,
  b2aAnalytics,
  selectedAmbassador,
  onSelectAmbassador,
  loadingProducts,
  search,
  onSearchChange,
  category,
  onCategoryChange,
  sort,
  onSortChange,
  cartItems,
  onAddToCart,
  onInspectProduct,
  onlyAmbassadorCurated,
  onToggleAmbassadorCurated,
  onNavigateTab,
  onOpenAmbassadorPortal,
}) => {
  const [deckExpanded, setDeckExpanded] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [breakdownMode, setBreakdownMode] = useState<'orders' | 'gifts'>('orders');
  const [chartMetricMode, setChartMetricMode] = useState<'daily' | 'ambassadors'>('daily');
  const [drawnKey, setDrawnKey] = useState(0);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const [manifestoInView, setManifestoInView] = useState(false);
  const [integrationsInView, setIntegrationsInView] = useState(false);
  const [metricsInView, setMetricsInView] = useState(false);

  const manifestoRef = useRef<HTMLElement | null>(null);
  const integrationsRef = useRef<HTMLDivElement | null>(null);
  const metricsRef = useRef<HTMLElement | null>(null);

  // Scroll-expanding hero deck
  useEffect(() => {
    const onScroll = () => {
      setDeckExpanded(window.scrollY > 35);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Auto-rotate left 3-slide analytics carousel
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % 3);
    }, 5200);
    return () => window.clearTimeout(timer);
  }, [currentSlide]);

  useEffect(() => {
    setDrawnKey((k) => k + 1);
  }, [chartMetricMode, b2aAnalytics]);

  // IntersectionObserver for scroll-reveal sections
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          if (entry.target === manifestoRef.current) setManifestoInView(true);
          if (entry.target === integrationsRef.current) setIntegrationsInView(true);
          if (entry.target === metricsRef.current) setMetricsInView(true);
          entry.target.classList.add('in-view');
        });
      },
      { threshold: 0.2 }
    );

    const els = document.querySelectorAll('.reveal-up');
    els.forEach((el) => obs.observe(el));
    if (manifestoRef.current) obs.observe(manifestoRef.current);
    if (integrationsRef.current) obs.observe(integrationsRef.current);
    if (metricsRef.current) obs.observe(metricsRef.current);

    return () => obs.disconnect();
  }, []);

  const activeVouchers = useMemo(() => vouchers.filter((v) => v.active), [vouchers]);
  const inStockCount = useMemo(() => products.filter((p) => p.stock > 0).length, [products]);
  const totalStock = useMemo(
    () => products.reduce((sum, p) => sum + Math.max(0, p.stock), 0),
    [products]
  );

  const partnerDiscountRate =
    b2aAnalytics?.partnerDiscountRate ?? ambassadors[0]?.partnerDiscountRate ?? 5;
  const partnerDiscountCap =
    b2aAnalytics?.partnerDiscountCap ?? ambassadors[0]?.partnerDiscountCap ?? 50000;
  const minCommRate = b2aAnalytics?.minCommissionRate ?? 10;
  const maxCommRate = b2aAnalytics?.maxCommissionRate ?? 15;
  const giftServiceRate = b2aAnalytics?.serviceCommissionRate ?? 8;

  // Dynamic tags derived strictly from real DB categories, products & ambassadors
  const dynamicTags = useMemo(() => {
    const tags: { label: string; query: string; category?: string; ambassadorCode?: string }[] = [
      ...LOTUS_CATEGORIES.map((cat) => ({
        label: `#${cat.split('&')[0].trim().replace(/\s+/g, '')}`,
        query: '',
        category: cat,
      })),
      ...ambassadors.map((amb) => ({
        label: `#${amb.code}`,
        query: '',
        ambassadorCode: amb.code,
      })),
      ...products.slice(0, 4).map((p) => {
        const short = p.name.split(' ').slice(0, 3).join(' ');
        return {
          label: short,
          query: short,
        };
      }),
    ];
    return tags;
  }, [products, ambassadors]);

  // Exact DB Category & Stock Distribution (no fabricated +18% offsets or Math.max(1, stock))
  const liveCategoryDistribution = useMemo(() => {
    if (products.length === 0) return [];
    const safeTotalStock = Math.max(1, totalStock);
    const catRows = LOTUS_CATEGORIES.map((cat) => {
      const catProducts = products.filter((p) => p.category === cat);
      const catStock = catProducts.reduce((acc, p) => acc + Math.max(0, p.stock), 0);
      const pct = totalStock > 0 ? Math.round((catStock / safeTotalStock) * 100) : 0;
      return {
        label: `${cat} (${catProducts.length} SP • ${catStock} tồn)`,
        pct,
      };
    });

    const curatedSet = new Set(ambassadors.flatMap((a) => a.curatedProductIds));
    const curatedPct = Math.round((curatedSet.size / Math.max(1, products.length)) * 100);
    const inStockPct = Math.round((inStockCount / Math.max(1, products.length)) * 100);

    return [
      { label: `Còn hàng (${inStockCount}/${products.length} SP)`, pct: inStockPct },
      { label: `Đại sứ tuyển chọn (${curatedSet.size}/${products.length} SP)`, pct: curatedPct },
      ...catRows,
    ];
  }, [products, ambassadors, totalStock, inStockCount]);

  // Real 7-day SVG chart points from b2aAnalytics.dailySeries
  const dailySeries = b2aAnalytics?.dailySeries ?? [];
  const dailyChartPoints = useMemo(() => {
    if (dailySeries.length === 0) return [];
    const maxRev = Math.max(1, ...dailySeries.map((d) => d.revenue));
    return dailySeries.map((d, idx) => {
      const x = dailySeries.length === 1 ? 50 : (idx / (dailySeries.length - 1)) * 100;
      const y = 86 - (d.revenue / maxRev) * 72;
      return { ...d, x, y };
    });
  }, [dailySeries]);

  const dailyPathD =
    dailyChartPoints.length > 0
      ? 'M ' + dailyChartPoints.map((pt) => `${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' L ')
      : '';

  const dynamicFaqs = useMemo(
    () => [
      {
        q: 'Mô hình B2A2C và mã Đại sứ trên Lotus Shop hoạt động như thế nào?',
        a: `Lotus Shop kết nối trực tiếp Nhà sản xuất Sen (Business) → Đại sứ (${ambassadors.map((a) => a.code).join(', ') || 'đối tác'}) → Khách hàng. Khi chọn Góc Đại sứ, khách hàng nhận ưu đãi đối tác -${partnerDiscountRate}% (tối đa ${formatVND(partnerDiscountCap)}) và Đại sứ nhận hoa hồng ${minCommRate}%–${maxCommRate}% trên doanh thu thực thu khi đơn Hoàn thành.`,
      },
      {
        q: 'Tôi có thể áp dụng Voucher nào khi đặt hàng trực tuyến?',
        a:
          activeVouchers.length > 0
            ? `Hiện có ${activeVouchers.length} mã đang mở: ${activeVouchers
                .map((v) => `${v.code} (${v.description})`)
                .join('; ')}. Bạn có thể chọn dùng Voucher hoặc dùng ưu đãi đối tác từ Mã Đại sứ trong giỏ hàng.`
            : 'Bạn có thể nhập Voucher khuyến mãi hoặc chọn Mã Đại sứ ngay trong Giỏ hàng để được giảm giá trực tiếp.',
      },
      {
        q: 'Dịch vụ đặt Set Quà Thiết Kế Riêng hỗ trợ từ số lượng bao nhiêu?',
        a: `Lotus Shop nhận thiết kế, in ép kim hoặc khắc laser logo CLB, Khoa và Doanh nghiệp từ 5 set trở lên (ngân sách tối thiểu 150.000 ₫/set), đồng thời ghi nhận ${giftServiceRate}% hoa hồng dịch vụ cho Đại sứ kết nối.`,
      },
      {
        q: 'Hệ thống bảo mật tài khoản và phân quyền dữ liệu người dùng ra sao?',
        a: 'Nền tảng vận hành trên kiến trúc Spring Security 6 JWT & RBAC cho 3 vai trò đăng nhập (Khách hàng, Đại sứ, Quản trị) cùng quyền Khách vãng lai, đảm bảo mỗi tài khoản chỉ truy cập và thao tác trên đúng dữ liệu thuộc phạm vi được phân quyền.',
      },
    ],
    [ambassadors, activeVouchers, partnerDiscountRate, partnerDiscountCap, minCommRate, maxCommRate, giftServiceRate]
  );

  const scrollToCatalog = () => {
    const el = document.getElementById('product-catalog');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleTagClick = (tag: { query: string; category?: string; ambassadorCode?: string }) => {
    if (tag.ambassadorCode) {
      const found = ambassadors.find((a) => a.code === tag.ambassadorCode);
      if (found) {
        onSelectAmbassador(found);
        onToggleAmbassadorCurated(true);
      }
    } else if (tag.category) {
      onSearchChange('');
      onCategoryChange(tag.category);
      onToggleAmbassadorCurated(false);
    } else {
      onCategoryChange('Tất cả');
      onSearchChange(tag.query);
    }
    scrollToCatalog();
  };

  const orderStatusRows = useMemo(() => {
    const sb = b2aAnalytics?.statusBreakdown;
    if (!sb) return [];
    const total = Math.max(
      1,
      sb.completedOrders + sb.shippingOrders + sb.pendingOrders + sb.cancelledOrders
    );
    return [
      { label: 'Hoàn thành', count: sb.completedOrders, pct: Math.round((sb.completedOrders / total) * 100), color: '#10b981' },
      { label: 'Đang giao', count: sb.shippingOrders, pct: Math.round((sb.shippingOrders / total) * 100), color: '#5e27f7' },
      { label: 'Chờ xử lý', count: sb.pendingOrders, pct: Math.round((sb.pendingOrders / total) * 100), color: '#f59e0b' },
      { label: 'Đã hủy', count: sb.cancelledOrders, pct: Math.round((sb.cancelledOrders / total) * 100), color: '#ff559d' },
    ];
  }, [b2aAnalytics]);

  const giftStatusRows = useMemo(() => {
    const sb = b2aAnalytics?.statusBreakdown;
    if (!sb) return [];
    const total = Math.max(
      1,
      sb.completedGifts + sb.quotedGifts + sb.newGifts + sb.cancelledGifts
    );
    return [
      { label: 'Đã bàn giao', count: sb.completedGifts, pct: Math.round((sb.completedGifts / total) * 100), color: '#10b981' },
      { label: 'Đã báo giá', count: sb.quotedGifts, pct: Math.round((sb.quotedGifts / total) * 100), color: '#5e27f7' },
      { label: 'Mới tiếp nhận', count: sb.newGifts, pct: Math.round((sb.newGifts / total) * 100), color: '#f59e0b' },
      { label: 'Đã hủy', count: sb.cancelledGifts, pct: Math.round((sb.cancelledGifts / total) * 100), color: '#ff559d' },
    ];
  }, [b2aAnalytics]);

  const activeRows = breakdownMode === 'orders' ? orderStatusRows : giftStatusRows;

  return (
    <div className="space-y-16 pb-4">
      {/* ==================== SECTION 1: HERO & SCROLL-EXPANDING 3D SHOWCASE ==================== */}
      <section className="pt-4">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#f5f5f7] px-4 py-1.5 text-xs font-medium text-[#3a3745]">
            <span className="h-2 w-2 rounded-full bg-[#5e27f7]" />
            <span>
              Hệ sinh thái Sen &amp; Thiên nhiên B2A2C •{' '}
              {loadingProducts
                ? 'Đang đồng bộ dữ liệu...'
                : `${products.length} Sản phẩm • ${ambassadors.length} Đại sứ Xanh`}
            </span>
          </div>

          <h1 className="font-display text-[clamp(36px,5.4vw,68px)] font-light leading-[1.1] tracking-[-2.1px] text-[#14121a]">
            Lan Tỏa Tinh Hoa Sen Việt
            <br />
            Cùng Cộng Đồng Đại Sứ Xanh
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-[14.5px] font-normal leading-relaxed text-[#6f6d78]">
            Kết nối trực tiếp xưởng trà &amp; hương trị liệu Sen thiên nhiên qua mạng lưới Đại sứ CLB
            Sinh viên UEH &amp; KOC sống xanh với ưu đãi đối tác{' '}
            <strong className="text-[#14121a]">-{partnerDiscountRate}%</strong>
            {activeVouchers.length > 0 && (
              <>
                , voucher{' '}
                <strong className="text-[#5e27f7]">
                  {activeVouchers.map((v) => v.code).join(', ')}
                </strong>
              </>
            )}{' '}
            và dịch vụ chế tác Set Quà riêng.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <button type="button" onClick={scrollToCatalog} className="btn-violet">
              <ShoppingBag className="h-4 w-4" />
              <span>Khám phá Cửa hàng Sen</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('gift-service')}
              className="btn-outline-pill"
            >
              <Gift className="h-4 w-4 text-[#5e27f7]" />
              <span>Đặt Set Quà Thiết Kế Riêng</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('ambassadors')}
              className="btn-outline-pill"
            >
              <Award className="h-4 w-4 text-[#ff559d]" />
              <span>Góc Đại sứ (-{partnerDiscountRate}%)</span>
            </button>
          </div>
        </div>

        {/* Stacked Tilted 3D Deck */}
        <div className="mt-8">
          <div className={`stacked-deck ${deckExpanded ? 'expanded' : ''}`}>
            <div className="deck-layer deck-yellow" />
            <div className="deck-layer deck-pink" />

            <div className="deck-indigo" id="indigoShowcase">
              <svg
                className="block h-auto w-full"
                viewBox="0 0 1120 760"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-label="Lotus Shop B2A2C 3D Visual"
              >
                <defs>
                  <radialGradient id="bgGlow1" cx="30%" cy="22%" r="55%">
                    <stop offset="0%" stopColor="#6a38ff" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#3c11c4" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="orbGrad" cx="32%" cy="28%" r="68%">
                    <stop offset="0%" stopColor="#fff4d6" />
                    <stop offset="36%" stopColor="#b9b5f8" />
                    <stop offset="75%" stopColor="#4e54c8" />
                    <stop offset="100%" stopColor="#21186e" />
                  </radialGradient>
                  <radialGradient id="smileyGrad" cx="34%" cy="26%" r="72%">
                    <stop offset="0%" stopColor="#e3edc2" />
                    <stop offset="38%" stopColor="#a8b8f0" />
                    <stop offset="82%" stopColor="#4753d4" />
                    <stop offset="100%" stopColor="#281d92" />
                  </radialGradient>
                  <linearGradient id="heartSide" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ffca28" />
                    <stop offset="52%" stopColor="#fb7118" />
                    <stop offset="100%" stopColor="#e1410a" />
                  </linearGradient>
                  <linearGradient id="heartFace" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ffb8da" />
                    <stop offset="100%" stopColor="#ff65a8" />
                  </linearGradient>
                  <linearGradient id="pencilBody" x1="0" y1="0" x2="1" y2="0.6">
                    <stop offset="0%" stopColor="#fff0a6" />
                    <stop offset="55%" stopColor="#ffd23f" />
                    <stop offset="100%" stopColor="#f59e0b" />
                  </linearGradient>
                  <linearGradient id="phoneFrame" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#7546ff" />
                    <stop offset="100%" stopColor="#33119e" />
                  </linearGradient>
                  <linearGradient id="coneGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ff7e47" />
                    <stop offset="100%" stopColor="#d9380f" />
                  </linearGradient>
                </defs>

                <rect width="1120" height="760" fill="url(#bgGlow1)" />
                <circle cx="435" cy="195" r="165" stroke="rgba(255,255,255,0.42)" strokeWidth="1.3" />
                <circle cx="448" cy="200" r="118" stroke="rgba(255,255,255,0.55)" strokeWidth="1.4" />
                <ellipse cx="195" cy="315" rx="46" ry="26" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
                <path d="M560 250 C710 290, 815 385, 875 490" stroke="rgba(255,255,255,0.52)" strokeWidth="1.5" />
                <path d="M110 465 C180 390, 290 420, 395 510" stroke="rgba(255,255,255,0.42)" strokeWidth="1.4" />

                <g className="float-slow">
                  <circle cx="446" cy="200" r="82" fill="url(#orbGrad)" />
                  <path
                    d="M374 234 C405 190, 476 186, 525 218 C514 261, 474 282, 435 280 C403 278, 383 257, 374 234Z"
                    fill="#251c7a"
                    opacity="0.58"
                  />
                  <circle cx="428" cy="188" r="8.5" fill="#2c2484" />
                </g>

                <g className="float-rot" transform="translate(635, 60) scale(0.92)">
                  <path
                    d="M98 62 C62 12, 0 38, 4 106 C9 175, 92 228, 128 258 L166 244 C205 198, 254 134, 232 76 C214 28, 146 22, 118 68 Z"
                    fill="url(#heartSide)"
                    transform="translate(-18, 18)"
                  />
                  <path
                    d="M114 68 C82 16, 12 36, 16 104 C20 172, 108 228, 138 250 C174 222, 246 154, 236 86 C228 32, 152 20, 114 68 Z"
                    fill="url(#heartFace)"
                  />
                  <path
                    d="M118 106 C100 76, 62 86, 65 124 C68 160, 116 190, 132 202 C152 186, 192 148, 186 112 C181 82, 138 76, 118 106 Z"
                    fill="#2a0c8f"
                  />
                </g>

                <g className="float-med" transform="translate(140, 260) scale(0.9)">
                  <path
                    d="M12 36 L168 12 C182 10, 196 18, 204 30 L254 106 C260 116, 254 128, 240 131 L188 142 L202 184 C205 193, 194 200, 185 194 L132 154 L76 165 C62 168, 48 160, 41 148 L4 56 C-1 45, 4 37, 12 36Z"
                    fill="#190e5b"
                    transform="translate(0, 14)"
                  />
                  <path
                    d="M12 36 L168 12 C182 10, 196 18, 204 30 L254 106 C260 116, 254 128, 240 131 L188 142 L202 184 C205 193, 194 200, 185 194 L132 154 L76 165 C62 168, 48 160, 41 148 L4 56 C-1 45, 4 37, 12 36Z"
                    fill="#33287e"
                  />
                  <ellipse cx="94" cy="96" rx="15" ry="10" stroke="#b9b4e8" strokeWidth="2" />
                  <ellipse cx="140" cy="88" rx="13" ry="9" stroke="#b9b4e8" strokeWidth="2" />
                  <ellipse cx="182" cy="81" rx="10" ry="7" stroke="#b9b4e8" strokeWidth="2" />
                </g>

                <g transform="translate(415, 240) rotate(36 160 140) scale(0.88)">
                  <rect x="115" y="75" width="76" height="320" rx="8" fill="url(#pencilBody)" />
                  <line x1="140" y1="75" x2="140" y2="395" stroke="#d97706" strokeWidth="2" opacity="0.45" />
                  <line x1="166" y1="75" x2="166" y2="395" stroke="#fffbeb" strokeWidth="2" opacity="0.6" />
                  <polygon points="115,75 153,2 191,75" fill="#e0631a" />
                  <path d="M115 75 Q128 62 140 75 Q153 62 166 75 Q179 62 191 75 Z" fill="#f59e0b" />
                  <polygon points="140,27 153,2 166,27" fill="#1b1145" />
                </g>

                <g transform="translate(720, 310) scale(0.86)">
                  <g transform="skewY(14) rotate(-8)">
                    <rect x="0" y="0" width="260" height="410" rx="28" fill="#230b7a" transform="translate(-16, 14)" />
                    <rect x="0" y="0" width="260" height="410" rx="28" fill="url(#phoneFrame)" stroke="#8b66ff" strokeWidth="3" />
                    <rect x="18" y="24" width="224" height="345" rx="16" fill="#1d0c66" />
                    <rect x="38" y="52" width="146" height="74" rx="10" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
                    <line x1="54" y1="76" x2="142" y2="76" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
                    <line x1="54" y1="96" x2="118" y2="96" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
                    <g className="float-med">
                      <polygon points="145,175 210,155 240,172 175,192" fill="#6f86d6" />
                      <polygon points="210,155 240,172 240,212 210,195" fill="#fef9c3" />
                      <polygon points="145,175 175,192 175,232 145,215" fill="#4656a8" />
                    </g>
                    <circle cx="212" cy="282" r="26" fill="#fef3c7" />
                    <circle cx="156" cy="296" r="10" fill="#facc15" />
                  </g>
                </g>

                <g transform="translate(36, 420) scale(0.76)">
                  <circle cx="235" cy="265" r="235" fill="url(#smileyGrad)" />
                  <ellipse cx="144" cy="190" rx="5.5" ry="15" transform="rotate(10 144 190)" fill="#100b30" />
                  <ellipse cx="196" cy="194" rx="5.5" ry="15" transform="rotate(10 196 194)" fill="#100b30" />
                  <path d="M72 228 C88 332, 202 342, 250 236" stroke="#100b30" strokeWidth="5" strokeLinecap="round" />
                </g>

                <g transform="translate(505, 475) scale(0.84)">
                  <polygon points="95,0 18,210 172,210" fill="url(#coneGrad)" />
                  <ellipse cx="78" cy="130" rx="44" ry="54" fill="#ff7ab8" opacity="0.9" />
                  <circle cx="62" cy="136" r="32" stroke="#ffce2b" strokeWidth="2" />
                  <rect x="4" y="210" width="182" height="88" rx="6" fill="#230e7d" />
                  <rect x="4" y="210" width="182" height="20" fill="#5d2df2" />
                  <circle cx="95" cy="272" r="30" stroke="#ffce2b" strokeWidth="8" fill="#12074c" />
                </g>
              </svg>
            </div>
          </div>
          <div className="showcase-sheet-cap" />
        </div>
      </section>

      {/* ==================== SECTION 2: LIVE DATABASE ANALYTICS & B2A2C REPORTING ==================== */}
      <section id="analytics" className="space-y-10">
        <h2 className="display-title reveal-up text-center">
          Phân Tích Dữ Liệu Sen
          <br />
          Và Báo Cáo B2A2C Từ Cơ Sở Dữ Liệu
        </h2>

        <div className="reveal-up grid gap-6 lg:grid-cols-[1fr_1.42fr]">
          {/* Left 3-Slide Auto-Rotating Panel (100% Real DB Data) */}
          <div className="flex min-h-[430px] flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-6 sm:p-8">
            <div className="relative min-h-[320px] flex-1">
              {/* Slide 0: Dynamic DB Category & Ambassador Tags */}
              {currentSlide === 0 && (
                <div className="flex h-full flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[clamp(20px,2.1vw,27px)] font-normal tracking-[-0.7px] text-[#14121a]">
                      Danh Mục &amp; Đại Sứ Nổi Bật
                    </h3>
                    <span className="text-xs text-[#6f6d78]">Chạm để lọc SP</span>
                  </div>
                  <div className="mt-4 flex flex-1 flex-wrap content-center items-center justify-center gap-2.5 rounded-[22px] bg-white p-5 shadow-[0_4px_20px_rgba(20,18,26,0.025)]">
                    {dynamicTags.length === 0 ? (
                      <p className="text-xs text-[#6f6d78]">Chưa có dữ liệu danh mục.</p>
                    ) : (
                      dynamicTags.map((tag, idx) => (
                        <button
                          key={`${tag.label}-${idx}`}
                          type="button"
                          onClick={() => handleTagClick(tag)}
                          className="inline-flex items-center justify-center rounded-full border border-[#ecebf0] bg-[#f7f7f9] px-3.5 py-2 text-[12.5px] font-medium text-[#14121a] transition hover:-translate-y-0.5 hover:border-[#5e27f7] hover:bg-[#5e27f7] hover:text-white"
                        >
                          {tag.label}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Slide 1: Exact Live DB Category & Stock Distribution */}
              {currentSlide === 1 && (
                <div className="flex h-full flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[clamp(20px,2.1vw,27px)] font-normal tracking-[-0.7px] text-[#14121a]">
                      Cơ Cấu Kho &amp; Tuyển Chọn DB
                    </h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5e27f7]">
                      {totalStock} tồn kho thực
                    </span>
                  </div>
                  <div className="mt-4 flex flex-1 flex-col justify-center gap-2.5 rounded-[22px] bg-white p-5 shadow-[0_4px_20px_rgba(20,18,26,0.025)]">
                    {liveCategoryDistribution.length === 0 ? (
                      <p className="text-xs text-[#6f6d78]">Chưa có dữ liệu tồn kho.</p>
                    ) : (
                      liveCategoryDistribution.map((row, idx) => (
                        <div key={row.label} className="flex h-9 items-center">
                          <div
                            className="wollo-bar-animate flex h-full shrink-0 items-center justify-end rounded-[10px] px-2.5 text-xs font-semibold text-[#14121a]"
                            style={{
                              width: `${Math.max(18, Math.round(row.pct * 0.58))}%`,
                              background: 'linear-gradient(90deg, #fcd5e6 54%, #f8a7cb 100%)',
                              animationDelay: `${idx * 75}ms`,
                            }}
                          >
                            {row.pct}%
                          </div>
                          <span
                            className="wollo-label-animate ml-3 truncate text-xs text-[#3a3745]"
                            style={{ animationDelay: `${idx * 75 + 220}ms` }}
                          >
                            {row.label}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Slide 2: Real DB Order & Gift Set Status Breakdown */}
              {currentSlide === 2 && (
                <div className="flex h-full flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[clamp(20px,2.1vw,27px)] font-normal tracking-[-0.7px] text-[#14121a]">
                      Trạng Thái Xử Lý Thực Tế
                    </h3>
                    <span className="text-xs text-[#6f6d78]">
                      {breakdownMode === 'orders'
                        ? `${b2aAnalytics?.totalOrders ?? 0} đơn`
                        : `${b2aAnalytics?.totalGiftRequests ?? 0} dự án`}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-1 flex-col justify-between rounded-[22px] bg-white p-5 shadow-[0_4px_20px_rgba(20,18,26,0.025)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setBreakdownMode('orders')}
                        className={`rounded-full border border-[#ecebf0] px-3.5 py-1.5 text-xs font-medium transition ${
                          breakdownMode === 'orders'
                            ? 'bg-[#14121a] text-white'
                            : 'bg-[#f7f7f9] text-[#14121a]'
                        }`}
                      >
                        Đơn hàng ({b2aAnalytics?.totalOrders ?? 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBreakdownMode('gifts')}
                        className={`rounded-full border border-[#ecebf0] px-3.5 py-1.5 text-xs font-medium transition ${
                          breakdownMode === 'gifts'
                            ? 'bg-[#14121a] text-white'
                            : 'bg-[#f7f7f9] text-[#14121a]'
                        }`}
                      >
                        Set Quà B2A ({b2aAnalytics?.totalGiftRequests ?? 0})
                      </button>
                    </div>

                    <div className="mt-4 space-y-3">
                      {activeRows.length === 0 ? (
                        <p className="text-xs text-[#6f6d78]">Chưa có dữ liệu thống kê.</p>
                      ) : (
                        activeRows.map((row) => (
                          <div key={row.label} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#14121a]">{row.label}</span>
                              <span className="text-[#6f6d78]">
                                {row.count} ({row.pct}%)
                              </span>
                            </div>
                            <div className="h-2.5 overflow-hidden rounded-full bg-[#f5f5f7]">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  width: `${row.count > 0 ? Math.max(6, row.pct) : 0}%`,
                                  backgroundColor: row.color,
                                }}
                              />
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 3 Colored Progress Segments */}
            <div className="mt-5 grid grid-cols-3 gap-2.5">
              {[
                { fill: '#5e27f7', track: '#e1d8fc', label: 'Từ khóa & Đại sứ' },
                { fill: '#ff6bab', track: '#fad3e4', label: 'Cơ cấu kho DB' },
                { fill: '#f2cf3d', track: '#f6edc0', label: 'Trạng thái đơn & quà' },
              ].map((seg, idx) => (
                <button
                  key={seg.label}
                  type="button"
                  onClick={() => setCurrentSlide(idx)}
                  aria-label={seg.label}
                  style={{ background: seg.track }}
                  className="h-1.5 overflow-hidden rounded-full p-0"
                >
                  <span
                    key={`${idx}-${currentSlide}`}
                    style={{ background: seg.fill }}
                    className={`block h-full rounded-full ${
                      idx < currentSlide
                        ? 'w-full'
                        : idx === currentSlide
                        ? 'seg-progress-running'
                        : 'w-0'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right Panel: Live DB B2A2C Revenue & Ambassador Performance */}
          <div className="flex min-h-[430px] flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[clamp(20px,2.1vw,28px)] font-normal tracking-[-0.7px] text-[#14121a]">
                Hiệu Suất Đại Sứ &amp; Doanh Thu Thực
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="rounded-full bg-white px-3 py-1 font-medium text-[#14121a] shadow-sm">
                  {inStockCount}/{products.length} SP còn hàng
                </span>
                <span className="rounded-full bg-[#ffeef5] px-3 py-1 font-medium text-[#d42672]">
                  {activeVouchers.length} Voucher mở
                </span>
              </div>
            </div>

            <div className="mt-6 grid items-end gap-6 sm:grid-cols-[minmax(168px,0.44fr)_1fr]">
              <div className="flex flex-row gap-3.5 sm:flex-col">
                <div className="flex h-[132px] flex-1 flex-col justify-between rounded-[21px] bg-[#ffce2b] p-5 text-[#14121a] transition hover:-translate-y-1 sm:flex-initial">
                  <span className="text-[12.5px] font-medium">
                    Đơn qua Đại sứ ({b2aAnalytics?.b2aOrders ?? 0}/{b2aAnalytics?.totalOrders ?? 0})
                  </span>
                  <b className="font-display text-[clamp(34px,3.6vw,48px)] font-light leading-none tracking-[-2px]">
                    {b2aAnalytics?.b2aOrderSharePercent ?? 0}%
                  </b>
                </div>

                <div className="flex h-[132px] flex-1 flex-col justify-between rounded-[21px] bg-[#ff6bab] p-5 text-[#14121a] transition hover:-translate-y-1 sm:flex-initial">
                  <span className="text-[12.5px] font-medium text-[#14121a]">
                    Doanh thu B2A Hoàn thành
                  </span>
                  <div>
                    <b className="font-display text-[clamp(22px,2.3vw,30px)] font-semibold leading-none tracking-[-0.8px] text-[#14121a]">
                      {formatVND(b2aAnalytics?.completedB2aRevenue ?? 0)}
                    </b>
                    <p className="mt-1 text-[11px] font-medium text-[#14121a]/80">
                      Hoa hồng: {formatVND(b2aAnalytics?.totalEarnedCommission ?? 0)}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#ecebf0] bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setChartMetricMode('daily')}
                    className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs transition ${
                      chartMetricMode === 'daily'
                        ? 'bg-[#14121a] font-medium text-white'
                        : 'text-[#14121a] hover:bg-[#f7f7f9]'
                    }`}
                  >
                    Doanh thu 7 ngày
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetricMode('ambassadors')}
                    className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs transition ${
                      chartMetricMode === 'ambassadors'
                        ? 'bg-[#14121a] font-medium text-white'
                        : 'text-[#14121a] hover:bg-[#f7f7f9]'
                    }`}
                  >
                    Hiệu suất Đại sứ
                  </button>
                </div>

                {chartMetricMode === 'daily' ? (
                  <div className="mt-5 rounded-[20px] bg-white p-4">
                    <div className="relative h-[165px]">
                      <div className="absolute left-0 right-0 top-[14%] border-t-[1.5px] border-dotted border-[#dad8e2]" />
                      <div className="absolute left-0 right-0 top-[50%] border-t-[1.5px] border-dotted border-[#dad8e2]" />
                      <div className="absolute left-0 right-0 top-[86%] border-t-[1.5px] border-dotted border-[#dad8e2]" />

                      {dailyPathD ? (
                        <svg
                          key={drawnKey}
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="perf-svg-line drawn absolute inset-0 h-full w-full overflow-visible"
                        >
                          <defs>
                            <linearGradient id="pinkLineGrad" x1="0" x2="1" y1="0" y2="0">
                              <stop offset="0%" stopColor="#ff5fa2" stopOpacity="0.25" />
                              <stop offset="35%" stopColor="#ff5fa2" stopOpacity="1" />
                              <stop offset="100%" stopColor="#5e27f7" stopOpacity="1" />
                            </linearGradient>
                          </defs>
                          <path
                            d={dailyPathD}
                            fill="none"
                            stroke="url(#pinkLineGrad)"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            vectorEffect="non-scaling-stroke"
                          />
                        </svg>
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-[#6f6d78]">
                          Đang tải chuỗi doanh thu 7 ngày...
                        </div>
                      )}

                      {dailyChartPoints.map((pt) =>
                        pt.revenue > 0 ? (
                          <div
                            key={pt.dateKey}
                            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                            title={`${pt.dateLabel}: ${formatVND(pt.revenue)} (${pt.orderCount} đơn)`}
                            className="absolute h-0 w-0"
                          >
                            <div className="absolute -left-[5px] -top-[5px] h-[10px] w-[10px] rounded-full bg-[#ff559d] ring-4 ring-[#ff559d]/20" />
                            <div className="absolute -top-7 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#14121a] px-2 py-0.5 text-[10px] font-medium text-white shadow">
                              {pt.orderCount}đ
                            </div>
                          </div>
                        ) : null
                      )}
                    </div>

                    <div className="mt-2 flex justify-between text-[11px] text-[#6f6d78]">
                      {dailyChartPoints.map((pt) => (
                        <span key={pt.dateKey}>{pt.dateLabel}</span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 space-y-2.5 rounded-[20px] bg-white p-4">
                    {(b2aAnalytics?.ambassadorPerformances ?? []).length === 0 ? (
                      <p className="py-10 text-center text-xs text-[#6f6d78]">
                        Chưa có dữ liệu Đại sứ.
                      </p>
                    ) : (
                      (b2aAnalytics?.ambassadorPerformances ?? []).map((perf) => (
                        <div
                          key={perf.code}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f7f7f9] px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#14121a]">{perf.name}</p>
                            <p className="text-[11px] text-[#6f6d78]">
                              {perf.code} • {perf.completedOrders}/{perf.totalOrders} đơn hoàn thành
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-[#5e27f7]">
                              {formatVND(perf.completedRevenue)}
                            </p>
                            <p className="text-[11px] text-[#0d7a4b]">
                              HH: {formatVND(perf.earnedCommission)}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== LIVE DATABASE PRODUCT STOREFRONT ==================== */}
      <ProductCatalog
        products={products}
        loading={loadingProducts}
        search={search}
        onSearchChange={onSearchChange}
        category={category}
        onCategoryChange={onCategoryChange}
        sort={sort}
        onSortChange={onSortChange}
        cartItems={cartItems}
        onAddToCart={(p) => onAddToCart(p, 1)}
        onInspectProduct={onInspectProduct}
        selectedAmbassador={selectedAmbassador}
        onlyAmbassadorCurated={onlyAmbassadorCurated}
        onToggleAmbassadorCurated={onToggleAmbassadorCurated}
        onClearAmbassador={() => {
          onSelectAmbassador(null);
          onToggleAmbassadorCurated(false);
        }}
      />

      {/* ==================== SECTION 3: GIANT "HỆ SINH THÁI LOTUS" + STAGGERED BENTO 01 02 03 ==================== */}
      <section id="integrations" className="pt-4">
        <div ref={integrationsRef} className="py-8 text-center">
          <div className="relative inline-flex flex-wrap items-center justify-center gap-5">
            <svg
              className={`pointer-events-none hidden w-20 transition-all duration-700 sm:block md:absolute md:-left-16 md:-top-14 ${
                integrationsInView
                  ? 'scale-100 opacity-100 -rotate-[16deg]'
                  : 'scale-75 opacity-0 -rotate-[16deg]'
              }`}
              viewBox="0 0 110 90"
              fill="none"
              aria-hidden="true"
            >
              <rect x="8" y="16" width="84" height="58" rx="10" fill="#320ea8" />
              <path d="M12 20 L50 48 L88 20" stroke="#7c56ff" strokeWidth="3" fill="#4d1fe0" />
              <circle cx="50" cy="46" r="6" fill="#ffce2b" />
              <circle cx="88" cy="20" r="14" fill="#2c3e9e" stroke="#ffffff" strokeWidth="2" />
              <text
                x="88"
                y="24"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="11"
                fontFamily="Outfit, sans-serif"
                fontWeight="600"
              >
                {products.length + activeVouchers.length}
              </text>
            </svg>

            <h2 className="font-display text-[clamp(44px,7.2vw,96px)] font-light leading-none tracking-[-3px] text-[#14121a]">
              Hệ Sinh Thái
            </h2>

            <div
              className={`inline-flex h-[clamp(56px,6.8vw,90px)] items-center justify-center rounded-[20px] bg-[#ffce2b] px-6 transition-all duration-700 ${
                integrationsInView ? 'translate-x-0 scale-100 opacity-100' : 'translate-x-6 scale-90 opacity-0'
              }`}
            >
              <span className="font-display text-[clamp(34px,5vw,64px)] font-semibold leading-none tracking-[-2px] text-[#14121a]">
                lotus
              </span>
            </div>
          </div>
        </div>

        {/* Staggered 3-Card Bento */}
        <div className="mx-auto mt-8 grid max-w-[1060px] items-start gap-6 md:grid-cols-3">
          {/* Card 01 */}
          <button
            type="button"
            onClick={() => onNavigateTab('ambassadors')}
            className="group flex min-h-[355px] w-full flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-5 text-left transition duration-300 hover:-translate-y-2 hover:shadow-[0_20px_44px_rgba(20,18,26,0.08)]"
          >
            <p className="px-2 pb-6 pt-1 text-[18px] font-normal leading-snug tracking-[-0.3px] text-[#14121a]">
              Lan Tỏa Thương Hiệu Qua
              <br />
              Mạng Lưới Đại Sứ Xanh
            </p>
            <div
              className="relative flex min-h-[210px] w-full flex-col justify-between overflow-hidden rounded-[22px] p-5 text-white"
              style={{ background: 'linear-gradient(145deg, #fb842b, #f26a12)' }}
            >
              <span className="relative z-10 max-w-[75%] text-[13px] opacity-95">
                Góc Đại Sứ &amp; Ưu Đãi ({ambassadors.length} Đại sứ)
              </span>
              <div className="relative z-10 mt-6 font-display text-[76px] font-light leading-[0.9] tracking-[-3px]">
                01
              </div>
              <span className="absolute bottom-4 right-5 text-base transition-transform group-hover:translate-x-1">
                →
              </span>
            </div>
          </button>

          {/* Card 02 (Elevated center card) */}
          <button
            type="button"
            onClick={() => onNavigateTab('products')}
            className="group flex min-h-[355px] w-full flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-5 text-left transition duration-300 hover:-translate-y-2 hover:shadow-[0_20px_44px_rgba(20,18,26,0.08)] md:-mt-10"
          >
            <p className="px-2 pb-6 pt-1 text-[18px] font-normal leading-snug tracking-[-0.3px] text-[#14121a]">
              Kết Nối Cửa Hàng Sen,
              <br />
              Voucher &amp; Đối Soát Tự Động
            </p>
            <div
              className="relative flex min-h-[210px] w-full flex-col justify-between overflow-hidden rounded-[22px] p-5 text-white"
              style={{ background: 'linear-gradient(145deg, #ff76b3, #f9579f)' }}
            >
              <span className="relative z-10 max-w-[75%] text-[13px] opacity-95">
                {products.length} Sản Phẩm Sen &amp; Ưu Đãi -{partnerDiscountRate}%
              </span>
              <div className="relative z-10 mt-6 font-display text-[76px] font-light leading-[0.9] tracking-[-3px]">
                02
              </div>
              <span className="absolute bottom-4 right-5 text-base transition-transform group-hover:translate-x-1">
                →
              </span>
            </div>
          </button>

          {/* Card 03 */}
          <button
            type="button"
            onClick={() => onNavigateTab('gift-service')}
            className="group flex min-h-[355px] w-full flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-5 text-left transition duration-300 hover:-translate-y-2 hover:shadow-[0_20px_44px_rgba(20,18,26,0.08)]"
          >
            <p className="px-2 pb-6 pt-1 text-[18px] font-normal leading-snug tracking-[-0.3px] text-[#14121a]">
              Chuẩn Hóa Quy Trình Đặt
              <br />
              Set Quà Thiết Kế Riêng
            </p>
            <div
              className="relative flex min-h-[210px] w-full flex-col justify-between overflow-hidden rounded-[22px] p-5 text-white"
              style={{ background: 'linear-gradient(145deg, #6733fb, #4d19e3)' }}
            >
              <span className="relative z-10 max-w-[75%] text-[13px] opacity-95">
                Khắc Logo CLB &amp; Doanh Nghiệp (Từ 5 set)
              </span>
              <div className="relative z-10 mt-6 font-display text-[76px] font-light leading-[0.9] tracking-[-3px]">
                03
              </div>
              <span className="absolute bottom-4 right-5 text-base transition-transform group-hover:translate-x-1">
                →
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* ==================== SECTION 4: SCROLL-REVEAL MANIFESTO ==================== */}
      <section
        ref={manifestoRef}
        className={`py-8 text-center ${manifestoInView ? 'manifesto-in-view' : ''}`}
      >
        <div className="mx-auto flex max-w-[1000px] flex-col gap-1.5">
          <div className="m-line-mask overflow-hidden py-1">
            <div className="m-line-inner">Nền Tảng B2A2C Minh Bạch Của Lotus Shop</div>
          </div>
          <div className="m-line-mask overflow-hidden py-1">
            <div className="m-line-inner">
              <span>Kết Nối Tinh Hoa Sen Việt</span>
              <span className="inline-3d-icon" aria-hidden="true">
                <svg viewBox="0 0 64 64" fill="none">
                  <path
                    d="M32 18 C22 4, 4 10, 6 28 C8 44, 28 56, 36 60 C46 52, 62 36, 58 20 C55 8, 40 6, 32 18Z"
                    fill="#fa7921"
                    transform="translate(-3, 3)"
                  />
                  <path
                    d="M34 18 C24 4, 6 10, 8 28 C10 44, 30 56, 38 60 C48 52, 64 36, 60 20 C57 8, 42 6, 34 18Z"
                    fill="#ff76b5"
                  />
                  <path
                    d="M35 27 C30 19, 19 22, 20 33 C21 41, 33 48, 37 51 C42 46, 51 37, 49 28 C48 20, 39 20, 35 27Z"
                    fill="#320ea8"
                  />
                </svg>
              </span>
              <span>Theo Thời Gian Thực,</span>
            </div>
          </div>
          <div className="m-line-mask overflow-hidden py-1">
            <div className="m-line-inner">Đồng Bộ Tồn Kho, Đơn Hàng Và</div>
          </div>
          <div className="m-line-mask overflow-hidden py-1">
            <div className="m-line-inner">
              <span>Giải Pháp Quà Tặng</span>
              <span className="inline-3d-icon" aria-hidden="true">
                <svg viewBox="0 0 64 64" fill="none">
                  <defs>
                    <radialGradient id="inlineOrbLanding" cx="30%" cy="25%" r="70%">
                      <stop offset="0%" stopColor="#fff3b0" />
                      <stop offset="50%" stopColor="#ff7ab8" />
                      <stop offset="100%" stopColor="#3c169e" />
                    </radialGradient>
                  </defs>
                  <circle cx="32" cy="32" r="26" fill="url(#inlineOrbLanding)" />
                  <path d="M8 38 C22 32, 42 34, 56 30" stroke="rgba(255,255,255,0.55)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </span>
              <span>Xanh Bền Vững</span>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== SECTION 5: REAL DB ECOSYSTEM METRICS ==================== */}
      <section ref={metricsRef} id="impact" className="divide-y divide-[#ecebf0]">
        {/* Row 1: Real Inventory */}
        <div className="group grid items-center gap-8 py-9 md:grid-cols-[196px_1fr_minmax(240px,310px)]">
          <div className="h-44 w-44 overflow-hidden rounded-[28px] shadow-[0_16px_36px_rgba(45,18,135,0.14)] transition duration-300 group-hover:-rotate-2 group-hover:scale-[1.03] sm:h-48 sm:w-48">
            <svg viewBox="0 0 200 200" fill="none" className="h-full w-full">
              <rect width="200" height="200" fill="#3c11c4" />
              <circle cx="165" cy="78" r="22" fill="#8fa2f2" />
              <path d="M25 160 C78 128, 136 105, 195 96 L200 200 L0 200 Z" fill="#1c086e" />
              <path d="M55 96 C88 74, 132 54, 165 24 C156 66, 132 95, 98 108 Z" fill="#5b2ef0" />
              <circle cx="56" cy="96" r="14" fill="#4718d8" />
            </svg>
          </div>

          <div className="relative inline-flex w-fit items-center">
            <span
              className={`absolute -top-3 left-10 whitespace-nowrap rounded-[11px] bg-[#fa7921] px-4 py-1.5 text-[13px] text-white shadow-md transition-all duration-700 ${
                metricsInView ? 'scale-100 opacity-100 -rotate-12' : 'scale-75 opacity-0 -rotate-12'
              }`}
            >
              Tồn kho Sen sẵn sàng
            </span>
            <span className="font-display text-[clamp(60px,8.6vw,112px)] font-light leading-[0.95] tracking-[-4px] text-[#14121a]">
              {totalStock} SP
            </span>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[#3a3745]">
            Hiện có <strong>{inStockCount}/{products.length}</strong> dòng sản phẩm trà sen, hương
            trị liệu và hộp quà thủ công đang mở bán với tồn kho trừ trực tiếp và hoàn kho tức thì
            khi hủy đơn hợp lệ.
          </p>
        </div>

        {/* Row 2: Real Ambassador Network */}
        <div className="group grid items-center gap-8 py-9 md:grid-cols-[196px_1fr_minmax(240px,310px)]">
          <div className="h-44 w-44 overflow-hidden rounded-[28px] shadow-[0_16px_36px_rgba(45,18,135,0.14)] transition duration-300 group-hover:-rotate-2 group-hover:scale-[1.03] sm:h-48 sm:w-48">
            <svg viewBox="0 0 200 200" fill="none" className="h-full w-full">
              <rect width="200" height="200" fill="#6b78f2" />
              <g transform="translate(36, 26) rotate(-28 64 74)">
                <rect x="14" y="16" width="96" height="126" rx="16" fill="#fef9c3" transform="translate(8, 8)" />
                <rect x="14" y="16" width="96" height="126" rx="16" fill="#3a52d4" />
                <polygon points="56,46 82,60 56,74" fill="#ea580c" />
                <rect x="46" y="88" width="22" height="22" rx="4" fill="#ffce2b" />
              </g>
            </svg>
          </div>

          <div className="relative inline-flex w-fit items-center">
            <span
              className={`absolute -top-3 left-6 whitespace-nowrap rounded-[11px] bg-[#ff6bab] px-4 py-1.5 text-[13px] text-white shadow-md transition-all duration-700 ${
                metricsInView ? 'scale-100 opacity-100 -rotate-[9deg]' : 'scale-75 opacity-0 -rotate-[9deg]'
              }`}
            >
              Mạng lưới Đại sứ B2A
            </span>
            <span className="font-display text-[clamp(60px,8.6vw,112px)] font-light leading-[0.95] tracking-[-4px] text-[#14121a]">
              {ambassadors.length} ĐS
            </span>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[#3a3745]">
            Mạng lưới đối tác đang hoạt động ({ambassadors.map((a) => a.code).join(', ') || 'chưa có'})
            mang lại ưu đãi <strong>-{partnerDiscountRate}%</strong> (tối đa{' '}
            {formatVND(partnerDiscountCap)}) và hoa hồng minh bạch{' '}
            <strong>{minCommRate}%–{maxCommRate}%</strong> trên đơn hoàn thành.
          </p>
        </div>

        {/* Row 3: Real Orders & Gift Projects */}
        <div className="group grid items-center gap-8 py-9 md:grid-cols-[196px_1fr_minmax(240px,310px)]">
          <div className="h-44 w-44 overflow-hidden rounded-[28px] shadow-[0_16px_36px_rgba(45,18,135,0.14)] transition duration-300 group-hover:-rotate-2 group-hover:scale-[1.03] sm:h-48 sm:w-48">
            <svg viewBox="0 0 200 200" fill="none" className="h-full w-full">
              <rect width="200" height="200" fill="#2d0c9c" />
              <circle cx="138" cy="116" r="54" fill="#5e6ad8" />
              <circle cx="38" cy="66" r="28" stroke="#7c5cff" strokeWidth="10" fill="#1b0763" />
              <rect x="48" y="96" width="54" height="38" rx="10" fill="#ff76b5" />
            </svg>
          </div>

          <div className="relative inline-flex w-fit items-center">
            <span
              className={`absolute -top-3 left-16 whitespace-nowrap rounded-[11px] bg-[#5e27f7] px-4 py-1.5 text-[13px] text-white shadow-md transition-all duration-700 ${
                metricsInView ? 'scale-100 opacity-100 -rotate-[11deg]' : 'scale-75 opacity-0 -rotate-[11deg]'
              }`}
            >
              Giao dịch &amp; Dự án
            </span>
            <span className="font-display text-[clamp(60px,8.6vw,112px)] font-light leading-[0.95] tracking-[-4px] text-[#14121a]">
              {b2aAnalytics?.totalOrders ?? 0} Đơn
            </span>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[#3a3745]">
            Hệ thống đã ghi nhận <strong>{b2aAnalytics?.totalOrders ?? 0}</strong> đơn hàng cùng{' '}
            <strong>{b2aAnalytics?.totalGiftRequests ?? 0}</strong> dự án Set Quà thiết kế riêng,
            bảo vệ phân quyền <strong>JWT RBAC 3 vai trò</strong> (Khách hàng, Đại sứ, Quản trị).
          </p>
        </div>
      </section>

      {/* ==================== SECTION 6: LIVE AMBASSADOR SPOTLIGHTS ==================== */}
      <section id="ambassadors-highlight" className="space-y-10 pt-4">
        <div className="text-center">
          <h2 className="display-title reveal-up">
            Đại Sứ Đồng Hành
            <br />
            Cùng Góc Tuyển Chọn Sen
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#6f6d78]">
            Chọn một Đại sứ từ cơ sở dữ liệu để xem sản phẩm khuyên dùng và tự động áp dụng ưu đãi
            đối tác trong giỏ hàng.
          </p>
        </div>

        <div className="mx-auto grid max-w-[1060px] gap-5 md:grid-cols-3">
          {ambassadors.map((amb) => {
            const isSelected = selectedAmbassador?.code === amb.code;
            const avatarSrc = resolveAmbassadorAvatar(amb);
            return (
              <article
                key={amb.id}
                className={`flex flex-col justify-between rounded-[24px] p-6 transition duration-300 hover:-translate-y-1.5 ${
                  isSelected
                    ? 'bg-[#ffeef5] ring-2 ring-[#ff559d]'
                    : 'bg-[#f7f7f9] hover:bg-[#f1f0f7]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-3">
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={amb.name}
                        className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-white"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#5e27f7] text-sm font-semibold text-white">
                        {amb.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-semibold text-[#5e27f7]">
                        <Sparkles className="h-3 w-3" />
                        {amb.code}
                      </span>
                      <h3 className="mt-1 truncate text-sm font-semibold text-[#14121a]">
                        {amb.name}
                      </h3>
                      <p className="truncate text-xs text-[#6f6d78]">{amb.segment}</p>
                    </div>
                  </div>
                  <p className="mt-4 line-clamp-3 text-[13.5px] leading-relaxed text-[#3a3745]">
                    {amb.bio}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#ecebf0] pt-4">
                  <span className="text-xs font-semibold text-[#c81e68]">
                    Ưu đãi -{amb.partnerDiscountRate}% • {amb.curatedProductIds.length} SP
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAmbassador(amb);
                      onToggleAmbassadorCurated(true);
                      onNavigateTab('ambassadors');
                    }}
                    className="rounded-full bg-[#14121a] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#5e27f7]"
                  >
                    {isSelected ? 'Đang chọn' : 'Xem Góc Đại sứ'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ==================== SECTION 7: DYNAMIC FREQUENTLY ASKED QUESTIONS ==================== */}
      <section id="faq" className="space-y-10 pt-4">
        <h2 className="display-title reveal-up text-center">
          Câu Hỏi
          <br />
          Thường Gặp
        </h2>

        <div className="mx-auto max-w-[740px] divide-y divide-[#ecebf0]">
          {dynamicFaqs.map((f, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={f.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left text-[15px] font-normal text-[#14121a] transition hover:text-[#5e27f7]"
                >
                  <span>{f.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#6f6d78] transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-[#5e27f7]' : ''
                    }`}
                  />
                </button>
                <div
                  className={`grid transition-all duration-300 ${
                    isOpen ? 'grid-rows-[1fr] pb-5' : 'grid-rows-[0fr]'
                  }`}
                >
                  <div className="overflow-hidden pr-6 text-[13.8px] leading-relaxed text-[#6f6d78]">
                    {f.a}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ==================== SECTION 8: PERIWINKLE 3D CTA BANNER ==================== */}
      <section id="cta" className="pt-2">
        <div
          className="grid min-h-[340px] items-center gap-8 overflow-hidden rounded-[32px] px-7 py-10 text-white sm:px-14 md:grid-cols-[1.15fr_0.85fr]"
          style={{
            background: 'linear-gradient(135deg, #7280f4 0%, #6775ef 52%, #5a67e9 100%)',
          }}
        >
          <div className="text-center md:text-left">
            <h2 className="font-display text-[clamp(28px,3.7vw,46px)] font-light leading-[1.17] tracking-[-1.3px] text-white">
              Lan Tỏa Lối Sống Xanh
              <br />
              Và Nâng Tầm Quà Tặng
              <br />
              Thương Hiệu Việt.
            </h2>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <button
                type="button"
                onClick={() => onNavigateTab('products')}
                className="rounded-[13px] border border-white bg-white px-6 py-3 text-[13.5px] font-medium text-[#14121a] transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                Mở Cửa hàng Sen đầy đủ
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('ecosystem')}
                className="rounded-[13px] border border-white/65 bg-white/10 px-6 py-3 text-[13.5px] font-normal text-white backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white hover:text-[#14121a]"
              >
                Tìm hiểu Hệ sinh thái B2A2C
              </button>

              <button
                type="button"
                onClick={onOpenAmbassadorPortal}
                className="rounded-[13px] border border-white/40 bg-transparent px-5 py-3 text-[13px] font-normal text-white/95 transition hover:bg-white/15"
              >
                Đăng nhập Portal Đại sứ
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 340 300" fill="none" className="h-auto w-full max-w-[310px] overflow-visible">
              <circle cx="72" cy="46" r="9" fill="#ffea00" />
              <circle cx="116" cy="84" r="38" fill="#3e12c8" />
              <g transform="translate(85, 58) rotate(-32 105 95)">
                <rect x="18" y="18" width="144" height="186" rx="22" fill="#fef3c7" transform="translate(12, 10)" />
                <rect x="18" y="18" width="144" height="186" rx="22" fill="#3f55d6" />
                <polygon points="84,62 122,82 84,102" fill="#2a0d96" stroke="#fa7921" strokeWidth="4" />
                <rect x="66" y="122" width="32" height="32" rx="6" fill="#ffce2b" stroke="#ea580c" strokeWidth="4" />
                <circle cx="72" cy="176" r="12" fill="#fffbeb" />
              </g>
              <g transform="translate(178, 18) rotate(-34)">
                <polygon points="10,0 0,24 20,24" fill="#fef3c7" />
                <polygon points="10,0 6,10 14,10" fill="#1e0b6e" />
                <rect x="0" y="24" width="20" height="106" rx="4" fill="#3b12bf" />
              </g>
              <path d="M52 212 C18 170, 92 128, 165 204 C215 256, 265 215, 246 164" stroke="#4c1ce0" strokeWidth="20" strokeLinecap="round" />
              <path d="M114 96 C158 76, 206 168, 224 238" stroke="#7d5fff" strokeWidth="18" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </section>
    </div>
  );
};
