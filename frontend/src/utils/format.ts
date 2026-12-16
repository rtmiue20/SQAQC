import { GiftRequestStatus, OrderStatus } from '../types';

export function formatVND(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) {
    return '0 ₫';
  }
  const sign = num < 0 ? '-' : '';
  const absRounded = Math.round(Math.abs(num));
  return `${sign}${absRounded.toLocaleString('vi-VN')} ₫`;
}

export const DEFAULT_PARTNER_DISCOUNT_CAP = 50000;
export const DEFAULT_GIFT_COMMISSION_RATE = 8;

export function computeAmbassadorDiscount(
  subtotal: number,
  partnerDiscountRate: number,
  cap = DEFAULT_PARTNER_DISCOUNT_CAP
): number {
  if (!Number.isFinite(subtotal) || subtotal <= 0 || partnerDiscountRate <= 0) {
    return 0;
  }
  const raw = Math.round((subtotal * partnerDiscountRate) / 100);
  const effectiveCap = cap > 0 ? cap : DEFAULT_PARTNER_DISCOUNT_CAP;
  return Math.min(subtotal, Math.min(raw, effectiveCap));
}

export function computeEffectiveProductPrice(
  price: number,
  partnerDiscountRate: number,
  cap = DEFAULT_PARTNER_DISCOUNT_CAP
): number {
  const discount = computeAmbassadorDiscount(price, partnerDiscountRate, cap);
  return Math.max(0, price - discount);
}

export function computeEstimatedCommission(
  netAmount: number,
  commissionRate: number
): number {
  if (!Number.isFinite(netAmount) || netAmount <= 0 || commissionRate <= 0) {
    return 0;
  }
  return Math.round((netAmount * commissionRate) / 100);
}

export function buildReferralLink(code: string, target: 'ambassadors' | 'products' = 'ambassadors'): string {
  const path = target === 'products' ? '/store/products' : '/store/ambassadors';
  const query = `?ref=${encodeURIComponent(code)}`;
  if (typeof window === 'undefined') {
    return `${path}${query}`;
  }
  return `${window.location.origin}${path}${query}`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  PENDING: {
    label: 'Chờ xác nhận',
    badgeClass: 'bg-[#fff8db] text-[#8a6100] ring-1 ring-inset ring-[#f3dc84]',
    dotClass: 'bg-[#f5b400]',
  },
  CONFIRMED: {
    label: 'Đã xác nhận',
    badgeClass: 'bg-[#e8f4ff] text-[#0b5cad] ring-1 ring-inset ring-[#b8dcff]',
    dotClass: 'bg-[#1d7dfa]',
  },
  SHIPPING: {
    label: 'Đang giao hàng',
    badgeClass: 'bg-[#eef0ff] text-[#4535c8] ring-1 ring-inset ring-[#cdd2fd]',
    dotClass: 'bg-[#5e27f7]',
  },
  COMPLETED: {
    label: 'Hoàn thành',
    badgeClass: 'bg-[#e9fbf2] text-[#0d7a4b] ring-1 ring-inset ring-[#b5ebd0]',
    dotClass: 'bg-[#12a163]',
  },
  CANCELLED: {
    label: 'Đã hủy',
    badgeClass: 'bg-[#ffeef5] text-[#c81e68] ring-1 ring-inset ring-[#fbc7de]',
    dotClass: 'bg-[#ff559d]',
  },
};

export const GIFT_STATUS_META: Record<
  GiftRequestStatus,
  { label: string; badgeClass: string }
> = {
  NEW: {
    label: 'Mới tiếp nhận',
    badgeClass: 'bg-[#fff8db] text-[#8a6100] ring-1 ring-inset ring-[#f3dc84]',
  },
  QUOTED: {
    label: 'Đã báo giá & Demo',
    badgeClass: 'bg-[#eef0ff] text-[#4535c8] ring-1 ring-inset ring-[#cdd2fd]',
  },
  COMPLETED: {
    label: 'Hoàn thành bàn giao',
    badgeClass: 'bg-[#e9fbf2] text-[#0d7a4b] ring-1 ring-inset ring-[#b5ebd0]',
  },
  CANCELLED: {
    label: 'Đã hủy',
    badgeClass: 'bg-[#ffeef5] text-[#c81e68] ring-1 ring-inset ring-[#fbc7de]',
  },
};

export const FALLBACK_PRODUCT_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">` +
      `<defs>` +
      `<radialGradient id="g" cx="30%" cy="25%" r="75%">` +
      `<stop offset="0%" stop-color="#f3eeff"/>` +
      `<stop offset="60%" stop-color="#fde8f2"/>` +
      `<stop offset="100%" stop-color="#eceaf6"/>` +
      `</radialGradient>` +
      `</defs>` +
      `<rect width="600" height="600" fill="url(#g)"/>` +
      `<circle cx="300" cy="275" r="112" fill="#ffffff" opacity="0.85"/>` +
      `<path d="M300 175c28 38 42 78 30 118-20-12-40-12-60 0-12-40 2-80 30-118z" fill="#5e27f7" opacity="0.85"/>` +
      `<path d="M235 230c35 12 62 40 65 78-28 5-55-5-76-28-6-18-2-36 11-50z" fill="#ff6bab" opacity="0.88"/>` +
      `<path d="M365 230c-35 12-62 40-65 78 28 5 55-5 76-28 6-18 2-36-11-50z" fill="#ff6bab" opacity="0.88"/>` +
      `<text x="300" y="438" text-anchor="middle" font-family="Outfit, sans-serif" font-size="24" font-weight="600" letter-spacing="-0.5" fill="#14121a">lotus shop</text>` +
      `</svg>`
  );
