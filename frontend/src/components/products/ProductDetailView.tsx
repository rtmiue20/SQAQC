import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Hash,
  Layers,
  Minus,
  PackageCheck,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Zap,
} from 'lucide-react';
import { Ambassador, Product, Voucher } from '../../types';
import {
  computeAmbassadorDiscount,
  DEFAULT_PARTNER_DISCOUNT_CAP,
  FALLBACK_PRODUCT_IMAGE,
  formatDateTime,
  formatVND,
} from '../../utils/format';

interface ProductDetailViewProps {
  product: Product;
  allProducts: Product[];
  vouchers: Voucher[];
  selectedAmbassador: Ambassador | null;
  cartQuantity: number;
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onOpenCart?: () => void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  allProducts,
  vouchers,
  selectedAmbassador,
  cartQuantity,
  onBack,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onOpenCart,
  notify,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    setQuantity(1);
  }, [product.id]);

  const isOutOfStock = product.stock <= 0;
  const remainingAddable = Math.max(0, product.stock - cartQuantity);
  const reachedMaxStock = !isOutOfStock && remainingAddable <= 0;
  const maxStepQty = Math.max(1, remainingAddable);
  const effectiveQty = Math.min(quantity, maxStepQty);

  const activeVouchers = useMemo(() => vouchers.filter((v) => v.active), [vouchers]);
  const isCuratedByAmbassador =
    selectedAmbassador?.curatedProductIds.includes(product.id) ?? false;

  const relatedProducts = useMemo(() => {
    const sameCategory = allProducts.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    const others = allProducts.filter(
      (p) => p.id !== product.id && p.category !== product.category
    );
    return [...sameCategory, ...others].slice(0, 4);
  }, [allProducts, product.id, product.category]);

  const lineSubtotal = product.price * effectiveQty;
  const partnerDiscountPreview = selectedAmbassador
    ? computeAmbassadorDiscount(
        lineSubtotal,
        selectedAmbassador.partnerDiscountRate,
        selectedAmbassador.partnerDiscountCap ?? DEFAULT_PARTNER_DISCOUNT_CAP
      )
    : 0;

  const handleCopyVoucher = async (code: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      }
      setCopiedCode(code);
      notify(
        'success',
        `Đã sao chép mã ${code}`,
        'Áp dụng mã ưu đãi này tại bước thanh toán giỏ hàng.'
      );
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 2200);
    } catch {
      notify('info', `Mã ưu đãi ${code}`, 'Nhập trực tiếp mã này trong giỏ hàng.');
    }
  };

  return (
    <div className="space-y-10 py-2">
      {/* 1. Pesto-style Top Breadcrumb & Back Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-[#f7f7f9] px-4 py-3 ring-1 ring-[#ecebf0] sm:px-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-[12px] bg-white px-3.5 py-2 text-xs font-semibold text-[#14121a] ring-1 ring-[#e2e1e8] transition hover:border-[#5e27f7] hover:text-[#5e27f7]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại</span>
        </button>

        <nav
          aria-label="Breadcrumb sản phẩm"
          className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-[#6f6d78]"
        >
          <button
            type="button"
            onClick={onBack}
            className="font-medium text-[#14121a] transition hover:text-[#5e27f7]"
          >
            Cửa hàng Sen
          </button>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9e9ca8]" />
          <span className="font-medium text-[#5e27f7]">{product.category}</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9e9ca8]" />
          <span className="max-w-[220px] truncate font-medium text-[#14121a] sm:max-w-xs">
            {product.name}
          </span>
        </nav>
      </div>

      {/* 2. Main 2-Column Editorial Product Stage */}
      <section className="rounded-[28px] bg-white p-5 shadow-[0_12px_40px_rgba(20,18,26,0.05)] ring-1 ring-[#ecebf0] sm:p-8 lg:p-10">
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column (6 cols): Framed Large Visual + Quick Switcher Shelf */}
          <div className="space-y-4 lg:col-span-6">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-[#f7f7f9] ring-1 ring-[#ecebf0]">
              <img
                src={product.imageUrl || FALLBACK_PRODUCT_IMAGE}
                alt={product.name}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.src !== FALLBACK_PRODUCT_IMAGE) {
                    img.src = FALLBACK_PRODUCT_IMAGE;
                  }
                }}
                className={`h-full w-full object-cover transition duration-500 ${
                  isOutOfStock ? 'grayscale opacity-75' : ''
                }`}
              />

              <div className="pointer-events-none absolute left-4 top-4 flex flex-col items-start gap-2">
                <span className="rounded-full bg-white/95 px-3.5 py-1 text-xs font-medium text-[#5e27f7] shadow-sm backdrop-blur-sm">
                  {product.category}
                </span>
                {isCuratedByAmbassador && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff6bab] px-3 py-1 text-xs font-semibold text-white shadow-sm">
                    <Award className="h-3.5 w-3.5" />
                    Đại sứ khuyên dùng
                  </span>
                )}
              </div>

              <div className="pointer-events-none absolute right-4 top-4">
                {isOutOfStock ? (
                  <span className="rounded-full bg-[#0d0b14] px-3.5 py-1 text-xs font-semibold uppercase text-white shadow-sm">
                    Hết hàng
                  </span>
                ) : product.stock < 5 ? (
                  <span className="rounded-full bg-[#ffce2b] px-3.5 py-1 text-xs font-semibold text-[#14121a] shadow-sm">
                    Chỉ còn {product.stock}
                  </span>
                ) : (
                  <span className="rounded-full bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#12a163] shadow-sm">
                    Sẵn sàng giao
                  </span>
                )}
              </div>
            </div>

            {relatedProducts.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6f6d78]">
                  Sản phẩm Sen khác trong cửa hàng
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {relatedProducts.slice(0, 3).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectProduct(item)}
                      className="group overflow-hidden rounded-[16px] bg-[#f7f7f9] p-1.5 text-left ring-1 ring-[#ecebf0] transition hover:ring-[#5e27f7]"
                    >
                      <div className="aspect-[4/3] overflow-hidden rounded-[10px] bg-white">
                        <img
                          src={item.imageUrl || FALLBACK_PRODUCT_IMAGE}
                          alt={item.name}
                          onError={(e) => {
                            const img = e.currentTarget;
                            if (img.src !== FALLBACK_PRODUCT_IMAGE) {
                              img.src = FALLBACK_PRODUCT_IMAGE;
                            }
                          }}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      </div>
                      <p className="mt-1.5 truncate px-0.5 text-[11px] font-medium text-[#14121a]">
                        {item.name}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column (6 cols): Clean Purchase Panel & Real API Specs */}
          <div className="flex flex-col space-y-5 lg:col-span-6">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eeff] px-3 py-1 text-xs font-semibold text-[#5e27f7]">
                <Sparkles className="h-3.5 w-3.5 text-[#ff559d]" />
                <span>{product.category}</span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-normal leading-[1.15] tracking-[-1px] text-[#14121a] sm:text-4xl">
                {product.name}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="font-display text-3xl font-medium tracking-tight text-[#ff559d]">
                  {formatVND(product.price)}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f7f9] px-3 py-1.5 text-xs font-medium text-[#14121a] ring-1 ring-[#ecebf0]">
                  <PackageCheck className="h-3.5 w-3.5 text-[#5e27f7]" />
                  <span>{isOutOfStock ? 'Tạm hết hàng' : `Còn ${product.stock} sản phẩm`}</span>
                </span>
                {cartQuantity > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef0ff] px-3 py-1.5 text-xs font-semibold text-[#5e27f7]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Đang có {cartQuantity} trong giỏ</span>
                  </span>
                )}
              </div>
            </div>

            {product.description && (
              <div className="rounded-[20px] bg-[#f7f7f9] p-4 ring-1 ring-[#ecebf0]">
                <p className="text-sm leading-relaxed text-[#3a3745]">{product.description}</p>
              </div>
            )}

            {/* 4-Cell Real Product Spec Grid (100% from API fields, zero hardcode) */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[18px] bg-[#f7f7f9] p-3.5 ring-1 ring-[#ecebf0]">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6f6d78]">
                  <Layers className="h-3.5 w-3.5 text-[#5e27f7]" />
                  Danh mục
                </span>
                <p className="mt-1 truncate text-xs font-semibold text-[#14121a] sm:text-sm">
                  {product.category}
                </p>
              </div>

              <div className="rounded-[18px] bg-[#f7f7f9] p-3.5 ring-1 ring-[#ecebf0]">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6f6d78]">
                  <Hash className="h-3.5 w-3.5 text-[#ff559d]" />
                  Mã sản phẩm
                </span>
                <p className="mt-1 font-mono text-xs font-semibold text-[#14121a] sm:text-sm">
                  SP-{String(product.id).padStart(3, '0')}
                </p>
              </div>

              <div className="rounded-[18px] bg-[#f7f7f9] p-3.5 ring-1 ring-[#ecebf0]">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6f6d78]">
                  <PackageCheck className="h-3.5 w-3.5 text-[#12a163]" />
                  Tồn kho hiện tại
                </span>
                <p className="mt-1 text-xs font-semibold text-[#14121a] sm:text-sm">
                  {product.stock} sản phẩm
                </p>
              </div>

              <div className="rounded-[18px] bg-[#f7f7f9] p-3.5 ring-1 ring-[#ecebf0]">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6f6d78]">
                  <CalendarClock className="h-3.5 w-3.5 text-[#5e27f7]" />
                  Cập nhật gần nhất
                </span>
                <p className="mt-1 truncate text-xs font-semibold text-[#14121a] sm:text-sm">
                  {formatDateTime(product.updatedAt)}
                </p>
              </div>
            </div>

            {/* Active Ambassador & Clickable Vouchers */}
            {(selectedAmbassador || activeVouchers.length > 0) && (
              <div className="space-y-2.5">
                {selectedAmbassador && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] bg-[#ffeef5] px-4 py-2.5 text-xs text-[#c81e68] ring-1 ring-[#fbcfe3]">
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 shrink-0 text-[#ff559d]" />
                      <span>
                        Ưu đãi đối tác <strong>-{selectedAmbassador.partnerDiscountRate}%</strong>{' '}
                        (tối đa{' '}
                        {formatVND(
                          selectedAmbassador.partnerDiscountCap ?? DEFAULT_PARTNER_DISCOUNT_CAP
                        )}
                        ) qua mã <strong className="font-mono">{selectedAmbassador.code}</strong>
                      </span>
                    </div>
                    {onOpenCart && (
                      <button
                        type="button"
                        onClick={onOpenCart}
                        className="font-semibold underline underline-offset-2 hover:text-[#5e27f7]"
                      >
                        Mở giỏ hàng
                      </button>
                    )}
                  </div>
                )}

                {activeVouchers.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6f6d78]">
                      <Tag className="h-3.5 w-3.5 text-[#5e27f7]" />
                      Voucher khả dụng:
                    </span>
                    {activeVouchers.map((voucher) => {
                      const isCopied = copiedCode === voucher.code;
                      return (
                        <button
                          key={voucher.id}
                          type="button"
                          onClick={() => void handleCopyVoucher(voucher.code)}
                          title={`${voucher.description} (Nhấn để sao chép)`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#5e27f7]/25 bg-[#f3eeff] px-3 py-1 text-xs font-semibold text-[#5e27f7] transition hover:bg-[#5e27f7] hover:text-white"
                        >
                          <span>{voucher.code}</span>
                          {isCopied ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-75" />
                          )}
                        </button>
                      );
                    })}
                    {onOpenCart && (
                      <button
                        type="button"
                        onClick={onOpenCart}
                        className="text-xs font-semibold text-[#5e27f7] underline underline-offset-2 hover:text-[#14121a]"
                      >
                        Áp dụng trong giỏ →
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Quantity Stepper + Live Subtotal + Dual CTAs */}
            <div className="space-y-3 border-t border-[#ecebf0] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center justify-between rounded-[14px] border border-[#ecebf0] bg-[#f7f7f9] px-2 py-1.5 w-36">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={isOutOfStock || reachedMaxStock || effectiveQty <= 1}
                    aria-label="Giảm số lượng"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#14121a] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[2rem] text-center text-sm font-semibold text-[#14121a]">
                    {isOutOfStock ? 0 : effectiveQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(maxStepQty, q + 1))}
                    disabled={isOutOfStock || reachedMaxStock || effectiveQty >= maxStepQty}
                    aria-label="Tăng số lượng"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#14121a] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {!isOutOfStock && !reachedMaxStock && (
                  <div className="text-right">
                    <p className="text-[11px] font-medium text-[#6f6d78]">
                      {partnerDiscountPreview > 0
                        ? `Tạm tính (sau ưu đãi ĐS -${formatVND(partnerDiscountPreview)})`
                        : 'Tạm tính'}
                    </p>
                    <p className="font-display text-xl font-medium text-[#14121a]">
                      {formatVND(Math.max(0, lineSubtotal - partnerDiscountPreview))}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  disabled={isOutOfStock || reachedMaxStock}
                  onClick={() => onAddToCart(product, effectiveQty)}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-[14px] px-5 py-3.5 text-sm font-medium transition ${
                    isOutOfStock
                      ? 'cursor-not-allowed bg-[#f5f5f7] text-[#9e9ca8]'
                      : reachedMaxStock
                      ? 'cursor-not-allowed bg-[#fff8db] text-[#8a6100] ring-1 ring-[#f3dc84]'
                      : 'bg-[#0d0b14] text-white hover:bg-[#5e27f7] active:scale-[0.99]'
                  }`}
                >
                  <ShoppingBag className="h-4 w-4" />
                  {isOutOfStock ? (
                    <span>Sản phẩm tạm hết hàng</span>
                  ) : reachedMaxStock ? (
                    <span>Đã đạt giới hạn kho ({cartQuantity})</span>
                  ) : (
                    <span>Thêm vào giỏ hàng</span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isOutOfStock || reachedMaxStock}
                  onClick={() => onBuyNow(product, effectiveQty)}
                  className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#ffce2b] px-6 py-3.5 text-sm font-semibold text-[#14121a] shadow-sm transition hover:bg-[#f5c218] disabled:cursor-not-allowed disabled:bg-[#f5f5f7] disabled:text-[#9e9ca8] sm:w-44"
                >
                  <Zap className="h-4 w-4" />
                  <span>Mua ngay</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Related Products Shelf */}
      {relatedProducts.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5e27f7]">
                Gợi ý cùng bộ sưu tập
              </p>
              <h2 className="mt-1 font-display text-2xl font-light tracking-[-0.8px] text-[#14121a] sm:text-3xl">
                Sản Phẩm Liên Quan
              </h2>
            </div>

            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5e27f7] transition hover:text-[#4c1ae1]"
            >
              <span>Xem tất cả sản phẩm</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((rel) => {
              const relOutOfStock = rel.stock <= 0;
              return (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectProduct(rel)}
                  className="group flex flex-col overflow-hidden rounded-[22px] bg-white p-3.5 text-left shadow-[0_4px_20px_rgba(20,18,26,0.03)] ring-1 ring-[#ecebf0] transition hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(20,18,26,0.08)] hover:ring-[#5e27f7]/40"
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[16px] bg-[#f7f7f9]">
                    <img
                      src={rel.imageUrl || FALLBACK_PRODUCT_IMAGE}
                      alt={rel.name}
                      loading="lazy"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.src !== FALLBACK_PRODUCT_IMAGE) {
                          img.src = FALLBACK_PRODUCT_IMAGE;
                        }
                      }}
                      className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                        relOutOfStock ? 'grayscale opacity-70' : ''
                      }`}
                    />
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10.5px] font-medium text-[#5e27f7] shadow-sm">
                      {rel.category}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col px-1 pt-3">
                    <h3 className="line-clamp-2 text-sm font-medium text-[#14121a] transition group-hover:text-[#5e27f7]">
                      {rel.name}
                    </h3>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <span className="font-display text-base font-medium text-[#ff559d]">
                        {formatVND(rel.price)}
                      </span>
                      <span className="text-[11px] font-medium text-[#6f6d78]">
                        Kho: {rel.stock}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
