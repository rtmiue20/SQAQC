import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Copy,
  Gift,
  Link2,
  Mail,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  User,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { resolveAmbassadorAvatar } from '../data/b2aPagesContent';
import { Ambassador, B2AAnalytics, CartItem, CustomerTab, Product, Voucher } from '../types';
import {
  buildReferralLink,
  computeAmbassadorDiscount,
  computeEffectiveProductPrice,
  DEFAULT_GIFT_COMMISSION_RATE,
  DEFAULT_PARTNER_DISCOUNT_CAP,
  FALLBACK_PRODUCT_IMAGE,
  formatVND,
} from '../utils/format';

interface AmbassadorCustomerPageProps {
  viewerRole?: 'customer' | 'ambassador';
  ambassadors: Ambassador[];
  products: Product[];
  vouchers: Voucher[];
  b2aAnalytics?: B2AAnalytics | null;
  cart: CartItem[];
  selectedAmbassador: Ambassador | null;
  onSelectAmbassador: (ambassador: Ambassador, openStore?: boolean) => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onInspectProduct?: (product: Product) => void;
  onNavigateTab: (tab: CustomerTab) => void;
  onOpenAmbassadorPortal: () => void;
  notify: (
    type: 'success' | 'error' | 'info' | 'warning',
    title: string,
    message: string
  ) => void;
}

const ACCENT_CARD_HEADERS = [
  {
    gradient: 'linear-gradient(135deg, #5e27f7 0%, #7d52ff 100%)',
    borderActive: 'ring-2 ring-[#5e27f7] shadow-[0_14px_34px_rgba(94,39,247,0.14)]',
  },
  {
    gradient: 'linear-gradient(135deg, #fa7921 0%, #ffce2b 100%)',
    borderActive: 'ring-2 ring-[#fa7921] shadow-[0_14px_34px_rgba(250,121,33,0.14)]',
  },
  {
    gradient: 'linear-gradient(135deg, #ff559d 0%, #ff6bab 100%)',
    borderActive: 'ring-2 ring-[#ff559d] shadow-[0_14px_34px_rgba(255,85,157,0.14)]',
  },
];

