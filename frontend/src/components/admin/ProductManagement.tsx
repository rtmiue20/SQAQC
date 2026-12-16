import React, { useEffect, useMemo, useState } from 'react';
import { Download, Package, Pencil, Plus, PlusCircle, Search, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { LOTUS_CATEGORIES, Product, ProductPayload } from '../../types';
import { FALLBACK_PRODUCT_IMAGE, formatVND } from '../../utils/format';
import { ConfirmModal } from '../ConfirmModal';
import { ProductFormModal } from './ProductFormModal';

interface ProductManagementProps {
  products: Product[];
  initialStockFilter?: 'ALL' | 'LOW';
  loading: boolean;
  onChanged: () => Promise<void> | void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

type StockFilter = 'ALL' | 'IN_STOCK' | 'LOW_ALERT' | 'LOW_STOCK' | 'OUT_OF_STOCK';

const ITEMS_PER_PAGE = 8;

export const ProductManagement: React.FC<ProductManagementProps> = ({
  products,
  initialStockFilter = 'ALL',
  loading,
  onChanged,
  notify,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [stockFilter, setStockFilter] = useState<StockFilter>(
    initialStockFilter === 'LOW' ? 'LOW_ALERT' : 'ALL'
  );
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [restockingId, setRestockingId] = useState<number | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setStockFilter(initialStockFilter === 'LOW' ? 'LOW_ALERT' : 'ALL');
    setPage(1);
  }, [initialStockFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (stockFilter === 'IN_STOCK' && p.stock < 5) return false;
      if (stockFilter === 'LOW_ALERT' && p.stock >= 5) return false;
      if (stockFilter === 'LOW_STOCK' && (p.stock <= 0 || p.stock >= 5)) return false;
      if (stockFilter === 'OUT_OF_STOCK' && p.stock !== 0) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, stockFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, safePage]);

  const handleQuickRestock = async (product: Product, delta = 10) => {
    setRestockingId(product.id);
    try {
      await api.updateAdminProduct(product.id, {
        name: product.name,
        category: product.category,
        price: product.price,
        stock: product.stock + delta,
        imageUrl: product.imageUrl,
        description: product.description,
      });
      await onChanged();
      notify('success', `Đã nhập thêm +${delta} cho ${product.name}`, `Tồn kho mới: ${product.stock + delta}`);
    } catch (err) {
      notify('error', 'Nhập kho thất bại', err instanceof Error ? err.message : '');
    } finally {
      setRestockingId(null);
    }
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      notify('info', 'Không có sản phẩm để xuất CSV');
      return;
    }
    const header = ['ID', 'TenSanPham', 'DanhMuc', 'GiaBan', 'TonKho'];
    const rows = filtered.map((p) => [
      p.id,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.category.replace(/"/g, '""')}"`,
      p.price,
      p.stock,
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'lotusshop-products.csv';
    link.click();
    URL.revokeObjectURL(link.href);
    notify('success', 'Đã xuất danh mục sản phẩm CSV');
  };

  const stockStats = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    for (const p of products) {
      if (p.stock === 0) outOfStock++;
      else if (p.stock < 5) lowStock++;
      else inStock++;
    }
    return { inStock, lowStock, outOfStock };
  }, [products]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setModalMode('edit');
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleSaveProduct = async (payload: ProductPayload) => {
    setSaving(true);
    try {
      if (modalMode === 'create') {
        const created = await api.createAdminProduct(payload);
        notify('success', 'Đã thêm sản phẩm mới', created.name);
      } else if (editingProduct) {
        const updated = await api.updateAdminProduct(editingProduct.id, payload);
        notify('success', 'Đã cập nhật sản phẩm', updated.name);
      }
      setModalOpen(false);
      await onChanged();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể lưu sản phẩm';
      notify('error', 'Lỗi thao tác', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteAdminProduct(deleteTarget.id);
      notify('success', 'Đã xóa sản phẩm', deleteTarget.name);
      setDeleteTarget(null);
      await onChanged();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể xóa sản phẩm';
      notify('error', 'Xóa thất bại', msg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* BLOCK 1: Filter & Action Bar */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-semibold text-[#14121a]">
              Danh mục Sản phẩm Sen &amp; Tồn kho
            </h2>
            <p className="mt-0.5 text-xs text-[#6f6d78]">
              {products.length} sản phẩm •{' '}
              <span className="font-medium text-[#0d7a4b]">{stockStats.inStock} còn hàng</span> •{' '}
              <span className="font-medium text-[#8a6100]">{stockStats.lowStock} sắp hết</span> •{' '}
              <span className="font-medium text-[#c81e68]">{stockStats.outOfStock} hết hàng</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs font-medium text-[#14121a] transition hover:border-[#5e27f7]"
            >
              <Download className="h-4 w-4" />
              <span>Xuất CSV</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#111827] px-4 py-2.5 text-xs font-medium text-white shadow-sm transition hover:bg-[#231f31] sm:text-sm"
            >
              <Plus className="h-4 w-4 text-[#ffce2b]" />
              <span>Thêm sản phẩm mới</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f6d78]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tên sản phẩm, mô tả..."
              className="w-full rounded-xl border border-gray-200 bg-[#f7f7f9] py-2.5 pl-10 pr-3.5 text-sm text-[#14121a] placeholder-[#9e9ca8] outline-none transition focus:border-[#5e27f7] focus:bg-white"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Lọc theo danh mục"
              className="w-full rounded-xl border border-gray-200 bg-[#f7f7f9] px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7] focus:bg-white"
            >
              <option value="ALL">Tất cả danh mục Sen</option>
              {LOTUS_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value as StockFilter);
                setPage(1);
              }}
              aria-label="Lọc theo trạng thái tồn kho"
              className="w-full rounded-xl border border-gray-200 bg-[#f7f7f9] px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7] focus:bg-white"
            >
              <option value="ALL">Tất cả trạng thái kho</option>
              <option value="IN_STOCK">Còn hàng (≥ 5)</option>
              <option value="LOW_ALERT">Cảnh báo kho (&lt; 5)</option>
              <option value="LOW_STOCK">Sắp hết (1–4)</option>
              <option value="OUT_OF_STOCK">Hết hàng (0)</option>
            </select>
          </div>
        </div>

        {filtered.length > ITEMS_PER_PAGE && (
          <div className="flex items-center justify-between border-t border-gray-200 bg-[#f7f7f9] px-5 py-3 text-xs text-[#6f6d78]">
            <span>
              Trang <strong className="text-[#14121a]">{safePage}</strong> / {totalPages} •{' '}
              {filtered.length} sản phẩm
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-gray-200 bg-white px-3 py-1 font-medium text-[#14121a] disabled:opacity-40"
              >
                Trước
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-gray-200 bg-white px-3 py-1 font-medium text-[#14121a] disabled:opacity-40"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </section>

      {/* BLOCK 2: Product Table */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-[#f7f7f9] text-[11px] font-semibold uppercase tracking-wider text-[#6f6d78]">
                <th className="px-5 py-3.5">Sản phẩm</th>
                <th className="px-4 py-3.5">Danh mục</th>
                <th className="px-4 py-3.5 text-right">Giá bán</th>
                <th className="px-4 py-3.5 text-center">Tồn kho</th>
                <th className="px-4 py-3.5 text-center">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                [1, 2, 3, 4].map((row) => (
                  <tr key={row}>
                    <td colSpan={6} className="px-5 py-3">
                      <div className="h-11 animate-pulse rounded-xl bg-[#f5f5f7]" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <Package className="mx-auto h-10 w-10 text-[#9e9ca8]" />
                    <p className="mt-2.5 text-sm font-medium text-[#14121a]">
                      Không tìm thấy sản phẩm nào phù hợp
                    </p>
                    <p className="mt-0.5 text-xs text-[#6f6d78]">
                      Thử thay đổi bộ lọc danh mục, trạng thái tồn kho hoặc từ khóa tìm kiếm.
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((product) => (
                  <tr key={product.id} className="transition hover:bg-[#f7f7f9]/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.imageUrl || FALLBACK_PRODUCT_IMAGE}
                          alt={product.name}
                          onError={(e) => {
                            if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                            }
                          }}
                          className="h-11 w-11 shrink-0 rounded-xl bg-[#f7f7f9] object-cover ring-1 ring-gray-200/80"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-[#14121a]">{product.name}</p>
                          <p className="text-xs text-[#8d8b96]">ID #{product.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex rounded-full bg-[#f3eeff] px-3 py-1 text-xs font-medium text-[#5e27f7]">
                        {product.category}
                      </span>
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3.5 text-right font-display font-semibold ${
                        product.price <= 0 ? 'text-[#c81e68]' : 'text-[#14121a]'
                      }`}
                    >
                      {formatVND(product.price)}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-semibold text-[#14121a]">
                      {product.stock}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">
                      {product.stock === 0 ? (
                        <span className="inline-flex rounded-full bg-[#ffeef5] px-2.5 py-0.5 text-xs font-medium text-[#c81e68] ring-1 ring-[#fbc7de]">
                          Hết hàng
                        </span>
                      ) : product.stock < 5 ? (
                        <span className="inline-flex rounded-full bg-[#fff8db] px-2.5 py-0.5 text-xs font-medium text-[#8a6100] ring-1 ring-[#f3dc84]">
                          Sắp hết
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-[#e9fbf2] px-2.5 py-0.5 text-xs font-medium text-[#0d7a4b] ring-1 ring-[#b5ebd0]">
                          Còn hàng
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {product.stock < 5 && (
                          <button
                            type="button"
                            disabled={restockingId === product.id}
                            onClick={() => void handleQuickRestock(product, 10)}
                            title="Nhập nhanh +10 sản phẩm vào kho"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#e9fbf2] px-2.5 py-1.5 text-xs font-semibold text-[#0d7a4b] transition hover:bg-[#0d7a4b] hover:text-white disabled:opacity-50"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span>+10</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#14121a] transition hover:border-[#5e27f7] hover:text-[#5e27f7]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#c81e68] transition hover:border-[#fbc7de] hover:bg-[#ffeef5]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > ITEMS_PER_PAGE && (
          <div className="flex items-center justify-between border-t border-gray-200 bg-[#f7f7f9] px-5 py-3 text-xs text-[#6f6d78]">
            <span>
              Trang <strong className="text-[#14121a]">{safePage}</strong> / {totalPages} •{' '}
              {filtered.length} sản phẩm
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-gray-200 bg-white px-3 py-1 font-medium text-[#14121a] disabled:opacity-40"
              >
                Trước
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-gray-200 bg-white px-3 py-1 font-medium text-[#14121a] disabled:opacity-40"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </section>

      <ProductFormModal
        open={modalOpen}
        mode={modalMode}
        initialProduct={editingProduct}
        submitting={saving}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveProduct}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Xóa sản phẩm "${deleteTarget?.name ?? ''}"?`}
        description="Sản phẩm sẽ bị xóa khỏi danh mục bán hàng trên cơ sở dữ liệu. Các đơn hàng lịch sử trước đó vẫn được giữ nguyên thông tin."
        confirmText="Xóa sản phẩm"
        cancelText="Hủy"
        variant="danger"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
