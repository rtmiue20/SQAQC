import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, ChevronDown, Gift, ShoppingBag } from 'lucide-react';
import {
  Ambassador,
  CartItem,
  CustomerTab,
  LOTUS_CATEGORIES,
  Product,
  SortOption,
  Voucher,
} from '../../types';
import { ProductDetailModal } from '../products/ProductDetailModal';
import { ProductCatalog } from './ProductCatalog';

interface LotusDribbbleLandingProps {
  products: Product[];
  vouchers: Voucher[];
  ambassadors: Ambassador[];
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

const HASHTAGS = [
  { t: '#TràBúpSen', q: 'Trà Búp Sen', x: '22%', y: '26%', r: '-3deg', i: 0 },
  { t: '#TâmSen', q: 'Tâm Sen', x: '3%', y: '38%', r: '9deg', i: 1 },
  { t: '#UEHGreen', q: 'UEH', x: '2%', y: '66%', r: '-28deg', i: 2 },
  { t: '#TinhDầu', q: 'Tinh Dầu', x: '17%', y: '69%', r: '-22deg', i: 3 },
  { t: '#SốngXanh', q: 'Thiên Nhiên', x: '33%', y: '47%', r: '8deg', i: 4 },
  { t: '#LụaTơSen', q: 'Lụa Tơ Sen', x: '50%', y: '22%', r: '-26deg', i: 5 },
  { t: '#B2A2C', q: '', x: '58%', y: '46%', r: '20deg', i: 6 },
  { t: '#NếnBạchLiên', q: 'Nến Thơm', x: '38%', y: '62%', r: '6deg', i: 7 },
  { t: '#ĐồngTháp', q: 'Đồng Tháp', x: '33%', y: '78%', r: '7deg', i: 8 },
  { t: '#SetQuàVIP', q: 'Set Quà', x: '64%', y: '34%', r: '24deg', i: 9 },
  { t: '#GốmMenSen', q: 'Gốm Men Sen', x: '69%', y: '64%', r: '18deg', i: 10 },
  { t: '#TâyHồ', q: 'Tây Hồ', x: '60%', y: '78%', r: '0deg', i: 11 },
];

const PERF_RANGES = ['3 ngày', '1 tuần', '1 tháng', '3 tháng', '6 tháng', '1 năm'];

const PERF_DATA = [
  { eng: 28, fol: 36, pts: [[0, 84], [22, 48], [58, 78], [76, 46], [100, 16]], tips: ['+21%', '+34%'] },
  { eng: 64, fol: 70, pts: [[0, 88], [23, 38], [62, 86], [78, 44], [100, 6]], tips: ['+46%', '+67%'] },
  { eng: 78, fol: 89, pts: [[0, 74], [25, 32], [58, 68], [76, 28], [100, 8]], tips: ['+54%', '+76%'] },
  { eng: 94, fol: 115, pts: [[0, 90], [24, 46], [60, 58], [78, 22], [100, 4]], tips: ['+68%', '+92%'] },
  { eng: 126, fol: 148, pts: [[0, 80], [22, 56], [60, 38], [78, 24], [100, 9]], tips: ['+89%', '+118%'] },
  { eng: 174, fol: 215, pts: [[0, 94], [24, 68], [60, 46], [78, 20], [100, 3]], tips: ['+128%', '+182%'] },
];

const TESTIMONIAL_COLS = [
  [
    {
      q: 'Lotus Shop đã giúp CLB Môi Trường Xanh UEH gây quỹ trồng sen hoàn toàn minh bạch. Mỗi đơn qua mã AMB-UEHGREEN đều tự động giảm 5% cho sinh viên và cập nhật hoa hồng tức thì!',
      a: 'CLB Môi Trường Xanh UEH',
      r: 'Đại sứ Thương hiệu (AMB-UEHGREEN)',
    },
    {
      q: 'Từ khi đồng hành cùng Lotus Shop, các buổi workshop thiền trà của mình luôn có sẵn những hộp Trà Tâm Sen và Nến Sáp Đậu Nành Bạch Liên thuần khiết nhất.',
      a: 'KOC Thảo Liên',
      r: 'Đại sứ Hương Trị Liệu (AMB-LOTUSLIFE)',
    },
  ],
  [
    {
      q: 'Ban đầu mình khá lo về tiến độ 30 set quà khắc laser cho diễn giả hội thảo Khoa, nhưng đội ngũ Lotus Shop đã gửi mẫu thử tại Cơ sở B trước 5 ngày kèm thiệp giấy hạt giống hoa sen tuyệt đẹp.',
      a: 'Đoàn Khoa Công nghệ & Thiết kế',
      r: 'Đối tác Sự kiện Học thuật UEH (GIFT-2001)',
    },
    {
      q: 'Trong tất cả các nền tảng quà tặng sinh thái từng hợp tác, mô hình B2A2C của Lotus Shop nổi bật nhất nhờ giao diện trực quan, tra cứu đơn hàng bằng SĐT cực nhanh và chất lượng trà sen thượng hạng.',
      a: 'Nguyễn Minh Anh',
      r: 'Khách hàng Thành viên (ORD-1001)',
    },
  ],
  [
    {
      q: '50 bộ Khăn Lụa Tơ Sen Thủ Công & Trà Liên Hoa VIP in ép kim thương hiệu Eco Mekong đã gây ấn tượng mạnh với các đối tác quốc tế dịp cuối năm.',
      a: 'Eco Mekong Solutions',
      r: 'Khách hàng Doanh nghiệp (GIFT-2002)',
    },
    {
      q: 'Portal Đại sứ giúp tôi theo dõi toàn bộ dự án Set Quà doanh nghiệp từ trạng thái Mới, Đã báo giá đến Hoàn thành mà không tốn hàng giờ đối soát thủ công.',
      a: 'Trần Minh Khoa',
      r: 'Đại sứ Quà Tặng B2A (AMB-SENVIET)',
    },
  ],
];

const FAQS = [
  {
    q: 'Mô hình B2A2C và mã Đại sứ trên Lotus Shop hoạt động như thế nào?',
    a: 'Lotus Shop kết nối trực tiếp Nhà sản xuất Sen (Business) → Đại sứ UEH/KOC (Ambassador) → Khách hàng (Customer). Khi mua qua Góc Đại sứ (VD: AMB-UEHGREEN), khách hàng được giảm ngay 5% ưu đãi đối tác (tối đa 50.000đ) và Đại sứ nhận hoa hồng minh bạch 10%–15% trên doanh thu thực thu khi đơn hoàn tất.',
  },
  {
    q: 'Tôi có thể áp dụng Voucher (UEH10, FREESHIP) khi đặt hàng trực tuyến không?',
    a: 'Có! Bạn có thể áp dụng Voucher sự kiện (UEH10 giảm 10% tối đa 50.000đ cho đơn từ 200.000đ, hoặc FREESHIP giảm cố định 30.000đ cho mọi đơn hàng) hoặc nhận ưu đãi trực tiếp -5% từ Mã Đại sứ đang chọn trong giỏ hàng.',
  },
  {
    q: 'Dịch vụ đặt Set Quà Thiết Kế Riêng hỗ trợ khắc logo từ số lượng bao nhiêu?',
    a: 'Lotus Shop nhận thiết kế, in ép kim hoặc khắc laser logo CLB, Khoa, Hội thảo và Doanh nghiệp trên hộp tre đan, hộp sơn mài kèm thiệp giấy hạt giống từ 5 set trở lên (ngân sách tối thiểu 150.000đ/set), đồng thời ghi nhận 8% hoa hồng dịch vụ cho Đại sứ kết nối.',
  },
  {
    q: 'Hệ thống bảo mật tài khoản và phân quyền dữ liệu người dùng ra sao?',
    a: 'Nền tảng vận hành trên kiến trúc Spring Security 6 JWT & RBAC cho 4 tác nhân (GUEST, CUSTOMER, AMBASSADOR, ADMIN) kết hợp MariaDB, đảm bảo mỗi Đại sứ và Khách hàng chỉ truy cập đúng đơn hàng và đối soát hoa hồng thuộc quyền sở hữu của mình.',
  },
];

export const LotusDribbbleLanding: React.FC<LotusDribbbleLandingProps> = ({
  products,
  vouchers,
  ambassadors,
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
  const [respMode, setRespMode] = useState<0 | 1>(0);
  const [rangeIdx, setRangeIdx] = useState(1);
  const [drawnKey, setDrawnKey] = useState(0);
  const [pointsVisible, setPointsVisible] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);

  const [engDisplay, setEngDisplay] = useState(PERF_DATA[1].eng);
  const [folDisplay, setFolDisplay] = useState(PERF_DATA[1].fol);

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
    }, 4800);
    return () => window.clearTimeout(timer);
  }, [currentSlide]);

  // Animate right panel stats & line draw when rangeIdx changes
  useEffect(() => {
    const target = PERF_DATA[rangeIdx];
    const startEng = engDisplay;
    const startFol = folDisplay;
    const t0 = performance.now();
    const dur = 680;
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      setEngDisplay(Math.round(startEng + (target.eng - startEng) * ease));
      setFolDisplay(Math.round(startFol + (target.fol - startFol) * ease));
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    setPointsVisible(false);
    setDrawnKey((k) => k + 1);
    const tipTimer = window.setTimeout(() => setPointsVisible(true), 420);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(tipTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeIdx]);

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

  // Compute live demographics / catalog distribution from real DB data!
  const liveCategoryDistribution = useMemo(() => {
    if (products.length === 0) {
      return [
        { label: 'Quà tặng CLB & Sự kiện UEH', pct: 73 },
        { label: 'Doanh nghiệp & Đối tác Xanh', pct: 56 },
        { label: 'Trà & Dưỡng sinh Sen', pct: 48 },
        { label: 'Chăm sóc & Hương trị liệu', pct: 41 },
        { label: 'Thiết kế & Quà tặng Sen', pct: 35 },
      ];
    }

    const totalStock = Math.max(
      1,
      products.reduce((acc, p) => acc + Math.max(1, p.stock), 0)
    );
    const catRows = LOTUS_CATEGORIES.map((cat) => {
      const catProducts = products.filter((p) => p.category === cat);
      const catStock = catProducts.reduce((acc, p) => acc + Math.max(1, p.stock), 0);
      const pct = Math.min(92, Math.max(24, Math.round((catStock / totalStock) * 100) + 18));
      return {
        label: `${cat} (${catProducts.length} SP)`,
        pct,
      };
    });

    const curatedSet = new Set(ambassadors.flatMap((a) => a.curatedProductIds));
    const curatedPct = Math.min(
      95,
      Math.max(35, Math.round((curatedSet.size / Math.max(1, products.length)) * 100))
    );
    const inStockPct = Math.min(
      96,
      Math.max(
        30,
        Math.round((products.filter((p) => p.stock > 0).length / Math.max(1, products.length)) * 100)
      )
    );

    return [
      { label: `SP Sẵn sàng tồn kho (${products.filter((p) => p.stock > 0).length}/${products.length})`, pct: inStockPct },
      { label: `Đại sứ B2A tuyển chọn (${curatedSet.size} SP)`, pct: curatedPct },
      ...catRows,
    ];
  }, [products, ambassadors]);

  const inStockCount = useMemo(() => products.filter((p) => p.stock > 0).length, [products]);
  const activeVouchers = useMemo(() => vouchers.filter((v) => v.active), [vouchers]);
  const cartQuantityMap = useMemo(
    () => new Map(cartItems.map((i) => [i.productId, i.quantity])),
    [cartItems]
  );

  const scrollToCatalog = () => {
    const el = document.getElementById('product-catalog');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleHashtagClick = (tagQuery: string, tagText: string) => {
    if (tagText === '#UEHGreen' && ambassadors.length > 0) {
      const uehAmb = ambassadors.find((a) => a.code === 'AMB-UEHGREEN') ?? ambassadors[0];
      onSelectAmbassador(uehAmb);
    } else {
      onCategoryChange('Tất cả');
      onSearchChange(tagQuery);
    }
    scrollToCatalog();
  };

  const currentPerf = PERF_DATA[rangeIdx];
  const linePathD = 'M ' + currentPerf.pts.map((pt) => `${pt[0]} ${pt[1]}`).join(' L ');

  const relatedProducts = useMemo(() => {
    if (!detailProduct) return [];
    return products
      .filter((p) => p.id !== detailProduct.id && p.category === detailProduct.category)
      .slice(0, 3);
  }, [products, detailProduct]);

  return (
    <div className="space-y-16 pb-4">
      {/* ==================== SECTION 1: HERO & SCROLL-EXPANDING 3D SHOWCASE ==================== */}
      <section className="pt-4">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#f5f5f7] px-4 py-1.5 text-xs font-medium text-[#3a3745]">
            <span className="h-2 w-2 rounded-full bg-[#5e27f7]" />
            <span>
              Hệ sinh thái Sen &amp; Thiên nhiên B2A2C • {products.length || 8} Sản phẩm •{' '}
              {ambassadors.length || 3} Đại sứ Xanh
            </span>
          </div>

          <h1 className="font-display text-[clamp(36px,5.4vw,68px)] font-light leading-[1.1] tracking-[-2.1px] text-[#14121a]">
            Lan Tỏa Tinh Hoa Sen Việt
            <br />
            Cùng Cộng Đồng Đại Sứ Xanh
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-[14.5px] font-normal leading-relaxed text-[#6f6d78]">
            Kết nối trực tiếp xưởng trà &amp; hương trị liệu Sen thiên nhiên qua mạng lưới Đại sứ CLB
            Sinh viên UEH &amp; KOC sống xanh với ưu đãi đối tác <strong className="text-[#14121a]">-5%</strong>,
            voucher <strong className="text-[#5e27f7]">UEH10</strong> và dịch vụ chế tác Set Quà riêng.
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
              <span>Góc Đại sứ (-5%)</span>
            </button>
          </div>
        </div>

        {/* Stacked Tilted 3D Deck matching Dribbble Sample UI */}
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
                <path
                  d="M560 250 C710 290, 815 385, 875 490"
                  stroke="rgba(255,255,255,0.52)"
                  strokeWidth="1.5"
                />
                <path
                  d="M110 465 C180 390, 290 420, 395 510"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="1.4"
                />

                {/* Holographic Sphere */}
                <g className="float-slow">
                  <circle cx="446" cy="200" r="82" fill="url(#orbGrad)" />
                  <path
                    d="M374 234 C405 190, 476 186, 525 218 C514 261, 474 282, 435 280 C403 278, 383 257, 374 234Z"
                    fill="#251c7a"
                    opacity="0.58"
                  />
                  <circle cx="428" cy="188" r="8.5" fill="#2c2484" />
                </g>

                {/* Extruded 3D Lotus Pink-Orange Heart */}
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

                {/* 3D Dark Indigo Speech Bubble */}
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

                {/* Giant Textured 3D Yellow Pencil */}
                <g transform="translate(415, 240) rotate(36 160 140) scale(0.88)">
                  <rect x="115" y="75" width="76" height="320" rx="8" fill="url(#pencilBody)" />
                  <line x1="140" y1="75" x2="140" y2="395" stroke="#d97706" strokeWidth="2" opacity="0.45" />
                  <line x1="166" y1="75" x2="166" y2="395" stroke="#fffbeb" strokeWidth="2" opacity="0.6" />
                  <polygon points="115,75 153,2 191,75" fill="#e0631a" />
                  <path d="M115 75 Q128 62 140 75 Q153 62 166 75 Q179 62 191 75 Z" fill="#f59e0b" />
                  <polygon points="140,27 153,2 166,27" fill="#1b1145" />
                </g>

                {/* Isometric 3D Purple Smartphone & Floating UI Blocks */}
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

                {/* Lower-Left Happy Blue-Violet Sphere */}
                <g transform="translate(36, 420) scale(0.76)">
                  <circle cx="235" cy="265" r="235" fill="url(#smileyGrad)" />
                  <ellipse cx="144" cy="190" rx="5.5" ry="15" transform="rotate(10 144 190)" fill="#100b30" />
                  <ellipse cx="196" cy="194" rx="5.5" ry="15" transform="rotate(10 196 194)" fill="#100b30" />
                  <path
                    d="M72 228 C88 332, 202 342, 250 236"
                    stroke="#100b30"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </g>

                {/* Lower-Center Orange & Pink 3D Cone Pedestal */}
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

      {/* ==================== SECTION 2: WOLLO / OUTCROWD ANALYTICS & LIVE DB REPORTING ==================== */}
      <section id="analytics" className="space-y-10">
        <h2 className="display-title reveal-up text-center">
          Phân Tích Dữ Liệu Sen
          <br />
          Và Báo Cáo B2A2C Thời Gian Thực
        </h2>

        <div className="reveal-up grid gap-6 lg:grid-cols-[1fr_1.42fr]">
          {/* Left 3-Slide Auto-Rotating Panel */}
          <div className="flex min-h-[430px] flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-6 sm:p-8">
            <div className="relative min-h-[320px] flex-1">
              {/* Slide 0: Interactive Hashtag Pile */}
              {currentSlide === 0 && (
                <div className="flex h-full flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[clamp(20px,2.1vw,27px)] font-normal tracking-[-0.7px] text-[#14121a]">
                      Từ Khóa Sen Thịnh Hành
                    </h3>
                    <span className="text-xs text-[#6f6d78]">Chạm để lọc SP</span>
                  </div>
                  <div className="relative mt-4 flex-1 overflow-hidden rounded-[22px] bg-white p-4 shadow-[0_4px_20px_rgba(20,18,26,0.025)]">
                    <div className="relative h-[245px] w-full">
                      {HASHTAGS.map((h) => (
                        <button
                          key={h.t}
                          type="button"
                          onClick={() => handleHashtagClick(h.q, h.t)}
                          style={{
                            left: h.x,
                            top: h.y,
                            transform: `rotate(${h.r})`,
                          }}
                          className="absolute inline-flex items-center justify-center whitespace-nowrap rounded-full border border-[#23202c] bg-white px-4 py-1.5 text-[13px] font-normal text-[#14121a] shadow-sm transition-all duration-200 hover:z-10 hover:-translate-y-1 hover:!rotate-0 hover:scale-105 hover:bg-[#14121a] hover:text-white"
                        >
                          {h.t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Slide 1: Live DB Category & Stock Distribution Horizontal Bars */}
              {currentSlide === 1 && (
                <div className="flex h-full flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[clamp(20px,2.1vw,27px)] font-normal tracking-[-0.7px] text-[#14121a]">
                      Cơ Cấu Kho &amp; Tuyển Chọn DB
                    </h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5e27f7]">
                      Live MariaDB
                    </span>
                  </div>
                  <div className="mt-4 flex flex-1 flex-col justify-center gap-2.5 rounded-[22px] bg-white p-5 shadow-[0_4px_20px_rgba(20,18,26,0.025)]">
                    {liveCategoryDistribution.map((row, idx) => (
                      <div key={row.label} className="flex h-9 items-center">
                        <div
                          className="wollo-bar-animate flex h-full items-center justify-end rounded-[10px] pr-3 text-xs font-medium text-white"
                          style={{
                            width: `${Math.max(22, Math.round(row.pct * 0.62))}%`,
                            background: 'linear-gradient(90deg, #fcd5e6 54%, #f8a7cb 100%)',
                            animationDelay: `${idx * 75}ms`,
                          }}
                        >
                          {row.pct}%
                        </div>
                        <span
                          className="wollo-label-animate ml-3 truncate text-xs text-[#3a3745]"
                          style={{ animationDelay: `${idx * 75 + 260}ms` }}
                        >
                          {row.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Slide 2: Average Quote Response Time Yellow Curve */}
              {currentSlide === 2 && (
                <div className="flex h-full flex-col">
                  <h3 className="text-[clamp(20px,2.1vw,27px)] font-normal tracking-[-0.7px] text-[#14121a]">
                    Tốc Độ Báo Giá Set Quà
                  </h3>
                  <div className="mt-4 flex-1 rounded-[22px] bg-white p-5 shadow-[0_4px_20px_rgba(20,18,26,0.025)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRespMode(0)}
                        className={`rounded-full border border-[#14121a] px-3.5 py-1.5 text-xs transition ${
                          respMode === 0 ? 'bg-[#0d0b14] text-white' : 'bg-transparent text-[#14121a]'
                        }`}
                      >
                        theo kênh Đại sứ
                      </button>
                      <button
                        type="button"
                        onClick={() => setRespMode(1)}
                        className={`rounded-full border border-[#14121a] px-3.5 py-1.5 text-xs transition ${
                          respMode === 1 ? 'bg-[#0d0b14] text-white' : 'bg-transparent text-[#14121a]'
                        }`}
                      >
                        theo dòng Set Quà
                      </button>
                    </div>

                    <div className="relative mt-4 h-[168px]">
                      <svg viewBox="0 0 320 130" preserveAspectRatio="none" className="h-[138px] w-full overflow-visible">
                        <path
                          d={
                            respMode === 0
                              ? 'M 6 38 C 36 40, 56 112, 86 112 C 114 112, 126 68, 145 72 C 165 76, 174 96, 196 86 C 220 74, 244 22, 268 24 C 290 26, 302 58, 316 68'
                              : 'M 6 58 C 38 62, 62 118, 92 114 C 122 108, 134 54, 156 58 C 178 62, 186 88, 212 72 C 238 56, 252 18, 276 22 C 296 26, 306 54, 316 64'
                          }
                          fill="none"
                          stroke="#ffce2b"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                        />
                      </svg>

                      <div
                        className="absolute bottom-6 border-l-[1.5px] border-dashed border-[#ffce2b] transition-all duration-500"
                        style={{
                          left: respMode === 0 ? '63%' : '67%',
                          top: respMode === 0 ? '58%' : '48%',
                        }}
                      />
                      <div
                        className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffce2b] shadow-[0_0_0_5px_rgba(255,206,43,0.25)] transition-all duration-500"
                        style={{
                          left: respMode === 0 ? '63%' : '67%',
                          top: respMode === 0 ? '58%' : '48%',
                        }}
                      />
                      <div
                        className="absolute -translate-x-[108%] -translate-y-1/2 whitespace-nowrap rounded-full bg-[#0d0b14] px-3 py-1 text-[11.5px] text-white shadow-md transition-all duration-500"
                        style={{
                          left: respMode === 0 ? '61%' : '65%',
                          top: respMode === 0 ? '56%' : '46%',
                        }}
                      >
                        {respMode === 0 ? '8:05 phút' : '9:07 phút'}
                      </div>

                      <div className="flex justify-between px-2 pt-1 text-[10.5px] text-[#aaa8b4]">
                        <span>T5</span>
                        <span>T6</span>
                        <span>T7</span>
                        <span>T8</span>
                        <span>T9</span>
                        <span>T10</span>
                        <span>T11</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 3 Colored Progress Segments (Violet, Pink, Yellow) */}
            <div className="mt-5 grid grid-cols-3 gap-2.5">
              {[
                { fill: '#5e27f7', track: '#e1d8fc', label: 'Từ khóa Sen' },
                { fill: '#ff6bab', track: '#fad3e4', label: 'Cơ cấu kho DB' },
                { fill: '#f2cf3d', track: '#f6edc0', label: 'Tốc độ báo giá' },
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

          {/* Right Panel: Optimizing Performance (Wollo Signature Stat Cards + Animated Pink Line Chart) */}
          <div className="flex min-h-[430px] flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[clamp(20px,2.1vw,28px)] font-normal tracking-[-0.7px] text-[#14121a]">
                Tối Ưu Hiệu Suất Đại Sứ &amp; Doanh Thu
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

            <div className="mt-8 grid items-end gap-6 sm:grid-cols-[minmax(152px,0.42fr)_1fr]">
              <div className="flex flex-row gap-3.5 sm:flex-col">
                <div className="flex h-[130px] flex-1 flex-col justify-between rounded-[21px] bg-[#ffce2b] p-5 text-[#14121a] transition hover:-translate-y-1 sm:flex-initial">
                  <span className="text-[13px]">Tỷ lệ Chuyển đổi</span>
                  <b className="font-display text-[clamp(36px,4vw,52px)] font-light leading-none tracking-[-2px]">
                    +{engDisplay}%
                  </b>
                </div>

                <div className="flex h-[130px] flex-1 flex-col justify-between rounded-[21px] bg-[#ff6bab] p-5 text-white transition hover:-translate-y-1 sm:flex-initial">
                  <span className="text-[13px]">Đơn qua Đại sứ</span>
                  <b className="font-display text-[clamp(36px,4vw,52px)] font-light leading-none tracking-[-2px]">
                    +{folDisplay}%
                  </b>
                </div>
              </div>

              <div>
                {/* Time-range pill tabs */}
                <div className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border-[1.4px] border-[#14121a] p-1 w-fit">
                  {PERF_RANGES.map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setRangeIdx(idx)}
                      className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs transition ${
                        rangeIdx === idx
                          ? 'bg-[#0d0b14] font-medium text-white'
                          : 'text-[#14121a] hover:bg-black/5'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Animated Pink Line Chart */}
                <div className="relative mt-7 h-[205px]">
                  <div className="absolute left-0 right-0 top-[12%] border-t-[1.5px] border-dotted border-[#dad8e2]" />
                  <div className="absolute left-0 right-0 top-[46%] border-t-[1.5px] border-dotted border-[#dad8e2]" />
                  <div className="absolute left-0 right-0 top-[80%] border-t-[1.5px] border-dotted border-[#dad8e2]" />

                  <svg
                    key={drawnKey}
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="perf-svg-line drawn absolute inset-0 h-full w-full overflow-visible"
                  >
                    <defs>
                      <linearGradient id="pinkLineGrad" x1="0" x2="1" y1="0" y2="0">
                        <stop offset="0%" stopColor="#ff5fa2" stopOpacity="0.14" />
                        <stop offset="22%" stopColor="#ff5fa2" stopOpacity="1" />
                        <stop offset="100%" stopColor="#ff4d97" stopOpacity="1" />
                      </linearGradient>
                    </defs>
                    <path
                      d={linePathD}
                      fill="none"
                      stroke="url(#pinkLineGrad)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>

                  {[1, 3].map((ptIdx, tipIdx) => {
                    const [x, y] = currentPerf.pts[ptIdx];
                    return (
                      <div
                        key={ptIdx}
                        style={{ left: `${x}%`, top: `${y}%` }}
                        className={`absolute h-0 w-0 transition-opacity duration-300 ${
                          pointsVisible ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        <div
                          className="absolute left-0 top-1.5 border-l-[1.5px] border-dashed border-[#ff559d]/60"
                          style={{ height: `${Math.max(28, Math.round((100 - y) * 1.7))}px` }}
                        />
                        <div className="absolute -left-[5.5px] -top-[5.5px] h-[11px] w-[11px] rounded-full bg-[#ff559d] shadow-[0_0_0_6px_rgba(255,85,157,0.16)]" />
                        <div className="absolute -top-8 right-2.5 whitespace-nowrap rounded-full bg-[#0d0b14] px-2.5 py-1 text-[11.5px] text-white shadow">
                          {currentPerf.tips[tipIdx]}
                        </div>
                      </div>
                    );
                  })}
                </div>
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
        onInspectProduct={(p) => {
          if (onInspectProduct) {
            onInspectProduct(p);
          } else {
            setDetailProduct(p);
          }
        }}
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
            {/* Floating 3D Envelope Badge */}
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
                {products.length + vouchers.length || 10}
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
              <span className="font-display text-[clamp(34px,5vw,64px)] font-semibold leading-none tracking-[-2px] text-white/80">
                lotus
              </span>
            </div>
          </div>
        </div>

        {/* Staggered 3-Card Bento (01 Orange, 02 Pink elevated, 03 Violet) */}
        <div className="mx-auto mt-8 grid max-w-[1060px] items-start gap-6 md:grid-cols-3">
          {/* Card 01 */}
          <article
            onClick={() => onNavigateTab('ambassadors')}
            className="group flex min-h-[355px] cursor-pointer flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-5 transition duration-300 hover:-translate-y-2 hover:shadow-[0_20px_44px_rgba(20,18,26,0.08)]"
          >
            <p className="px-2 pb-6 pt-1 text-[18px] font-normal leading-snug tracking-[-0.3px] text-[#14121a]">
              Lan Tỏa Thương Hiệu Qua
              <br />
              Mạng Lưới Đại Sứ Xanh
            </p>
            <div
              className="relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[22px] p-5 text-white"
              style={{ background: 'linear-gradient(145deg, #fb842b, #f26a12)' }}
            >
              <span className="relative z-10 max-w-[75%] text-[13px] opacity-95">
                Góc Đại Sứ &amp; Hoa Hồng B2A ({ambassadors.length || 3} Đại sứ)
              </span>
              <div className="relative z-10 mt-6 font-display text-[76px] font-light leading-[0.9] tracking-[-3px]">
                01
              </div>
              <svg
                className="absolute -right-2 top-5 h-24 w-24 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
                viewBox="0 0 100 100"
                fill="none"
              >
                <path d="M52 14 L64 42" stroke="#241463" strokeWidth="4" strokeLinecap="round" />
                <g transform="rotate(-16 58 60)">
                  <path d="M34 38 L78 38 L70 86 C69 91 64 94 56 94 C48 94 43 91 42 86 Z" fill="#d9480f" />
                  <ellipse cx="56" cy="38" rx="24" ry="7" fill="#ffd166" />
                  <circle cx="64" cy="64" r="14" stroke="#ffd166" strokeWidth="2" />
                </g>
              </svg>
              <span className="absolute bottom-4 right-5 text-base transition-transform group-hover:translate-x-1">
                →
              </span>
            </div>
          </article>

          {/* Card 02 (Elevated center card) */}
          <article
            onClick={() => onNavigateTab('products')}
            className="group flex min-h-[355px] cursor-pointer flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-5 transition duration-300 hover:-translate-y-2 hover:shadow-[0_20px_44px_rgba(20,18,26,0.08)] md:-mt-10"
          >
            <p className="px-2 pb-6 pt-1 text-[18px] font-normal leading-snug tracking-[-0.3px] text-[#14121a]">
              Kết Nối Cửa Hàng Sen,
              <br />
              Voucher &amp; Đối Soát Tự Động
            </p>
            <div
              className="relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[22px] p-5 text-white"
              style={{ background: 'linear-gradient(145deg, #ff76b3, #f9579f)' }}
            >
              <span className="relative z-10 max-w-[75%] text-[13px] opacity-95">
                {products.length || 8} Sản Phẩm Sen &amp; Ưu Đãi -5%
              </span>
              <div className="relative z-10 mt-6 font-display text-[76px] font-light leading-[0.9] tracking-[-3px]">
                02
              </div>
              <svg
                className="absolute -right-2 top-5 h-24 w-24 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
                viewBox="0 0 100 100"
                fill="none"
              >
                <g transform="rotate(14 54 52)">
                  <path
                    d="M52 34 C38 12, 10 22, 14 48 C18 72, 48 88, 58 94 C72 82, 96 58, 92 36 C88 16, 64 14, 52 34Z"
                    fill="#fa7921"
                    transform="translate(5, 5)"
                  />
                  <path
                    d="M52 34 C38 12, 10 22, 14 48 C18 72, 48 88, 58 94 C72 82, 96 58, 92 36 C88 16, 64 14, 52 34Z"
                    fill="#ffb3d6"
                  />
                  <path
                    d="M53 46 C46 34, 30 40, 32 54 C34 66, 52 76, 57 80 C64 74, 78 60, 76 47 C74 36, 59 35, 53 46Z"
                    fill="#2c0f99"
                  />
                </g>
              </svg>
              <span className="absolute bottom-4 right-5 text-base transition-transform group-hover:translate-x-1">
                →
              </span>
            </div>
          </article>

          {/* Card 03 */}
          <article
            onClick={() => onNavigateTab('gift-service')}
            className="group flex min-h-[355px] cursor-pointer flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-5 transition duration-300 hover:-translate-y-2 hover:shadow-[0_20px_44px_rgba(20,18,26,0.08)]"
          >
            <p className="px-2 pb-6 pt-1 text-[18px] font-normal leading-snug tracking-[-0.3px] text-[#14121a]">
              Chuẩn Hóa Quy Trình Đặt
              <br />
              Set Quà Thiết Kế Riêng
            </p>
            <div
              className="relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[22px] p-5 text-white"
              style={{ background: 'linear-gradient(145deg, #6733fb, #4d19e3)' }}
            >
              <span className="relative z-10 max-w-[75%] text-[13px] opacity-95">
                Khắc Logo CLB &amp; Doanh Nghiệp (Từ 5 set)
              </span>
              <div className="relative z-10 mt-6 font-display text-[76px] font-light leading-[0.9] tracking-[-3px]">
                03
              </div>
              <svg
                className="absolute -right-2 top-5 h-24 w-24 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
                viewBox="0 0 100 100"
                fill="none"
              >
                <g transform="rotate(18 55 55)">
                  <rect x="14" y="28" width="76" height="52" rx="9" fill="#230a7c" />
                  <path d="M16 32 L52 58 L88 32" stroke="#7c56ff" strokeWidth="2.5" fill="#3a14b8" />
                  <circle cx="52" cy="56" r="6" fill="#ffce2b" />
                </g>
              </svg>
              <span className="absolute bottom-4 right-5 text-base transition-transform group-hover:translate-x-1">
                →
              </span>
            </div>
          </article>
        </div>
      </section>

      {/* ==================== SECTION 4: SCROLL-REVEAL MANIFESTO WITH INLINE 3D ICONS ==================== */}
      <section
        ref={manifestoRef}
        className={`py-8 text-center ${manifestoInView ? 'manifesto-in-view' : ''}`}
      >
        <div className="mx-auto flex max-w-[1000px] flex-col gap-1.5">
          <div className="m-line-mask overflow-hidden py-1">
            <div className="m-line-inner">Nền Tảng B2A2C Thông Minh Của Lotus Shop</div>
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
            <div className="m-line-inner">Minh Bạch Hóa Hoa Hồng Đại Sứ Và Đề Xuất</div>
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
                  <path
                    d="M8 38 C22 32, 42 34, 56 30"
                    stroke="rgba(255,255,255,0.55)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span>Xanh Bền Vững</span>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== SECTION 5: IMPACT METRICS (+270K, 8X, +40h) ==================== */}
      <section ref={metricsRef} id="impact" className="divide-y divide-[#ecebf0]">
        {/* Row 1 */}
        <div className="group grid items-center gap-8 py-9 md:grid-cols-[196px_1fr_minmax(240px,310px)]">
          <div className="h-44 w-44 overflow-hidden rounded-[28px] shadow-[0_16px_36px_rgba(45,18,135,0.14)] transition duration-300 group-hover:-rotate-2 group-hover:scale-[1.03] sm:h-48 sm:w-48">
            <svg viewBox="0 0 200 200" fill="none" className="h-full w-full">
              <rect width="200" height="200" fill="#3c11c4" />
              <circle cx="165" cy="78" r="22" fill="#8fa2f2" />
              <path d="M25 160 C78 128, 136 105, 195 96 L200 200 L0 200 Z" fill="#1c086e" />
              <path d="M55 96 C88 74, 132 54, 165 24 C156 66, 132 95, 98 108 Z" fill="#5b2ef0" />
              <circle cx="56" cy="96" r="14" fill="#4718d8" />
              <polygon points="42,96 26,100 42,105" fill="#fa7921" />
              <g transform="translate(88, 108) rotate(-18)">
                <rect x="0" y="8" width="54" height="48" rx="10" fill="#fa7921" />
                <path d="M16 8 C16 -4, 38 -4, 38 8" stroke="#ffce2b" strokeWidth="4" />
                <path
                  d="M27 24 C21 16, 12 20, 13 29 C14 37, 25 43, 27 45 C29 43, 40 37, 41 29 C42 20, 33 16, 27 24Z"
                  fill="#fff6d6"
                />
              </g>
            </svg>
          </div>

          <div className="relative inline-flex w-fit items-center">
            <span
              className={`absolute -top-3 left-10 whitespace-nowrap rounded-[11px] bg-[#fa7921] px-4 py-1.5 text-[13px] text-white shadow-md transition-all duration-700 ${
                metricsInView ? 'scale-100 opacity-100 -rotate-12' : 'scale-75 opacity-0 -rotate-12'
              }`}
            >
              Cộng đồng Xanh
            </span>
            <span className="font-display text-[clamp(60px,8.6vw,122px)] font-light leading-[0.95] tracking-[-4px] text-[#14121a]">
              +270K
            </span>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[#3a3745]">
            Hệ sinh thái Lotus Shop kết nối trực tiếp trà búp sen Tây Hồ, tâm sen Đồng Tháp và hương
            trị liệu thiên nhiên đến cộng đồng sinh viên UEH &amp; doanh nghiệp yêu lối sống xanh.
          </p>
        </div>

        {/* Row 2 */}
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
              <path
                d="M18 68 C58 18, 140 120, 178 75"
                stroke="#5321e0"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M24 134 C68 92, 132 182, 184 128"
                stroke="#4314c7"
                strokeWidth="14"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div className="relative inline-flex w-fit items-center">
            <span
              className={`absolute -top-3 left-6 whitespace-nowrap rounded-[11px] bg-[#ff6bab] px-4 py-1.5 text-[13px] text-white shadow-md transition-all duration-700 ${
                metricsInView ? 'scale-100 opacity-100 -rotate-[9deg]' : 'scale-75 opacity-0 -rotate-[9deg]'
              }`}
            >
              Tăng trưởng lan tỏa
            </span>
            <span className="font-display text-[clamp(60px,8.6vw,122px)] font-light leading-[0.95] tracking-[-4px] text-[#14121a]">
              8X
            </span>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[#3a3745]">
            Theo dõi hiệu quả từng mã Đại sứ ({ambassadors.map((a) => a.code).join(', ') || 'AMB-UEHGREEN, AMB-LOTUSLIFE, AMB-SENVIET'}) theo thời gian thực, tự động giảm 5% cho khách mua và đối soát hoa hồng chính xác trên đơn Hoàn thành.
          </p>
        </div>

        {/* Row 3 */}
        <div className="group grid items-center gap-8 py-9 md:grid-cols-[196px_1fr_minmax(240px,310px)]">
          <div className="h-44 w-44 overflow-hidden rounded-[28px] shadow-[0_16px_36px_rgba(45,18,135,0.14)] transition duration-300 group-hover:-rotate-2 group-hover:scale-[1.03] sm:h-48 sm:w-48">
            <svg viewBox="0 0 200 200" fill="none" className="h-full w-full">
              <rect width="200" height="200" fill="#2d0c9c" />
              <circle cx="138" cy="116" r="54" fill="#5e6ad8" />
              <circle cx="38" cy="66" r="28" stroke="#7c5cff" strokeWidth="10" fill="#1b0763" />
              <polygon points="65,24 125,24 142,74 82,74" fill="#ffedd5" />
              <circle cx="104" cy="48" r="14" fill="#fa7921" />
              <rect x="48" y="96" width="54" height="38" rx="10" fill="#ff76b5" />
              <circle cx="65" cy="115" r="3.5" fill="#2d0c9c" />
              <circle cx="85" cy="115" r="3.5" fill="#2d0c9c" />
              <rect x="128" y="88" width="16" height="68" rx="6" transform="rotate(28 128 88)" fill="#8fa2f2" />
            </svg>
          </div>

          <div className="relative inline-flex w-fit items-center">
            <span
              className={`absolute -top-3 left-16 whitespace-nowrap rounded-[11px] bg-[#5e27f7] px-4 py-1.5 text-[13px] text-white shadow-md transition-all duration-700 ${
                metricsInView ? 'scale-100 opacity-100 -rotate-[11deg]' : 'scale-75 opacity-0 -rotate-[11deg]'
              }`}
            >
              Tiết kiệm mỗi tuần
            </span>
            <span className="font-display text-[clamp(60px,8.6vw,122px)] font-light leading-[0.95] tracking-[-4px] text-[#14121a]">
              +40h
            </span>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[#3a3745]">
            Tự động hóa trọn quy trình quản lý biên tồn kho Sen, hoàn kho tức thì khi hủy đơn, khóa
            trần giảm giá voucher UEH10 (50.000đ) và bảo mật phân quyền JWT RBAC 4 vai trò.
          </p>
        </div>
      </section>

      {/* ==================== SECTION 6: MASONRY TESTIMONIALS ==================== */}
      <section id="reviews" className="space-y-12 pt-4">
        <h2 className="display-title reveal-up text-center">
          Khách Hàng &amp; Đại Sứ
          <br />
          Nói Gì Về Lotus Shop!
        </h2>

        <div className="mx-auto grid max-w-[980px] items-start gap-5 md:grid-cols-3">
          {TESTIMONIAL_COLS.map((col, colIdx) => (
            <div
              key={colIdx}
              className={`flex flex-col gap-5 ${colIdx === 1 ? 'md:-mt-8' : ''}`}
            >
              {col.map((item) => (
                <article
                  key={item.a}
                  className="rounded-[24px] bg-[#f7f7f9] p-6 transition duration-300 hover:-translate-y-1.5 hover:bg-[#f1f0f7]"
                >
                  <div className="mb-3 select-none font-serif text-[44px] font-bold leading-[0.75] text-[#5e27f7]">
                    “
                  </div>
                  <p className="mb-6 text-[13.5px] leading-[1.6] text-[#3a3745]">{item.q}</p>
                  <div className="text-[13.5px] font-medium text-[#14121a]">{item.a}</div>
                  <div className="mt-0.5 text-xs text-[#93919e]">{item.r}</div>
                </article>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* ==================== SECTION 7: FREQUENTLY ASKED QUESTIONS ==================== */}
      <section id="faq" className="space-y-10 pt-4">
        <h2 className="display-title reveal-up text-center">
          Câu Hỏi
          <br />
          Thường Gặp
        </h2>

        <div className="mx-auto max-w-[740px] divide-y divide-[#ecebf0]">
          {FAQS.map((f, idx) => {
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
                onClick={onOpenAmbassadorPortal}
                className="rounded-[13px] border border-white/65 bg-white/10 px-6 py-3 text-[13.5px] font-normal text-white backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white hover:text-[#14121a]"
              >
                Truy cập Portal Đại sứ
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
              <path
                d="M52 212 C18 170, 92 128, 165 204 C215 256, 265 215, 246 164"
                stroke="#4c1ce0"
                strokeWidth="20"
                strokeLinecap="round"
              />
              <path
                d="M114 96 C158 76, 206 168, 224 238"
                stroke="#7d5fff"
                strokeWidth="18"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      </section>

      {/* Product Detail Modal when inspecting from Home Catalog */}
      <ProductDetailModal
        product={detailProduct}
        relatedProducts={relatedProducts}
        vouchers={vouchers}
        selectedAmbassador={selectedAmbassador}
        cartQuantity={detailProduct ? cartQuantityMap.get(detailProduct.id) ?? 0 : 0}
        onClose={() => setDetailProduct(null)}
        onSelectProduct={(p) => setDetailProduct(p)}
        onAddToCart={onAddToCart}
      />
    </div>
  );
};