export const AmbassadorCustomerPage: React.FC<AmbassadorCustomerPageProps> = ({
  viewerRole = 'customer',
  ambassadors,
  products,
  vouchers,
  b2aAnalytics,
  cart,
  selectedAmbassador,
  onSelectAmbassador,
  onAddToCart,
  onInspectProduct,
  onNavigateTab,
  onOpenAmbassadorPortal,
  notify,
}) => {
  const [analytics, setAnalytics] = useState<B2AAnalytics | null>(b2aAnalytics ?? null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [profileModalAmb, setProfileModalAmb] = useState<Ambassador | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (b2aAnalytics) {
      setAnalytics(b2aAnalytics);
      return;
    }
    void api
      .getB2AAnalytics()
      .then(setAnalytics)
      .catch(() => {
        // Non-blocking fallback
      });
  }, [b2aAnalytics]);

  useEffect(() => {
    if (!profileModalAmb && !quickViewProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileModalAmb(null);
        setQuickViewProduct(null);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [profileModalAmb, quickViewProduct]);

  const activeAmb = useMemo(
    () => selectedAmbassador ?? ambassadors[0] ?? null,
    [selectedAmbassador, ambassadors]
  );

  const perfByCode = useMemo(() => {
    const map = new Map<string, B2AAnalytics['ambassadorPerformances'][number]>();
    for (const item of analytics?.ambassadorPerformances ?? []) {
      map.set(item.code.toUpperCase(), item);
    }
    return map;
  }, [analytics]);

  const curatedProducts = useMemo(() => {
    if (!activeAmb) return [];
    const ids = activeAmb.curatedProductIds ?? [];
    if (ids.length === 0) return [];
    return products.filter((p) => ids.includes(p.id));
  }, [activeAmb, products]);

  const handleCopy = async (value: string, key: string, title: string, desc: string) => {
    try {
      await navigator.clipboard?.writeText(value);
      setCopiedKey(key);
      notify('success', title, desc);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
    } catch {
      notify('info', title, desc);
    }
  };

  const inspectCuratedProduct = (product: Product) => {
    if (onInspectProduct) {
      onInspectProduct(product);
    } else {
      setQuickViewProduct(product);
    }
  };

  const activeVouchers = useMemo(() => vouchers.filter((v) => v.active), [vouchers]);
  const partnerCap =
    analytics?.partnerDiscountCap ?? activeAmb?.partnerDiscountCap ?? DEFAULT_PARTNER_DISCOUNT_CAP;
  const giftServiceRate = analytics?.serviceCommissionRate ?? DEFAULT_GIFT_COMMISSION_RATE;
  const cartQuantityMap = useMemo(
    () => new Map(cart.map((item) => [item.productId, item.quantity])),
    [cart]
  );

  return (
    <div className="space-y-12 pb-6">
      {/* SECTION 1: HERO & AMBASSADOR SHOWCASE CARDS (100% DB DATA) */}
      <section className="space-y-6">
        <div className="rounded-[28px] bg-[#f7f7f9] p-6 ring-1 ring-[#ecebf0] sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14121a] ring-1 ring-[#ecebf0]">
                <span className="h-2 w-2 rounded-full bg-[#5e27f7]" />
                <span>
                  Mạng lưới {ambassadors.length} Đại sứ &amp; Khách hàng Lotus Shop (Dữ liệu trực
                  tiếp)
                </span>
              </div>
              <h1 className="mt-4 font-display text-3xl font-light leading-[1.12] tracking-[-1px] text-[#14121a] sm:text-4xl lg:text-[42px]">
                Kết Nối Đúng Góc Đại Sứ,{' '}
                <span className="font-semibold text-[#5e27f7]">
                  Nhận Ưu Đãi -{activeAmb?.partnerDiscountRate ?? 5}%
                </span>{' '}
                &amp; Lan Tỏa Quỹ Xanh
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#6f6d78] sm:text-base">
                Chọn Đại sứ đang hoạt động trên hệ thống để xem hồ sơ chi tiết, mở Góc Tuyển Chọn
                sản phẩm Sen và tự động áp dụng ưu đãi đối tác (tối đa {formatVND(partnerCap)}) tại
                giỏ hàng.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              {viewerRole === 'customer' && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('gift-service')}
                  className="inline-flex items-center gap-2 rounded-full bg-[#ffce2b] px-4 py-2.5 text-xs font-semibold text-[#14121a] shadow-sm transition hover:bg-[#f5c218] sm:text-sm"
                >
                  <Gift className="h-4 w-4" />
                  <span>Đặt Set Quà Doanh Nghiệp</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAmbassadorPortal}
                className="inline-flex items-center gap-2 rounded-full bg-[#14121a] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5e27f7] sm:text-sm"
              >
                <Award className="h-4 w-4 text-[#ffce2b]" />
                <span>
                  {viewerRole === 'ambassador' ? 'Về Tổng quan Portal' : 'Đăng nhập Portal Đại Sứ'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Live DB Ambassador Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {ambassadors.map((amb, idx) => {
            const theme = ACCENT_CARD_HEADERS[idx % ACCENT_CARD_HEADERS.length];
            const isSelected = activeAmb?.code === amb.code;
            const curatedCount = amb.curatedProductIds?.length ?? 0;
            const livePerf = perfByCode.get(amb.code.toUpperCase());
            const ambCap = amb.partnerDiscountCap ?? partnerCap;

            return (
              <div
                key={amb.id}
                className={`flex flex-col overflow-hidden rounded-[26px] bg-white transition-all hover:shadow-md ${
                  isSelected ? theme.borderActive : 'ring-1 ring-[#ecebf0] hover:ring-[#d4d2df]'
                }`}
              >
                <div
                  className="flex items-center justify-between gap-2 px-5 py-4 text-white"
                  style={{ background: theme.gradient }}
                >
                  <span className="inline-flex items-center gap-1.5 truncate rounded-full bg-black/20 px-2.5 py-1 text-xs font-semibold tracking-wide backdrop-blur-sm">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{amb.segment}</span>
                  </span>
                  {livePerf && (
                    <span className="shrink-0 rounded-full bg-[#ffce2b] px-2.5 py-0.5 text-[10.5px] font-bold text-[#14121a]">
                      {livePerf.tier.replace('Lotus ', '')}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={resolveAmbassadorAvatar(amb)}
                        alt={amb.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                        }}
                        className="h-16 w-16 shrink-0 rounded-2xl bg-[#f7f7f9] object-cover ring-1 ring-[#ecebf0]"
                      />
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-semibold leading-snug text-[#14121a]">
                          {amb.name}
                        </h3>
                        <p className="mt-0.5 truncate text-xs font-medium text-[#6f6d78]">
                          {amb.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#f7f7f9] px-3.5 py-2.5 ring-1 ring-[#ecebf0]">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6f6d78]">
                          Mã ưu đãi đối tác
                        </p>
                        <p className="font-mono text-sm font-bold text-[#5e27f7]">{amb.code}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              amb.code,
                              `code-${amb.code}`,
                              `Đã sao chép mã ${amb.code}`,
                              'Nhập hoặc áp dụng mã này tại giỏ hàng.'
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14121a] ring-1 ring-[#e2e1e8] transition hover:ring-[#5e27f7]"
                        >
                          {copiedKey === `code-${amb.code}` ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#12a163]" />
                              <span>Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-[#6f6d78]" />
                              <span>Mã</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              buildReferralLink(amb.code),
                              `link-${amb.code}`,
                              `Đã sao chép Link Đại sứ ${amb.code}`,
                              'Gửi link này để tự động kích hoạt ưu đãi khi người nhận mở.'
                            )
                          }
                          title="Sao chép đường dẫn giới thiệu (?ref=...)"
                          className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-xs font-semibold text-[#5e27f7] ring-1 ring-[#e2e1e8] transition hover:ring-[#5e27f7]"
                        >
                          {copiedKey === `link-${amb.code}` ? (
                            <Check className="h-3.5 w-3.5 text-[#12a163]" />
                          ) : (
                            <Link2 className="h-3.5 w-3.5" />
                          )}
                          <span>Link</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-[#3a3745] sm:text-sm">{amb.bio}</p>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-[#ffeef5] px-3 py-2 text-center ring-1 ring-[#fbcfe3]">
                        <p className="font-display text-base font-bold text-[#c81e68]">
                          -{amb.partnerDiscountRate}%
                        </p>
                        <p className="text-[11px] font-medium text-[#3a3745]">
                          Tối đa {formatVND(ambCap)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#f3eeff] px-3 py-2 text-center ring-1 ring-[#e4dcff]">
                        <p className="font-display text-base font-bold text-[#5e27f7]">
                          {curatedCount} sản phẩm
                        </p>
                        <p className="text-[11px] font-medium text-[#3a3745]">
                          Hoa hồng {amb.commissionRate}%
                        </p>
                      </div>
                    </div>

                    {livePerf && (
                      <div className="flex items-center justify-between rounded-xl bg-[#f7f7f9] px-3 py-2 text-[11px] text-[#6f6d78]">
                        <span>
                          Đơn chốt: <strong className="text-[#14121a]">{livePerf.completedOrders}</strong>
                        </span>
                        <span>
                          Set Quà: <strong className="text-[#14121a]">{livePerf.giftRequestCount}</strong>
                        </span>
                        <span>
                          DT: <strong className="text-[#0d7a4b]">{formatVND(livePerf.completedRevenue)}</strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 border-t border-[#ecebf0] pt-3">
                    <button
                      type="button"
                      onClick={() => onSelectAmbassador(amb, false)}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                        isSelected
                          ? 'bg-[#5e27f7] text-white shadow-sm'
                          : 'bg-[#14121a] text-white hover:bg-[#5e27f7]'
                      }`}
                    >
                      <Store className="h-4 w-4" />
                      <span>
                        {isSelected
                          ? `Đang xem Góc ${amb.code}`
                          : `Chọn Góc ${amb.code} (-${amb.partnerDiscountRate}%)`}
                      </span>
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setProfileModalAmb(amb)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#f7f7f9] px-3 py-2 text-xs font-semibold text-[#14121a] ring-1 ring-[#ecebf0] transition hover:bg-white hover:ring-[#5e27f7]"
                      >
                        <User className="h-3.5 w-3.5 text-[#5e27f7]" />
                        <span>Hồ sơ Đại sứ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectAmbassador(amb, false);
                          onNavigateTab(viewerRole === 'ambassador' ? 'products' : 'gift-service');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#f7f7f9] px-3 py-2 text-xs font-semibold text-[#14121a] ring-1 ring-[#ecebf0] transition hover:bg-white hover:ring-[#fa7921]"
                      >
                        <Gift className="h-3.5 w-3.5 text-[#fa7921]" />
                        <span>{viewerRole === 'ambassador' ? 'Xem SP' : 'Đặt Set Quà'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: LIVE CURATED STOREFRONT OF SELECTED AMBASSADOR */}
      {activeAmb && (
        <section className="space-y-6 rounded-[28px] bg-white p-6 ring-1 ring-[#ecebf0] sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#ecebf0] pb-5 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <img
                src={resolveAmbassadorAvatar(activeAmb)}
                alt={activeAmb.name}
                className="h-14 w-14 rounded-2xl object-cover ring-2 ring-[#5e27f7]"
              />
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#f3eeff] px-2.5 py-0.5 text-[11px] font-semibold text-[#5e27f7]">
                  GÓC TUYỂN CHỌN ĐẠI SỨ • {activeAmb.code}
                </span>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#14121a]">
                  Bộ Sưu Tập Sen Được {activeAmb.name} Đề Xuất
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectAmbassador(activeAmb, true)}
              className="inline-flex items-center gap-2 self-start rounded-full bg-[#5e27f7] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#4918d4] sm:text-sm md:self-auto"
            >
              <span>Mở toàn bộ tại Cửa hàng Sen</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {curatedProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d8d6e2] bg-[#f7f7f9] px-6 py-10 text-center text-sm text-[#6f6d78]">
              Đại sứ <strong>{activeAmb.code}</strong> chưa chọn sản phẩm nào vào Góc Tuyển Chọn.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {curatedProducts.map((product) => {
                const cap = activeAmb.partnerDiscountCap ?? partnerCap;
                const discount = computeAmbassadorDiscount(
                  product.price,
                  activeAmb.partnerDiscountRate,
                  cap
                );
                const discountedPrice = computeEffectiveProductPrice(
                  product.price,
                  activeAmb.partnerDiscountRate,
                  cap
                );
                const cartQty = cartQuantityMap.get(product.id) ?? 0;
                const reachedMax = product.stock <= 0 || cartQty >= product.stock;

                return (
                  <div
                    key={product.id}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-[#f7f7f9] ring-1 ring-[#ecebf0] transition-all hover:bg-white hover:ring-[#5e27f7]"
                  >
                    <button
                      type="button"
                      onClick={() => inspectCuratedProduct(product)}
                      className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#ecebf0] bg-white text-left"
                    >
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                        }}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-[#5e27f7] shadow-sm">
                        {product.category}
                      </span>
                      <span className="absolute right-2.5 top-2.5 rounded-full bg-[#ffce2b] px-2 py-1 text-[10px] font-bold text-[#14121a]">
                        -{formatVND(discount)}
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div>
                        <button
                          type="button"
                          onClick={() => inspectCuratedProduct(product)}
                          className="text-left"
                        >
                          <h3 className="line-clamp-2 font-display text-sm font-semibold text-[#14121a] hover:text-[#5e27f7]">
                            {product.name}
                          </h3>
                        </button>
                        <p className="mt-1 line-clamp-2 text-xs text-[#6f6d78]">
                          {product.description}
                        </p>
                      </div>

                      <div className="space-y-2.5 border-t border-[#ecebf0] pt-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <span className="font-display text-base font-bold text-[#5e27f7]">
                              {formatVND(discountedPrice)}
                            </span>
                            {discount > 0 && (
                              <span className="ml-1.5 text-[11px] text-[#6f6d78] line-through">
                                {formatVND(product.price)}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-medium text-[#6f6d78]">
                            Kho: {product.stock}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {viewerRole === 'customer' && (
                            <button
                              type="button"
                              disabled={reachedMax}
                              onClick={() => onAddToCart(product, 1)}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14121a] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#5e27f7] disabled:cursor-not-allowed disabled:bg-[#ecebf0] disabled:text-[#6f6d78]"
                            >
                              <ShoppingBag className="h-3.5 w-3.5" />
                              <span>
                                {product.stock <= 0
                                  ? 'Hết hàng'
                                  : reachedMax
                                  ? `Tối đa (${cartQty})`
                                  : 'Thêm giỏ'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => inspectCuratedProduct(product)}
                            className={`rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#14121a] ring-1 ring-[#e2e1e8] transition hover:ring-[#5e27f7] ${
                              viewerRole === 'ambassador' ? 'flex-1' : ''
                            }`}
                          >
                            Chi tiết
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 3: LIVE POLICY & VOUCHERS SUMMARY FROM DB */}
      <section className="space-y-6 rounded-[28px] bg-[#f7f7f9] p-6 ring-1 ring-[#ecebf0] sm:p-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#14121a] ring-1 ring-[#ecebf0]">
              <Tag className="h-3.5 w-3.5 text-[#5e27f7]" />
              <span>Chính sách B2A2C &amp; Voucher hiện hành trong DB</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold text-[#14121a]">
              Ưu Đãi Minh Bạch Cho Khách Hàng &amp; Đại Sứ
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('b2a-impact')}
            className="inline-flex items-center gap-2 rounded-full bg-[#14121a] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#5e27f7]"
          >
            <span>Xem báo cáo Hiệu quả B2A</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="space-y-2.5 rounded-2xl bg-white p-5 ring-1 ring-[#ecebf0]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eeff] px-2.5 py-1 text-xs font-semibold text-[#5e27f7]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Ưu đãi Đại sứ
            </span>
            <h3 className="font-display text-lg font-semibold text-[#14121a]">
              Giảm -{analytics?.partnerDiscountRate ?? activeAmb?.partnerDiscountRate ?? 5}% (tối
              đa {formatVND(partnerCap)})
            </h3>
            <p className="text-xs text-[#6f6d78] sm:text-sm">
              Áp dụng tự động tại giỏ hàng khi mua qua mã của một trong {ambassadors.length} Đại sứ
              đang hoạt động trên hệ thống.
            </p>
          </div>

          <div className="space-y-2.5 rounded-2xl bg-white p-5 ring-1 ring-[#ecebf0]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffeef5] px-2.5 py-1 text-xs font-semibold text-[#c81e68]">
              <Award className="h-3.5 w-3.5" />
              Hoa hồng đối soát DB
            </span>
            <h3 className="font-display text-lg font-semibold text-[#14121a]">
              {analytics
                ? `${analytics.minCommissionRate}% – ${analytics.maxCommissionRate}% bán lẻ • ${giftServiceRate}% Set Quà`
                : `Đối soát theo tỷ lệ từng Đại sứ • ${giftServiceRate}% Set Quà`}
            </h3>
            <p className="text-xs text-[#6f6d78] sm:text-sm">
              Hoa hồng bán lẻ tính trên giá trị thực thu sau giảm giá của đơn hàng ở trạng thái Hoàn
              thành.
            </p>
          </div>

          <div className="space-y-2.5 rounded-2xl bg-white p-5 ring-1 ring-[#ecebf0]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff8db] px-2.5 py-1 text-xs font-semibold text-[#8a6100]">
              <Tag className="h-3.5 w-3.5" />
              Voucher sự kiện ({activeVouchers.length})
            </span>
            <div className="space-y-2 pt-1">
              {activeVouchers.map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl bg-[#f7f7f9] px-3 py-2 text-xs ring-1 ring-[#ecebf0]"
                >
                  <span className="font-mono font-bold text-[#5e27f7]">{v.code}</span>
                  <p className="mt-0.5 text-[#6f6d78]">{v.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PUBLIC AMBASSADOR PROFILE DETAIL MODAL */}
      {profileModalAmb && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setProfileModalAmb(null)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-[28px] bg-white shadow-2xl ring-1 ring-[#ecebf0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between gap-4 px-6 py-5 text-white"
              style={{
                background: 'linear-gradient(125deg, #14121a 0%, #5e27f7 65%, #ff559d 100%)',
              }}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <img
                  src={resolveAmbassadorAvatar(profileModalAmb)}
                  alt={profileModalAmb.name}
                  className="h-16 w-16 shrink-0 rounded-2xl border-2 border-[#ffce2b] object-cover"
                />
                <div className="min-w-0">
                  <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                    {profileModalAmb.segment}
                  </span>
                  <h3 className="mt-1 truncate font-display text-xl font-bold">
                    {profileModalAmb.name}
                  </h3>
                  <p className="font-mono text-xs text-[#ffce2b]">{profileModalAmb.code}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalAmb(null)}
                className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
                aria-label="Đóng hồ sơ Đại sứ"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-5 overflow-y-auto p-6">
              <p className="text-sm leading-relaxed text-[#3a3745]">{profileModalAmb.bio}</p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-[#f7f7f9] p-3 ring-1 ring-[#ecebf0]">
                  <p className="text-[11px] font-medium text-[#6f6d78]">Email liên hệ</p>
                  <p className="mt-1 flex items-center gap-1.5 break-all text-xs font-semibold text-[#14121a]">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#5e27f7]" />
                    <span>{profileModalAmb.email}</span>
                  </p>
                </div>
                <div className="rounded-xl bg-[#f7f7f9] p-3 ring-1 ring-[#ecebf0]">
                  <p className="text-[11px] font-medium text-[#6f6d78]">Ưu đãi khách hàng</p>
                  <p className="mt-1 font-display text-base font-bold text-[#c81e68]">
                    -{profileModalAmb.partnerDiscountRate}% (tối đa{' '}
                    {formatVND(profileModalAmb.partnerDiscountCap ?? partnerCap)})
                  </p>
                </div>
                <div className="rounded-xl bg-[#f7f7f9] p-3 ring-1 ring-[#ecebf0]">
                  <p className="text-[11px] font-medium text-[#6f6d78]">Hoa hồng quỹ xanh</p>
                  <p className="mt-1 font-display text-base font-bold text-[#5e27f7]">
                    {profileModalAmb.commissionRate}%
                  </p>
                </div>
              </div>

              {(() => {
                const perf = perfByCode.get(profileModalAmb.code.toUpperCase());
                if (!perf) return null;
                return (
                  <div className="grid grid-cols-3 gap-3 rounded-2xl bg-[#f7f7f9] p-4 text-center ring-1 ring-[#ecebf0]">
                    <div>
                      <p className="font-display text-lg font-bold text-[#14121a]">
                        {perf.completedOrders}
                      </p>
                      <p className="text-[11px] text-[#6f6d78]">Đơn hoàn thành</p>
                    </div>
                    <div>
                      <p className="font-display text-lg font-bold text-[#0d7a4b]">
                        {formatVND(perf.completedRevenue)}
                      </p>
                      <p className="text-[11px] text-[#6f6d78]">Doanh thu chốt</p>
                    </div>
                    <div>
                      <p className="font-display text-lg font-bold text-[#fa7921]">
                        {perf.giftRequestCount}
                      </p>
                      <p className="text-[11px] text-[#6f6d78]">Dự án Set Quà</p>
                    </div>
                  </div>
                );
              })()}

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#ecebf0] pt-3">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(
                      buildReferralLink(profileModalAmb.code),
                      `modal-${profileModalAmb.code}`,
                      `Đã sao chép Link ${profileModalAmb.code}`,
                      'Chia sẻ link này để áp dụng tự động ưu đãi đối tác.'
                    )
                  }
                  className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#14121a] ring-1 ring-[#e2e1e8] hover:ring-[#5e27f7]"
                >
                  Chép link giới thiệu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = profileModalAmb;
                    setProfileModalAmb(null);
                    onSelectAmbassador(target, true);
                  }}
                  className="rounded-full bg-[#5e27f7] px-5 py-2 text-xs font-semibold text-white hover:bg-[#4918d4]"
                >
                  Mở Góc Tuyển Chọn (-{profileModalAmb.partnerDiscountRate}%)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BUILT-IN FALLBACK QUICK VIEW MODAL (only when parent didn't pass onInspectProduct) */}
      {quickViewProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-[26px] bg-white p-6 shadow-2xl ring-1 ring-[#ecebf0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#f3eeff] px-2.5 py-0.5 text-[11px] font-semibold text-[#5e27f7]">
                  {quickViewProduct.category}
                </span>
                <h3 className="mt-2 font-display text-xl font-semibold text-[#14121a]">
                  {quickViewProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                className="rounded-full bg-[#f7f7f9] p-2 text-[#14121a] hover:bg-[#ecebf0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={quickViewProduct.imageUrl || FALLBACK_PRODUCT_IMAGE}
              alt={quickViewProduct.name}
              className="mt-4 aspect-[16/10] w-full rounded-2xl object-cover"
            />
            <p className="mt-4 text-sm leading-relaxed text-[#3a3745]">
              {quickViewProduct.description}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-[#ecebf0] pt-4">
              <div>
                <p className="text-xs text-[#6f6d78]">Giá niêm yết • Tồn kho: {quickViewProduct.stock}</p>
                <p className="font-display text-xl font-bold text-[#5e27f7]">
                  {formatVND(quickViewProduct.price)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                className="rounded-full bg-[#14121a] px-4 py-2 text-xs font-semibold text-white"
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
