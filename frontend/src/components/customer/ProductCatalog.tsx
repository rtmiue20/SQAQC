import React from 'react';
import { ArrowUpDown, Award, PackageSearch, Search, X } from 'lucide-react';
import { Ambassador, CartItem, LOTUS_CATEGORIES, Product, SortOption } from '../../types';
import { resolveAmbassadorAvatar } from '../../data/b2aPagesContent';
import { DEFAULT_PARTNER_DISCOUNT_CAP, formatVND } from '../../utils/format';
import { ProductCard } from './ProductCard';

const CATEGORIES = ['Tất cả', ...LOTUS_CATEGORIES] as const;

interface ProductCatalogProps {
  products: Product[];
  loading: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  category: string;
  onCategoryChange: (cat: string) => void;
  sort: SortOption;
  onSortChange: (sort: SortOption) => void;
  cartItems: CartItem[];
  onAddToCart: (product: Product) => void;
  onInspectProduct?: (product: Product) => void;
  selectedAmbassador?: Ambassador | null;
  onlyAmbassadorCurated?: boolean;
  onToggleAmbassadorCurated?: (only: boolean) => void;
  onClearAmbassador?: () => void;
}

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products,
  loading,
  search,
  onSearchChange,
  category,
  onCategoryChange,
  sort,
  onSortChange,
  cartItems,
  onAddToCart,
  onInspectProduct,
  selectedAmbassador,
  onlyAmbassadorCurated = false,
  onToggleAmbassadorCurated,
  onClearAmbassador,
}) => {
  const cartQuantityMap = new Map(cartItems.map((i) => [i.productId, i.quantity]));

  const filteredProducts = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const curatedSet = new Set(selectedAmbassador?.curatedProductIds ?? []);
    const list = products.filter((p) => {
      const catMatch = category === 'Tất cả' || p.category.toLowerCase() === category.toLowerCase();
      const searchMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q);
      const ambMatch =
        !onlyAmbassadorCurated || !selectedAmbassador || curatedSet.has(p.id);
      return catMatch && searchMatch && ambMatch;
    });

    if (sort === 'price_asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sort === 'price_desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sort === 'stock_desc') {
      return [...list].sort((a, b) => b.stock - a.stock);
    }
    return list;
  }, [products, search, category, sort, selectedAmbassador, onlyAmbassadorCurated]);

  return (
    <section
      id="product-catalog"
      className="scroll-mt-24 space-y-6 rounded-[28px] bg-[#f7f7f9] p-5 sm:p-8"
    >
      {/* Active Ambassador Banner */}
      {selectedAmbassador && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-white p-4 shadow-sm ring-1 ring-[#fbc7de]">
          <div className="flex items-center gap-3.5">
            <img
              src={resolveAmbassadorAvatar(selectedAmbassador)}
              alt={selectedAmbassador.name}
              className="h-12 w-12 rounded-2xl object-cover ring-2 ring-[#ff6bab]"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ff6bab] px-2.5 py-0.5 text-[11px] font-medium text-white">
                  <Award className="h-3 w-3" />
                  Đang mua qua Đại sứ {selectedAmbassador.code}
                </span>
                <span className="text-xs font-medium text-[#5e27f7]">
                  Ưu đãi đối tác -{selectedAmbassador.partnerDiscountRate}% (tối đa{' '}
                  {formatVND(selectedAmbassador.partnerDiscountCap ?? DEFAULT_PARTNER_DISCOUNT_CAP)})
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-[#14121a]">{selectedAmbassador.name}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onToggleAmbassadorCurated && (
              <button
                type="button"
                onClick={() => onToggleAmbassadorCurated(!onlyAmbassadorCurated)}
                className={`rounded-[12px] px-3.5 py-2 text-xs font-medium transition ${
                  onlyAmbassadorCurated
                    ? 'bg-[#5e27f7] text-white shadow-sm'
                    : 'border border-[#e2e1e8] bg-[#f7f7f9] text-[#14121a] hover:border-[#5e27f7]'
                }`}
              >
                {onlyAmbassadorCurated
                  ? `Đang lọc ${selectedAmbassador.curatedProductIds.length} SP Đại sứ chọn`
                  : 'Chỉ xem SP Đại sứ tuyển chọn'}
              </button>
            )}
            {onClearAmbassador && (
              <button
                type="button"
                onClick={onClearAmbassador}
                className="rounded-[12px] border border-[#e2e1e8] bg-white px-3 py-2 text-xs font-medium text-[#6f6d78] hover:text-[#14121a]"
              >
                Bỏ chọn Đại sứ
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-[#5e27f7] shadow-sm">
            Dữ liệu trực tiếp từ Cơ sở dữ liệu
          </span>
          <h2 className="mt-2.5 font-display text-[clamp(24px,3vw,36px)] font-light tracking-[-1.2px] text-[#14121a]">
            Bộ Sưu Tập Sen &amp; Thiên Nhiên Tuyển Chọn
          </h2>
          <p className="mt-1 text-xs text-[#6f6d78] sm:text-[13.5px]">
            Hiển thị <strong className="font-medium text-[#14121a]">{filteredProducts.length}</strong> /{' '}
            {products.length} sản phẩm Sen chính hãng
          </p>
        </div>

        {/* Search & Sort controls */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-[230px] sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f6d78]" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm trà sen, tinh dầu, hộp quà..."
              className="w-full rounded-[14px] border border-[#e2e1e8] bg-white py-2.5 pl-10 pr-9 text-sm text-[#14121a] outline-none transition placeholder:text-[#9e9ca8] focus:border-[#5e27f7]"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6f6d78] hover:bg-[#f5f5f7] hover:text-[#14121a]"
                aria-label="Xóa từ khóa tìm kiếm"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="relative">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f6d78]" />
            <select
              value={sort}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label="Sắp xếp theo giá"
              className="w-full appearance-none rounded-[14px] border border-[#e2e1e8] bg-white py-2.5 pl-9 pr-8 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7] sm:w-auto"
            >
              <option value="default">Sắp xếp: Mặc định</option>
              <option value="price_asc">Giá: Thấp đến Cao</option>
              <option value="price_desc">Giá: Cao đến Thấp</option>
              <option value="stock_desc">Tồn kho nhiều nhất</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Pills (Wollo / Outcrowd Outline Pill Tabs) */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              className={`rounded-full px-4 py-2 text-xs font-medium transition sm:text-[13px] ${
                active
                  ? 'bg-[#0d0b14] text-white shadow-sm'
                  : 'border border-[#23202c]/20 bg-white text-[#14121a] hover:border-[#5e27f7] hover:text-[#5e27f7]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-[22px] bg-white p-4">
              <div className="h-44 rounded-[16px] bg-[#f5f5f7]" />
              <div className="mt-4 h-4 w-3/4 rounded bg-[#f5f5f7]" />
              <div className="mt-2 h-3 w-1/2 rounded bg-[#f5f5f7]" />
              <div className="mt-6 h-10 rounded-[12px] bg-[#f5f5f7]" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-[#d8d6e2] bg-white px-6 py-14 text-center">
          <PackageSearch className="h-11 w-11 text-[#9e9ca8]" />
          <h3 className="mt-3 text-base font-medium text-[#14121a]">
            Không tìm thấy sản phẩm Sen phù hợp
          </h3>
          <p className="mt-1 text-sm text-[#6f6d78]">
            Hãy thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục thiên nhiên khác.
          </p>
          {(search || category !== 'Tất cả' || onlyAmbassadorCurated) && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onCategoryChange('Tất cả');
                onToggleAmbassadorCurated?.(false);
              }}
              className="btn-violet mt-4 !py-2 !px-4 !text-xs"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              cartQuantity={cartQuantityMap.get(product.id) ?? 0}
              activeAmbassador={selectedAmbassador}
              isCuratedByAmbassador={
                selectedAmbassador?.curatedProductIds.includes(product.id) ?? false
              }
              onAddToCart={onAddToCart}
              onInspectProduct={onInspectProduct}
            />
          ))}
        </div>
      )}
    </section>
  );
};
