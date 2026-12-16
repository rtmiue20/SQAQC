import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { LOTUS_CATEGORIES, Product, ProductPayload } from '../../types';

interface ProductFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialProduct: Product | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: ProductPayload) => Promise<void>;
}

const CATEGORIES = [...LOTUS_CATEGORIES];

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  open,
  mode,
  initialProduct,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(LOTUS_CATEGORIES[0]);
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialProduct) {
      setName(initialProduct.name);
      setCategory(initialProduct.category);
      setPrice(String(initialProduct.price));
      setStock(String(initialProduct.stock));
      setImageUrl(initialProduct.imageUrl);
      setDescription(initialProduct.description ?? '');
    } else {
      setName('');
      setCategory(LOTUS_CATEGORIES[0]);
      setPrice('');
      setStock('10');
      setImageUrl('');
      setDescription('');
    }
    setErrors({});
  }, [open, mode, initialProduct]);

  if (!open) return null;

  const validate = (): { valid: boolean; parsedPrice: number; parsedStock: number } => {
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) {
      nextErrors.name = 'Vui lòng nhập tên sản phẩm';
    }
    if (!category.trim()) {
      nextErrors.category = 'Vui lòng chọn danh mục';
    }

    const parsedPrice = Number(price);
    if (price.trim() === '' || Number.isNaN(parsedPrice)) {
      nextErrors.price = 'Vui lòng nhập giá bán hợp lệ';
    } else if (parsedPrice <= 0) {
      // [FIX SQA-BUG-01] Reject zero or negative price in BOTH create and edit modes
      nextErrors.price = 'Giá bán sản phẩm phải lớn hơn 0';
    }

    const parsedStock = Number(stock);
    if (stock.trim() === '' || Number.isNaN(parsedStock) || !Number.isInteger(parsedStock)) {
      nextErrors.stock = 'Số lượng tồn kho phải là số nguyên';
    } else if (parsedStock < 0) {
      nextErrors.stock = 'Số lượng tồn kho không được âm';
    }

    setErrors(nextErrors);
    return {
      valid: Object.keys(nextErrors).length === 0,
      parsedPrice,
      parsedStock,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { valid, parsedPrice, parsedStock } = validate();
    if (!valid) return;

    await onSubmit({
      name: name.trim(),
      category: category.trim(),
      price: parsedPrice,
      stock: parsedStock,
      imageUrl: imageUrl.trim(),
      description: description.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#100d1c]/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'create' ? 'Thêm sản phẩm Sen mới' : 'Chỉnh sửa sản phẩm'}
        className="w-full max-w-lg rounded-[28px] bg-white shadow-[0_28px_80px_rgba(0,0,0,0.24)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#ecebf0] px-6 py-4">
          <div>
            <h3 className="font-display text-lg font-medium text-[#14121a]">
              {mode === 'create' ? 'Thêm sản phẩm Sen mới' : 'Chỉnh sửa sản phẩm'}
            </h3>
            <p className="text-xs text-[#6f6d78]">
              {mode === 'create'
                ? 'Nhập thông tin chi tiết để đưa sản phẩm lên cửa hàng.'
                : `Cập nhật thông tin cho #${initialProduct?.id}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng biểu mẫu sản phẩm"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f5f7] text-[#14121a] transition hover:bg-[#0d0b14] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6" noValidate>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a3745]">
              Tên sản phẩm <span className="text-[#ff559d]">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Trà Sen Bách Diệp Tây Hồ"
              className={`w-full rounded-[13px] border px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition ${errors.name
                  ? 'border-[#ff559d]'
                  : 'border-[#e2e1e8] focus:border-[#5e27f7]'
                }`}
            />
            {errors.name && <p className="mt-1 text-xs text-[#c81e68]">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                Danh mục <span className="text-[#ff559d]">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-[13px] border border-[#e2e1e8] bg-white px-3 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                Giá bán (VNĐ) <span className="text-[#ff559d]">*</span>
              </label>
              <input
                type="number"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="450000"
                className={`w-full rounded-[13px] border px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition ${errors.price
                    ? 'border-[#ff559d]'
                    : 'border-[#e2e1e8] focus:border-[#5e27f7]'
                  }`}
              />
              {errors.price && <p className="mt-1 text-xs text-[#c81e68]">{errors.price}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                Tồn kho <span className="text-[#ff559d]">*</span>
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="10"
                className={`w-full rounded-[13px] border px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition ${errors.stock
                    ? 'border-[#ff559d]'
                    : 'border-[#e2e1e8] focus:border-[#5e27f7]'
                  }`}
              />
              {errors.stock && <p className="mt-1 text-xs text-[#c81e68]">{errors.stock}</p>}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a3745]">
              URL hình ảnh (Unsplash)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Để trống sẽ dùng ảnh minh họa Lotus mặc định"
              className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a3745]">Mô tả ngắn</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nguồn gốc, hương vị, quy cách đóng gói..."
              className="w-full resize-none rounded-[13px] border border-[#e2e1e8] px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#ecebf0] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="btn-outline-pill !py-2 !px-4 !text-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#111827] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#231f31] disabled:opacity-60"
            >
              {submitting
                ? 'Đang lưu...'
                : mode === 'create'
                  ? 'Lưu sản phẩm'
                  : 'Cập nhật'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
