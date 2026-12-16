import React from 'react';
import { Award, Eye, PackageCheck, Plus, ShoppingBag } from 'lucide-react';
import { Ambassador, Product } from '../../types';
import {
  computeEffectiveProductPrice,
  FALLBACK_PRODUCT_IMAGE,
  formatVND,
} from '../../utils/format';

interface ProductCardProps {
  product: Product;
  cartQuantity: number;
  activeAmbassador?: Ambassador | null;
  isCuratedByAmbassador?: boolean;
  onAddToCart: (product: Product) => void;
  onInspectProduct?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  cartQuantity,
  activeAmbassador = null,
  isCuratedByAmbassador = false,
  onAddToCart,
  onInspectProduct,
}) => {
  const isOutOfStock = product.stock <= 0;
  const reachedMaxStock = !isOutOfStock && cartQuantity >= product.stock;
  const discountedPrice = activeAmbassador
    ? computeEffectiveProductPrice(product.price, activeAmbassador.partnerDiscountRate)
    : product.price;
  const hasPartnerPreview = Boolean(activeAmbassador && discountedPrice < product.price);

  return (
    <article className="group flex flex-col overflow-hidden rounded-[22px] bg-white p-3.5 shadow-[0_4px_20px_rgba(20,18,26,0.03)] ring-1 ring-[#ecebf0] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(20,18,26,0.08)] hover:ring-[#5e27f7]/35">
      {/* Image */}
      <button
        type="button"
        onClick={() => onInspectProduct?.(product)}
        disabled={!onInspectProduct}
        aria-label={`Xem chi tiết ${product.name}`}
        className={`relative aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-[#f7f7f9] text-left ${
          onInspectProduct ? 'cursor-pointer' : 'cursor-default'
        }`}
      >
        <img
          src={product.imageUrl || FALLBACK_PRODUCT_IMAGE}
          alt={product.name}
          loading="lazy"
          onError={(e) => {
            const img = e.currentTarget;
            if (img.src !== FALLBACK_PRODUCT_IMAGE) {
              img.src = FALLBACK_PRODUCT_IMAGE;
            }
          }}
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            isOutOfStock ? 'grayscale opacity-70' : ''
          }`}
        />

        {/* Top badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-medium text-[#5e27f7] shadow-sm backdrop-blur-sm">
            {product.category}
          </span>
          {isCuratedByAmbassador && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ff6bab] px-2.5 py-0.5 text-[10.5px] font-medium text-white shadow-sm">
              <Award className="h-3 w-3" />
              Đại sứ khuyên dùng
            </span>
          )}
        </div>

        <div className="pointer-events-none absolute right-2.5 top-2.5">
          {isOutOfStock ? (
            <span className="inline-flex items-center rounded-full bg-[#0d0b14] px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wide text-white shadow-sm">
              Hết hàng
            </span>
          ) : product.stock < 5 ? (
            <span className="inline-flex items-center rounded-full bg-[#ffce2b] px-2.5 py-1 text-[11px] font-semibold text-[#14121a] shadow-sm">
              Chỉ còn {product.stock}
            </span>
          ) : null}
        </div>
      </button>

      {/* Content */}
      <div className="flex flex-1 flex-col px-1 pt-3.5">
        <button
          type="button"
          onClick={() => onInspectProduct?.(product)}
          disabled={!onInspectProduct}
          className={`text-left ${onInspectProduct ? 'cursor-pointer' : 'cursor-default'}`}
        >
          <h3
            className={`line-clamp-2 text-[15px] font-medium leading-snug text-[#14121a] ${
              onInspectProduct ? 'transition hover:text-[#5e27f7]' : ''
            }`}
          >
            {product.name}
          </h3>
        </button>

        {product.description && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6f6d78]">
            {product.description}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="font-display text-[19px] font-medium tracking-tight text-[#ff559d]">
                {formatVND(discountedPrice)}
              </span>
              {hasPartnerPreview && (
                <span className="ml-1.5 text-xs text-[#9e9ca8] line-through">
                  {formatVND(product.price)}
                </span>
              )}
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#6f6d78]">
              <PackageCheck className="h-3.5 w-3.5 text-[#5e27f7]" />
              <span>Kho: {product.stock}</span>
            </span>
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            {onInspectProduct && (
              <button
                type="button"
                onClick={() => onInspectProduct(product)}
                aria-label={`Xem chi tiết ${product.name}`}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#ecebf0] bg-[#f7f7f9] text-[#14121a] transition hover:border-[#5e27f7] hover:bg-white hover:text-[#5e27f7]"
              >
                <Eye className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              disabled={isOutOfStock || reachedMaxStock}
              onClick={() => onAddToCart(product)}
              className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-[12px] px-3.5 text-xs font-medium transition sm:text-[13px] ${
                isOutOfStock
                  ? 'cursor-not-allowed bg-[#f5f5f7] text-[#9b99a6]'
                  : reachedMaxStock
                  ? 'cursor-not-allowed bg-[#fff8db] text-[#8a6100] ring-1 ring-[#f3dc84]'
                  : 'bg-[#0d0b14] text-white hover:bg-[#5e27f7] active:scale-[0.98]'
              }`}
            >
              {isOutOfStock ? (
                <span>Tạm hết hàng</span>
              ) : reachedMaxStock ? (
                <span>Tối đa kho ({cartQuantity})</span>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Thêm vào giỏ</span>
                  {cartQuantity > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ffce2b] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#14121a]">
                      <Plus className="h-2.5 w-2.5" />
                      {cartQuantity}
                    </span>
                  )}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
