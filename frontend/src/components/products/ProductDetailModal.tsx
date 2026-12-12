import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  Hash,
  Layers,
  Minus,
  PackageCheck,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { Ambassador, Product, Voucher } from '../../types';
import { FALLBACK_PRODUCT_IMAGE, formatDateTime, formatVND } from '../../utils/format';

interface ProductDetailModalProps {
  product: Product | null;
  relatedProducts: Product[];
  vouchers: Voucher[];
  selectedAmbassador: Ambassador | null;
  cartQuantity: number;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity?: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  relatedProducts,
  vouchers,
  selectedAmbassador,
  cartQuantity,
  onClose,
  onSelectProduct,
  onAddToCart,
}) => {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const isOutOfStock = product.stock <= 0;
  const remainingAddable = Math.max(0, product.stock - cartQuantity);
  const reachedMaxStock = !isOutOfStock && remainingAddable <= 0;
  const maxStepQty = Math.max(1, remainingAddable);
  const effectiveQty = Math.min(quantity, maxStepQty);

  const activeVouchers = vouchers.filter((v) => v.active);
  const isCuratedByAmbassador =
    selectedAmbassador?.curatedProductIds.includes(product.id) ?? false;

  const handleConfirmAdd = () => {
    if (isOutOfStock || reachedMaxStock) return;
    onAddToCart(product, effectiveQty);
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#100d1c]/55 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[28px] bg-white shadow-[0_28px_80px_rgba(0,0,0,0.24)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết sản phẩm"
          className="absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f5f7] text-[#14121a] transition hover:bg-[#0d0b14] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid gap-6 p-5 sm:p-8 md:grid-cols-12">
          {/* Left column: Visual + Botanical profile */}
          <div className="space-y-4 md:col-span-5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-[#f7f7f9] ring-1 ring-[#ecebf0]">
              <img
                src={product.imageUrl || FALLBACK_PRODUCT_IMAGE}
                alt={product.name}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.src !== FALLBACK_PRODUCT_IMAGE) {
                    img.src = FALLBACK_PRODUCT_IMAGE;
                  }
                }}
                className={`h-full w-full object-cover ${
                  isOutOfStock ? 'grayscale opacity-75' : ''
                }`}
              />
              <div className="absolute left-3 top-3 flex flex-col gap-1.5">
                <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-medium text-[#5e27f7] shadow-sm">
                  {product.category}
                </span>
                {isCuratedByAmbassador && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ff6bab] px-2.5 py-1 text-[11px] font-medium text-white shadow-sm">
                    <Award className="h-3 w-3" />
                    Đại sứ khuyên dùng
                  </span>
                )}
              </div>
              <div className="absolute right-3 top-3">
                {isOutOfStock ? (
                  <span className="rounded-full bg-[#0d0b14] px-3 py-1 text-[11px] font-semibold uppercase text-white shadow-sm">
                    Hết hàng
                  </span>
                ) : product.stock < 5 ? (
                  <span className="rounded-full bg-[#ffce2b] px-3 py-1 text-[11px] font-semibold text-[#14121a] shadow-sm">
                    Chỉ còn {product.stock}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="rounded-[22px] bg-[#f7f7f9] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5e27f7]">
                <Layers className="h-3.5 w-3.5" />
                <span>Thông số sản phẩm</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-[14px] bg-white p-2.5 ring-1 ring-[#ecebf0]">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#6f6d78]">
                    <Hash className="h-3 w-3 text-[#ff559d]" />
                    Mã SP
                  </span>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-[#14121a]">
                    SP-{String(product.id).padStart(3, '0')}
                  </p>
                </div>
                <div className="rounded-[14px] bg-white p-2.5 ring-1 ring-[#ecebf0]">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#6f6d78]">
                    <CalendarClock className="h-3 w-3 text-[#5e27f7]" />
                    Cập nhật
                  </span>
                  <p className="mt-0.5 truncate text-xs font-semibold text-[#14121a]">
                    {formatDateTime(product.updatedAt)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Details, Vouchers, Add to cart */}
          <div className="flex flex-col md:col-span-7">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 py-1 text-[11.5px] font-medium text-[#3a3745]">
              <Sparkles className="h-3.5 w-3.5 text-[#ff559d]" />
              <span>{product.category}</span>
            </div>

            <h2
              id="product-detail-title"
              className="mt-3 pr-10 font-display text-2xl font-normal tracking-[-0.8px] text-[#14121a] sm:text-3xl"
            >
              {product.name}
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-3.5">
              <span className="font-display text-2xl font-medium text-[#ff559d] sm:text-3xl">
                {formatVND(product.price)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f7f9] px-3 py-1 text-xs font-medium text-[#3a3745]">
                <PackageCheck className="h-3.5 w-3.5 text-[#5e27f7]" />
                {isOutOfStock ? 'Tạm hết hàng' : `Còn ${product.stock} sản phẩm`}
              </span>
              {cartQuantity > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#eef0ff] px-3 py-1 text-xs font-medium text-[#5e27f7]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đang có {cartQuantity} trong giỏ
                </span>
              )}
            </div>

            {product.description && (
              <p className="mt-4 text-sm leading-relaxed text-[#6f6d78]">{product.description}</p>
            )}

            {(selectedAmbassador || activeVouchers.length > 0) && (
              <div className="mt-4 space-y-2">
                {selectedAmbassador && (
                  <div className="flex items-center gap-2 rounded-[14px] bg-[#ffeef5] px-3 py-2 text-xs text-[#c81e68]">
                    <Award className="h-4 w-4 shrink-0 text-[#ff559d]" />
                    <span>
                      Đang áp dụng ưu đãi đối tác <strong>-{selectedAmbassador.partnerDiscountRate}%</strong>{' '}
                      qua mã Đại sứ <strong>{selectedAmbassador.code}</strong>
                    </span>
                  </div>
                )}

                {activeVouchers.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs text-[#6f6d78]">
                      <Tag className="h-3.5 w-3.5 text-[#5e27f7]" />
                      Voucher khả dụng:
                    </span>
                    {activeVouchers.map((voucher) => (
                      <span
                        key={voucher.id}
                        title={voucher.description}
                        className="rounded-full border border-[#5e27f7]/25 bg-[#f3eeff] px-2.5 py-0.5 text-[11px] font-semibold text-[#5e27f7]"
                      >
                        {voucher.code}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Quantity stepper + CTA */}
            <div className="mt-auto pt-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="inline-flex items-center justify-between rounded-[14px] border border-[#ecebf0] bg-[#f7f7f9] px-2 py-1.5 sm:w-36">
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

                <button
                  type="button"
                  disabled={isOutOfStock || reachedMaxStock}
                  onClick={handleConfirmAdd}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-[14px] px-5 py-3.5 text-sm font-medium transition ${
                    isOutOfStock
                      ? 'cursor-not-allowed bg-[#f5f5f7] text-[#9e9ca8]'
                      : reachedMaxStock
                      ? 'cursor-not-allowed bg-[#fff8db] text-[#8a6100]'
                      : 'bg-[#5e27f7] text-white shadow-[0_12px_28px_rgba(94,39,247,0.25)] hover:bg-[#4c1ae1]'
                  }`}
                >
                  <ShoppingBag className="h-4 w-4" />
                  {isOutOfStock ? (
                    <span>Sản phẩm tạm hết hàng</span>
                  ) : reachedMaxStock ? (
                    <span>Đã đạt giới hạn tồn kho ({cartQuantity})</span>
                  ) : (
                    <span>
                      Thêm {effectiveQty} vào giỏ • {formatVND(product.price * effectiveQty)}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Related products */}
        {relatedProducts.length > 0 && (
          <div className="border-t border-[#ecebf0] bg-[#f7f7f9] px-5 py-5 sm:px-8">
            <p className="text-xs font-medium uppercase tracking-wider text-[#6f6d78]">
              Sản phẩm cùng dòng {product.category}
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {relatedProducts.slice(0, 3).map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectProduct(rel)}
                  className="flex items-center gap-3 rounded-[18px] bg-white p-2.5 text-left ring-1 ring-[#ecebf0] transition hover:ring-[#5e27f7]"
                >
                  <img
                    src={rel.imageUrl || FALLBACK_PRODUCT_IMAGE}
                    alt={rel.name}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.src !== FALLBACK_PRODUCT_IMAGE) {
                        img.src = FALLBACK_PRODUCT_IMAGE;
                      }
                    }}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-[#14121a]">{rel.name}</p>
                    <p className="mt-0.5 text-xs font-medium text-[#ff559d]">
                      {formatVND(rel.price)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
