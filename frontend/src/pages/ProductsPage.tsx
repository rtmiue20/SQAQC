import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Award,
  CheckCircle2,
  Eye,
  Flower2,
  Gift,
  LayoutGrid,
  Leaf,
  List,
  Orbit,
  PackageCheck,
  PackageSearch,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { ProductCard } from '../components/customer/ProductCard';
import { resolveAmbassadorAvatar } from '../data/b2aPagesContent';
import {
  Ambassador,
  CartItem,
  CustomerTab,
  LOTUS_CATEGORIES,
  Product,
  SortOption,
  Voucher,
} from '../types';
import { FALLBACK_PRODUCT_IMAGE, formatVND } from '../utils/format';

const CATEGORIES = ['Tất cả', ...LOTUS_CATEGORIES] as const;

interface ProductsPageProps {
  products: Product[];
  vouchers: Voucher[];
  loading: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  category: string;
  onCategoryChange: (cat: string) => void;
  sort: SortOption;
  onSortChange: (sort: SortOption) => void;
  cartItems: CartItem[];
  onAddToCart: (product: Product, quantity?: number) => void;
  onInspectProduct?: (product: Product) => void;
  onOpenCart?: () => void;
  selectedAmbassador: Ambassador | null;
  onlyAmbassadorCurated: boolean;
  onToggleAmbassadorCurated: (only: boolean) => void;
  onClearAmbassador: () => void;
  onNavigateTab: (tab: CustomerTab) => void;
  notify?: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

const SHELF_GRADIENTS = [
  'linear-gradient(145deg, #fb842b, #f26a12)',
  'linear-gradient(145deg, #ff76b3, #f9579f)',
  'linear-gradient(145deg, #6733fb, #4d19e3)',
];

export const ProductsPage: React.FC<ProductsPageProps> = ({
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
  onlyAmbassadorCurated,
  onToggleAmbassadorCurated,
  onClearAmbassador,
  onNavigateTab,
  notify,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [priceRange, setPriceRange] = useState<'all' | 'under_500k' | '500k_1m' | 'over_1m'>('all');
  const [spotlightId, setSpotlightId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const effectiveSort = sort;

  const cartQuantityMap = useMemo(
    () => new Map(cartItems.map((item) => [item.productId, item.quantity])),
    [cartItems]
  );

  const inStockCount = useMemo(
    () => products.filter((p) => p.stock > 0).length,
    [products]
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  const spotlightCandidates = useMemo(() => {
    if (products.length === 0) return [];
    const inStock = products.filter((p) => p.stock > 0);
    return (inStock.length > 0 ? inStock : products).slice(0, 4);
  }, [products]);

  useEffect(() => {
    if (spotlightCandidates.length === 0) {
      setSpotlightId(null);
      return;
    }
    if (!spotlightCandidates.some((p) => p.id === spotlightId)) {
      setSpotlightId(spotlightCandidates[0].id);
    }
  }, [spotlightCandidates, spotlightId]);

  const activeSpotlight = useMemo(
    () => spotlightCandidates.find((p) => p.id === spotlightId) ?? spotlightCandidates[0] ?? null,
    [spotlightCandidates, spotlightId]
  );

  const filteredProducts = useMemo(() => {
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
      const stockMatch = !onlyInStock || p.stock > 0;
      const priceMatch =
        priceRange === 'all' ||
        (priceRange === 'under_500k' && p.price < 500000) ||
        (priceRange === '500k_1m' && p.price >= 500000 && p.price <= 1000000) ||
        (priceRange === 'over_1m' && p.price > 1000000);
      return catMatch && searchMatch && ambMatch && stockMatch && priceMatch;
    });

    if (effectiveSort === 'price_asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (effectiveSort === 'price_desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (effectiveSort === 'stock_desc') {
      return [...list].sort((a, b) => b.stock - a.stock);
    }
    return list;
  }, [
    products,
    search,
    category,
    effectiveSort,
    selectedAmbassador,
    onlyAmbassadorCurated,
    onlyInStock,
    priceRange,
  ]);

  useEffect(() => {
    setPage(1);
  }, [search, category, sort, onlyInStock, priceRange, onlyAmbassadorCurated]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const paginatedProducts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, page]);

  const categorySummaries = useMemo(() => {
    const names = Array.from(
      new Set([...LOTUS_CATEGORIES, ...products.map((p) => p.category)])
    );
    return names.map((catName, idx) => {
      const items = products.filter((p) => p.category === catName);
      const prices = items.map((p) => p.price);
      const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
      const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
      const available = items.filter((p) => p.stock > 0).length;
      const totalStock = items.reduce((sum, p) => sum + p.stock, 0);
      return {
        stepIndex: String(idx + 1).padStart(2, '0'),
        category: catName,
        count: items.length,
        available,
        totalStock,
        minPrice,
        maxPrice,
        previewImage: items[0]?.imageUrl || FALLBACK_PRODUCT_IMAGE,
      };
    });
  }, [products]);

  const inspectProduct = (product: Product) => {
    onInspectProduct?.(product);
  };

  const scrollToGallery = () => {
    const el = document.getElementById('products-gallery');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSortSelect = (value: SortOption) => {
    onSortChange(value);
  };

  const handleResetFilters = () => {
    onSearchChange('');
    onCategoryChange('Tất cả');
    setOnlyInStock(false);
    setPriceRange('all');
    onSortChange('default');
    onToggleAmbassadorCurated(false);
    setPage(1);
    notify?.('info', 'Đã đặt lại bộ lọc', 'Hiển thị toàn bộ sản phẩm hiện có.');
  };

  const hasActiveFilters =
    Boolean(search) ||
    category !== 'Tất cả' ||
    onlyInStock ||
    priceRange !== 'all' ||
    onlyAmbassadorCurated ||
    effectiveSort !== 'default';

  return (
    <div className="space-y-12 py-2">
      {/* 1. Outcrowd Split Spotlight Hero */}
      <section className="rounded-[28px] bg-[#f7f7f9] p-6 sm:p-8 lg:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          {/* Left Editorial Pitch */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-[#5e27f7] shadow-sm">
              <Flower2 className="h-3.5 w-3.5 text-[#ff559d]" />
              <span>Cửa hàng Sen &amp; Thiên nhiên • Thuần Tự Nhiên</span>
            </div>

            <h1 className="mt-4 font-display text-[clamp(32px,4.5vw,56px)] font-light leading-[1.12] tracking-[-1.8px] text-[#14121a]">
              Tinh Hoa Sen Việt
              <br />
              Cho Nhịp Sống Thanh Lành
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#6f6d78] sm:text-[15px]">
              Khám phá trọn vẹn các dòng trà ướp bông sen, hương trị liệu tự nhiên và hộp quà thủ
              công đóng gói xanh. Xem hồ sơ hương vị chi tiết và thêm trực tiếp vào giỏ hàng theo
              biên tồn kho thực tế.
            </p>

            {/* Wollo Stat Pills */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffce2b] px-3.5 py-1.5 text-xs font-medium text-[#14121a]">
                <Sparkles className="h-3.5 w-3.5" />
                {products.length} sản phẩm tuyển chọn
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff6bab] px-3.5 py-1.5 text-xs font-medium text-white">
                <PackageCheck className="h-3.5 w-3.5" />
                {inStockCount} sẵn sàng giao
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-[#14121a] ring-1 ring-[#ecebf0]">
                <Leaf className="h-3.5 w-3.5 text-[#5e27f7]" />
                {LOTUS_CATEGORIES.length} dòng sản phẩm
              </span>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button type="button" onClick={scrollToGallery} className="btn-violet">
                <span>Xem toàn bộ sản phẩm</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('ecosystem')}
                className="btn-outline-pill"
              >
                <Orbit className="h-4 w-4 text-[#5e27f7]" />
                <span>Hệ sinh thái Sen</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('gift-service')}
                className="btn-outline-pill"
              >
                <Gift className="h-4 w-4 text-[#ff559d]" />
                <span>Đặt Set Quà</span>
              </button>
            </div>
          </div>

          {/* Right Interactive Spotlight Card */}
          <div className="lg:col-span-5">
            {loading ? (
              <div className="h-[340px] animate-pulse rounded-[24px] bg-white p-5" />
            ) : activeSpotlight ? (
              <div className="rounded-[24px] bg-white p-4 shadow-[0_12px_36px_rgba(20,18,26,0.06)] ring-1 ring-[#ecebf0]">
                <button
                  type="button"
                  onClick={() => inspectProduct(activeSpotlight)}
                  className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-[18px] bg-[#f7f7f9] text-left"
                >
                  <img
                    src={activeSpotlight.imageUrl || FALLBACK_PRODUCT_IMAGE}
                    alt={activeSpotlight.name}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.src !== FALLBACK_PRODUCT_IMAGE) {
                        img.src = FALLBACK_PRODUCT_IMAGE;
                      }
                    }}
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <div className="absolute left-3 top-3">
                    <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-medium text-[#5e27f7] shadow-sm">
                      {activeSpotlight.category}
                    </span>
                  </div>
                  <div className="absolute bottom-3 right-3 rounded-full bg-[#0d0b14]/90 px-3.5 py-1.5 font-display text-sm font-medium text-white backdrop-blur-sm">
                    {formatVND(activeSpotlight.price)}
                  </div>
                </button>

                <div className="mt-3.5 px-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5e27f7]">
                    Tiêu điểm hôm nay
                  </p>
                  <button
                    type="button"
                    onClick={() => inspectProduct(activeSpotlight)}
                    className="mt-0.5 text-left"
                  >
                    <h2 className="line-clamp-1 font-display text-lg font-medium text-[#14121a] transition hover:text-[#5e27f7]">
                      {activeSpotlight.name}
                    </h2>
                  </button>
                  {activeSpotlight.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6f6d78]">
                      {activeSpotlight.description}
                    </p>
                  )}

                  {/* Real Product Metadata & Stock Pills */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#f7f7f9] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#5e27f7] ring-1 ring-[#ecebf0]">
                      SP-{String(activeSpotlight.id).padStart(3, '0')}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/70">
                      Còn {activeSpotlight.stock} sản phẩm
                    </span>
                    {(cartQuantityMap.get(activeSpotlight.id) ?? 0) > 0 && (
                      <span className="rounded-full bg-[#ffeef5] px-2.5 py-0.5 text-[11px] font-medium text-[#d42672]">
                        Trong giỏ: {cartQuantityMap.get(activeSpotlight.id)}
                      </span>
                    )}
                  </div>

                  <div className="mt-3.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => inspectProduct(activeSpotlight)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[12px] border border-[#e2e1e8] bg-[#f7f7f9] px-3 py-2 text-xs font-medium text-[#14121a] transition hover:border-[#5e27f7] hover:bg-white hover:text-[#5e27f7]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Xem chi tiết</span>
                    </button>
                    <button
                      type="button"
                      disabled={
                        activeSpotlight.stock <= 0 ||
                        (cartQuantityMap.get(activeSpotlight.id) ?? 0) >= activeSpotlight.stock
                      }
                      onClick={() => onAddToCart(activeSpotlight, 1)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-[#0d0b14] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#5e27f7] disabled:cursor-not-allowed disabled:bg-[#f5f5f7] disabled:text-[#9e9ca8]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{activeSpotlight.stock <= 0 ? 'Hết hàng' : 'Thêm vào giỏ'}</span>
                    </button>
                  </div>
                </div>

                {spotlightCandidates.length > 1 && (
                  <div className="mt-3 flex items-center gap-2 border-t border-[#ecebf0] pt-3">
                    {spotlightCandidates.map((candidate) => {
                      const active = candidate.id === activeSpotlight.id;
                      return (
                        <button
                          key={candidate.id}
                          type="button"
                          onClick={() => setSpotlightId(candidate.id)}
                          aria-label={`Chọn tiêu điểm ${candidate.name}`}
                          className={`flex min-w-0 flex-1 items-center gap-2 rounded-[12px] p-1.5 text-left ring-1 transition ${
                            active
                              ? 'bg-[#f3eeff] ring-[#5e27f7]'
                              : 'bg-[#f7f7f9] ring-transparent hover:bg-white hover:ring-[#e2e1e8]'
                          }`}
                        >
                          <img
                            src={candidate.imageUrl || FALLBACK_PRODUCT_IMAGE}
                            alt={candidate.name}
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (img.src !== FALLBACK_PRODUCT_IMAGE) {
                                img.src = FALLBACK_PRODUCT_IMAGE;
                              }
                            }}
                            className="h-8 w-8 shrink-0 rounded-lg object-cover"
                          />
                          <span className="hidden truncate text-[11px] font-medium text-[#14121a] sm:block">
                            {candidate.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-[260px] flex-col items-center justify-center rounded-[24px] border border-dashed border-[#d8d6e2] bg-white p-6 text-center">
                <Flower2 className="h-10 w-10 text-[#5e27f7]/60" />
                <p className="mt-3 text-sm font-medium text-[#14121a]">
                  Danh mục sản phẩm đang chờ cập nhật
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Active Ambassador Context Strip */}
      {selectedAmbassador && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-[#ffeef5] p-4 ring-1 ring-[#fbc7de]">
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
                  Ưu đãi đối tác -{selectedAmbassador.partnerDiscountRate}% tự động áp dụng trong Giỏ hàng
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-[#14121a]">{selectedAmbassador.name}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleAmbassadorCurated(!onlyAmbassadorCurated)}
              className={`rounded-[12px] px-3.5 py-2 text-xs font-medium transition ${
                onlyAmbassadorCurated
                  ? 'bg-[#5e27f7] text-white'
                  : 'bg-white text-[#14121a] ring-1 ring-[#e2e1e8] hover:ring-[#5e27f7]'
              }`}
            >
              {onlyAmbassadorCurated
                ? `Đang lọc ${selectedAmbassador.curatedProductIds.length} SP Đại sứ chọn`
                : 'Chỉ xem SP Đại sứ tuyển chọn'}
            </button>
            <button
              type="button"
              onClick={onClearAmbassador}
              className="rounded-[12px] bg-white px-3 py-2 text-xs font-medium text-[#6f6d78] ring-1 ring-[#e2e1e8] hover:text-[#14121a]"
            >
              Bỏ chọn Đại sứ
            </button>
          </div>
        </div>
      )}

      {/* 3. Filter & Toolbar Panel */}
      <section id="products-gallery" className="scroll-mt-36 space-y-6">
        <div className="rounded-[26px] bg-[#f7f7f9] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-display text-2xl font-light tracking-[-0.8px] text-[#14121a] sm:text-3xl">
                Danh Mục Sản Phẩm Sen
              </h2>
              <p className="mt-0.5 text-xs text-[#6f6d78] sm:text-sm">
                Hiển thị {filteredProducts.length} / {products.length} sản phẩm
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1 sm:w-64 sm:flex-initial">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f6d78]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Tìm tên sản phẩm, hương vị..."
                  className="w-full rounded-[13px] border border-[#e2e1e8] bg-white py-2 pl-10 pr-8 text-sm text-[#14121a] outline-none transition placeholder:text-[#9e9ca8] focus:border-[#5e27f7]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6f6d78] hover:bg-[#f5f5f7]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="relative">
                <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f6d78]" />
                <select
                  value={effectiveSort}
                  onChange={(e) => handleSortSelect(e.target.value as SortOption)}
                  aria-label="Sắp xếp sản phẩm"
                  className="appearance-none rounded-[13px] border border-[#e2e1e8] bg-white py-2 pl-9 pr-8 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
                >
                  <option value="default">Mặc định</option>
                  <option value="price_asc">Giá: Thấp đến Cao</option>
                  <option value="price_desc">Giá: Cao đến Thấp</option>
                  <option value="stock_desc">Tồn kho nhiều nhất</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setOnlyInStock((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-[13px] px-3.5 py-2 text-xs font-medium transition sm:text-sm ${
                  onlyInStock
                    ? 'bg-[#0d0b14] text-white'
                    : 'border border-[#e2e1e8] bg-white text-[#14121a] hover:border-[#5e27f7]'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Còn hàng</span>
              </button>

              <div className="inline-flex items-center rounded-[13px] bg-white p-1 ring-1 ring-[#e2e1e8]">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Hiển thị dạng lưới"
                  className={`rounded-[9px] p-1.5 transition ${
                    viewMode === 'grid'
                      ? 'bg-[#0d0b14] text-white'
                      : 'text-[#6f6d78] hover:text-[#14121a]'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="Hiển thị dạng danh sách"
                  className={`rounded-[9px] p-1.5 transition ${
                    viewMode === 'list'
                      ? 'bg-[#0d0b14] text-white'
                      : 'text-[#6f6d78] hover:text-[#14121a]'
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Category Pill Bar with Real Dynamic Counts */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#ecebf0] pt-4">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              const count = cat === 'Tất cả' ? products.length : categoryCounts.get(cat) ?? 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onCategoryChange(cat)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition sm:text-[13px] ${
                    active
                      ? 'bg-[#0d0b14] text-white shadow-sm'
                      : 'border border-[#e2e1e8] bg-white text-[#14121a] hover:border-[#5e27f7] hover:text-[#5e27f7]'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      active ? 'bg-[#ffce2b] text-[#14121a]' : 'bg-[#f5f5f7] text-[#6f6d78]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Price Range Filter Pills */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#6f6d78]">Khoảng giá:</span>
            {(
              [
                { id: 'all', label: 'Mọi mức giá' },
                { id: 'under_500k', label: 'Dưới 500K' },
                { id: '500k_1m', label: '500K – 1 Triệu' },
                { id: 'over_1m', label: 'Trên 1 Triệu' },
              ] as const
            ).map((range) => {
              const active = priceRange === range.id;
              return (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => setPriceRange(range.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-[#5e27f7] text-white shadow-sm'
                      : 'border border-[#e2e1e8] bg-white text-[#6f6d78] hover:border-[#5e27f7] hover:text-[#14121a]'
                  }`}
                >
                  {range.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Product Gallery */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-80 animate-pulse rounded-[22px] bg-[#f7f7f9] p-4" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-[#d8d6e2] bg-[#f7f7f9] px-6 py-14 text-center">
            <PackageSearch className="h-12 w-12 text-[#9e9ca8]" />
            <h3 className="mt-3 text-lg font-medium text-[#14121a]">
              Không tìm thấy sản phẩm Sen phù hợp
            </h3>
            <p className="mt-1 max-w-md text-sm text-[#6f6d78]">
              Thử thay đổi từ khóa tìm kiếm, tắt bộ lọc tồn kho hoặc chuyển sang danh mục khác.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="btn-violet mt-4 !py-2 !px-4 !text-xs"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {paginatedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                cartQuantity={cartQuantityMap.get(product.id) ?? 0}
                activeAmbassador={selectedAmbassador}
                isCuratedByAmbassador={
                  selectedAmbassador?.curatedProductIds.includes(product.id) ?? false
                }
                onAddToCart={(p) => onAddToCart(p, 1)}
                onInspectProduct={(p) => inspectProduct(p)}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {paginatedProducts.map((product) => {
              const cartQty = cartQuantityMap.get(product.id) ?? 0;
              const isOutOfStock = product.stock <= 0;
              const reachedMaxStock = !isOutOfStock && cartQty >= product.stock;
              const isCurated =
                selectedAmbassador?.curatedProductIds.includes(product.id) ?? false;

              return (
                <article
                  key={product.id}
                  className="flex flex-col gap-5 rounded-[24px] bg-white p-4 ring-1 ring-[#ecebf0] transition hover:ring-[#5e27f7] sm:flex-row sm:items-center sm:p-5"
                >
                  <button
                    type="button"
                    onClick={() => inspectProduct(product)}
                    className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[18px] bg-[#f7f7f9] sm:w-52"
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
                      className={`h-full w-full object-cover transition duration-500 hover:scale-105 ${
                        isOutOfStock ? 'grayscale opacity-75' : ''
                      }`}
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#f3eeff] px-3 py-1 text-xs font-medium text-[#5e27f7]">
                        {product.category}
                      </span>
                      <span className="rounded-full bg-[#f7f7f9] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#6f6d78]">
                        SP-{String(product.id).padStart(3, '0')}
                      </span>
                      {isCurated && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ff6bab] px-2.5 py-0.5 text-[11px] font-medium text-white">
                          <Award className="h-3 w-3" />
                          Đại sứ khuyên dùng
                        </span>
                      )}
                      {isOutOfStock ? (
                        <span className="rounded-full bg-[#0d0b14] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          Hết hàng
                        </span>
                      ) : (
                        <span className="text-xs text-[#6f6d78]">Tồn kho: {product.stock}</span>
                      )}
                    </div>

                    <h3
                      onClick={() => inspectProduct(product)}
                      className="mt-2 cursor-pointer font-display text-lg font-medium text-[#14121a] transition hover:text-[#5e27f7] sm:text-xl"
                    >
                      {product.name}
                    </h3>

                    {product.description && (
                      <p className="mt-1.5 text-sm leading-relaxed text-[#6f6d78]">
                        {product.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-row items-center justify-between gap-3 border-t border-[#ecebf0] pt-4 sm:w-52 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="text-xs text-[#6f6d78]">Giá bán</p>
                      <p className="font-display text-xl font-medium text-[#ff559d]">
                        {formatVND(product.price)}
                      </p>
                    </div>

                    <div className="flex w-full max-w-[230px] flex-col gap-2 sm:max-w-none">
                      <button
                        type="button"
                        disabled={isOutOfStock || reachedMaxStock}
                        onClick={() => onAddToCart(product, 1)}
                        className={`flex w-full items-center justify-center gap-1.5 rounded-[12px] px-4 py-2.5 text-xs font-medium transition ${
                          isOutOfStock
                            ? 'cursor-not-allowed bg-[#f5f5f7] text-[#9e9ca8]'
                            : reachedMaxStock
                            ? 'cursor-not-allowed bg-[#fff8db] text-[#8a6100]'
                            : 'bg-[#0d0b14] text-white hover:bg-[#5e27f7]'
                        }`}
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        <span>
                          {isOutOfStock
                            ? 'Tạm hết hàng'
                            : reachedMaxStock
                            ? `Đạt giới hạn (${cartQty})`
                            : cartQty > 0
                            ? `Thêm vào giỏ (+${cartQty})`
                            : 'Thêm vào giỏ'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => inspectProduct(product)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-[12px] border border-[#e2e1e8] bg-white px-4 py-2 text-xs font-medium text-[#14121a] transition hover:border-[#5e27f7] hover:text-[#5e27f7]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Xem chi tiết</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between rounded-[20px] bg-[#f7f7f9] px-4 py-3 text-xs">
            <span className="text-[#6f6d78]">
              Trang <strong className="text-[#14121a]">{page}</strong> / {totalPages} (
              {filteredProducts.length} sản phẩm)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#e2e1e8] bg-white px-3 py-1.5 font-medium text-[#14121a] transition hover:border-[#5e27f7] disabled:opacity-40"
              >
                Trước
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-[#e2e1e8] bg-white px-3 py-1.5 font-medium text-[#14121a] transition hover:border-[#5e27f7] disabled:opacity-40"
              >
                Tiếp
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 5. Live API Category Shelf Cards (Zero Hardcode) */}
      <section className="space-y-6">
        <div className="text-center">
          <h2 className="font-display text-[clamp(26px,3.6vw,44px)] font-light tracking-[-1.4px] text-[#14121a]">
            Danh Mục Sản Phẩm Theo Dòng
          </h2>
          <p className="mt-1.5 text-sm text-[#6f6d78]">
            Tổng hợp số lượng, mức giá và tồn kho trực tiếp từ dữ liệu cửa hàng
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {categorySummaries.map((item, idx) => (
            <article
              key={item.category}
              className="flex flex-col justify-between rounded-[28px] bg-[#f7f7f9] p-5 transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgba(20,18,26,0.08)]"
            >
              <div className="flex items-center gap-3.5 px-1 pb-4 pt-1">
                <img
                  src={item.previewImage}
                  alt={item.category}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.src !== FALLBACK_PRODUCT_IMAGE) {
                      img.src = FALLBACK_PRODUCT_IMAGE;
                    }
                  }}
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-[#ecebf0]"
                />
                <div className="min-w-0">
                  <span className="text-xs font-medium text-[#6f6d78]">
                    {item.available}/{item.count} sản phẩm còn hàng
                  </span>
                  <h3 className="mt-0.5 truncate text-base font-semibold text-[#14121a]">
                    {item.category}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-[#5e27f7]">
                    {item.count > 0
                      ? item.minPrice === item.maxPrice
                        ? formatVND(item.minPrice)
                        : `${formatVND(item.minPrice)} – ${formatVND(item.maxPrice)}`
                      : 'Chưa có sản phẩm'}
                  </p>
                </div>
              </div>

              <div
                style={{ background: SHELF_GRADIENTS[idx % SHELF_GRADIENTS.length] }}
                className="flex min-h-[168px] flex-col justify-between rounded-[22px] p-5 text-white"
              >
                <div className="flex items-start justify-between">
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs backdrop-blur-sm">
                    Tổng tồn kho: {item.totalStock}
                  </span>
                  <span className="font-display text-5xl font-light leading-none tracking-[-2px]">
                    {item.stepIndex}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onCategoryChange(item.category);
                    scrollToGallery();
                    notify?.(
                      'info',
                      `Đang lọc: ${item.category}`,
                      `Hiển thị ${item.count} sản phẩm thuộc danh mục này.`
                    );
                  }}
                  className="mt-5 flex w-full items-center justify-between rounded-[13px] bg-white px-4 py-2.5 text-xs font-medium text-[#14121a] transition hover:bg-[#0d0b14] hover:text-white"
                >
                  <span>Lọc danh mục ({item.count} SP)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
