import { AdminTab, AmbassadorTab, CustomerTab, UserRole } from '../types';

export type RouteZone = 'root' | 'login' | 'customer' | 'ambassador' | 'admin' | 'unknown';

export interface ResolvedRoute {
  zone: RouteZone;
  customerTab: CustomerTab;
  ambassadorTab: AmbassadorTab;
  adminTab: AdminTab;
  rawPath: string;
  productId: number | null;
  refCode: string | null;
}

export interface RoleDisplayMeta {
  role: UserRole;
  badgeLabel: string;
  shortLabel: string;
  portalName: string;
  homeLabel: string;
  homePath: string;
}

export const ROLE_DISPLAY_META: Record<UserRole, RoleDisplayMeta> = {
  CUSTOMER: {
    role: 'CUSTOMER',
    badgeLabel: 'Cửa hàng • Khách hàng',
    shortLabel: 'Khách hàng',
    portalName: 'Khu vực Mua sắm & Đơn hàng cá nhân',
    homeLabel: 'Quay lại Cửa hàng',
    homePath: '/store',
  },
  AMBASSADOR: {
    role: 'AMBASSADOR',
    badgeLabel: 'Đại sứ B2A2C',
    shortLabel: 'Đại sứ',
    portalName: 'Portal Đại sứ Thương hiệu & B2A',
    homeLabel: 'Quay lại Portal Đại sứ',
    homePath: '/ambassador',
  },
  ADMIN: {
    role: 'ADMIN',
    badgeLabel: 'Quản trị hệ thống',
    shortLabel: 'Quản trị',
    portalName: 'Khu vực Quản trị Hệ thống',
    homeLabel: 'Quay lại Khu vực Quản trị',
    homePath: '/admin',
  },
};

export function getDefaultPathForRole(role: UserRole): string {
  return ROLE_DISPLAY_META[role].homePath;
}

export function getZoneForRole(role: UserRole): 'customer' | 'ambassador' | 'admin' {
  if (role === 'ADMIN') return 'admin';
  if (role === 'AMBASSADOR') return 'ambassador';
  return 'customer';
}

export function buildCustomerPath(tab: CustomerTab): string {
  switch (tab) {
    case 'store':
      return '/store';
    case 'products':
      return '/store/products';
    case 'ambassadors':
      return '/store/ambassadors';
    case 'ecosystem':
      return '/store/ecosystem';
    case 'b2a-impact':
      return '/store/b2a-impact';
    case 'gift-service':
      return '/store/gift-service';
    case 'lookup':
      return '/store/orders';
    case 'profile':
      return '/store/profile';
  }
}

export function buildAmbassadorPath(tab: AmbassadorTab): string {
  switch (tab) {
    case 'overview':
      return '/ambassador';
    case 'orders':
      return '/ambassador/orders';
    case 'ecosystem':
      return '/ambassador/ecosystem';
    case 'b2a-impact':
      return '/ambassador/b2a-impact';
    case 'curated':
      return '/ambassador/curated';
    case 'profile':
      return '/ambassador/profile';
  }
}

export function buildAdminPath(tab: AdminTab): string {
  switch (tab) {
    case 'dashboard':
      return '/admin';
    case 'products':
      return '/admin/products';
    case 'orders':
      return '/admin/orders';
    case 'vouchers':
      return '/admin/vouchers';
    case 'ambassadors':
      return '/admin/ambassadors';
    case 'users':
      return '/admin/users';
    case 'gift-requests':
      return '/admin/gift-requests';
    case 'profile':
      return '/admin/profile';
  }
}

const CUSTOMER_ONLY_SEGMENT_MAP: Record<string, CustomerTab> = {
  store: 'store',
  products: 'products',
  ambassadors: 'ambassadors',
  ecosystem: 'ecosystem',
  'b2a-impact': 'b2a-impact',
  b2a: 'b2a-impact',
  'gift-service': 'gift-service',
  lookup: 'lookup',
  orders: 'lookup',
  profile: 'profile',
  cart: 'products',
};

const AMBASSADOR_SEGMENT_MAP: Record<string, AmbassadorTab> = {
  overview: 'overview',
  orders: 'orders',
  gifts: 'overview',
  ecosystem: 'ecosystem',
  'b2a-impact': 'b2a-impact',
  b2a: 'b2a-impact',
  curated: 'curated',
  ambassadors: 'curated',
  profile: 'profile',
};

function parseAdminTab(sub: string): AdminTab {
  switch (sub) {
    case 'products':
      return 'products';
    case 'orders':
      return 'orders';
    case 'vouchers':
      return 'vouchers';
    case 'ambassadors':
      return 'ambassadors';
    case 'users':
      return 'users';
    case 'gift-requests':
    case 'gifts':
      return 'gift-requests';
    case 'profile':
      return 'profile';
    default:
      return 'dashboard';
  }
}

export function parseCurrentLocation(): ResolvedRoute {
  if (typeof window === 'undefined') {
    return {
      zone: 'root',
      customerTab: 'store',
      ambassadorTab: 'overview',
      adminTab: 'dashboard',
      rawPath: '/',
      productId: null,
      refCode: null,
    };
  }

  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const searchParams = new URLSearchParams(window.location.search);
  const rawProductId = searchParams.get('product');
  const parsedProductId = rawProductId && /^\d+$/.test(rawProductId) ? Number(rawProductId) : null;
  const rawRef = searchParams.get('ref')?.trim().toUpperCase() || null;

  const cleanHash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  const rawPath = window.location.hash ? `${pathname}${window.location.hash}` : `${pathname}${window.location.search}`;

  // 1. Explicit hash-based navigation support
  if (cleanHash && cleanHash !== 'top') {
    if (cleanHash === 'login' || cleanHash === 'register') {
      return {
        zone: 'login',
        customerTab: 'store',
        ambassadorTab: 'overview',
        adminTab: 'dashboard',
        rawPath,
        productId: null,
        refCode: rawRef,
      };
    }
    if (cleanHash === 'admin' || cleanHash.startsWith('admin/')) {
      const sub = cleanHash.split('/')[1] ?? '';
      return {
        zone: 'admin',
        customerTab: 'store',
        ambassadorTab: 'overview',
        adminTab: parseAdminTab(sub),
        rawPath,
        productId: null,
        refCode: rawRef,
      };
    }
    if (cleanHash === 'ambassador' || cleanHash.startsWith('ambassador/')) {
      const sub = cleanHash.split('/')[1] ?? '';
      const ambassadorTab = AMBASSADOR_SEGMENT_MAP[sub] ?? 'overview';
      return {
        zone: 'ambassador',
        customerTab: 'store',
        ambassadorTab,
        adminTab: 'dashboard',
        rawPath,
        productId: null,
        refCode: rawRef,
      };
    }
    if (cleanHash in CUSTOMER_ONLY_SEGMENT_MAP) {
      return {
        zone: 'customer',
        customerTab: CUSTOMER_ONLY_SEGMENT_MAP[cleanHash],
        ambassadorTab: 'overview',
        adminTab: 'dashboard',
        rawPath,
        productId: parsedProductId,
        refCode: rawRef,
      };
    }
  }

  const lowerPath = pathname.toLowerCase();

  // 2. Pathname-based routing
  if (lowerPath === '/') {
    return {
      zone: 'root',
      customerTab: 'store',
      ambassadorTab: 'overview',
      adminTab: 'dashboard',
      rawPath,
      productId: parsedProductId,
      refCode: rawRef,
    };
  }

  if (lowerPath === '/login' || lowerPath === '/register') {
    return {
      zone: 'login',
      customerTab: 'store',
      ambassadorTab: 'overview',
      adminTab: 'dashboard',
      rawPath,
      productId: null,
      refCode: rawRef,
    };
  }

  if (lowerPath === '/admin' || lowerPath.startsWith('/admin/')) {
    const sub = lowerPath.slice('/admin'.length).replace(/^\/+/, '');
    return {
      zone: 'admin',
      customerTab: 'store',
      ambassadorTab: 'overview',
      adminTab: parseAdminTab(sub),
      rawPath,
      productId: null,
      refCode: rawRef,
    };
  }

  if (lowerPath === '/ambassador' || lowerPath.startsWith('/ambassador/')) {
    const sub = lowerPath.slice('/ambassador'.length).replace(/^\/+/, '');
    const ambassadorTab = AMBASSADOR_SEGMENT_MAP[sub] ?? 'overview';
    return {
      zone: 'ambassador',
      customerTab: 'store',
      ambassadorTab,
      adminTab: 'dashboard',
      rawPath,
      productId: null,
      refCode: rawRef,
    };
  }

  // Public customer storefront B2A showcase routes
  if (
    lowerPath === '/ecosystem' ||
    lowerPath === '/b2a-impact' ||
    lowerPath === '/b2a' ||
    lowerPath === '/ambassadors'
  ) {
    const seg = lowerPath.replace(/^\/+/, '');
    return {
      zone: 'customer',
      customerTab: CUSTOMER_ONLY_SEGMENT_MAP[seg] ?? 'store',
      ambassadorTab: 'overview',
      adminTab: 'dashboard',
      rawPath,
      productId: parsedProductId,
      refCode: rawRef,
    };
  }

  if (
    lowerPath === '/store' ||
    lowerPath.startsWith('/store/') ||
    lowerPath === '/customer' ||
    lowerPath.startsWith('/customer/')
  ) {
    const parts = lowerPath.split('/').filter(Boolean);
    const sub = parts[1] ?? 'store';
    const customerTab = CUSTOMER_ONLY_SEGMENT_MAP[sub] ?? 'store';
    return {
      zone: 'customer',
      customerTab,
      ambassadorTab: 'overview',
      adminTab: 'dashboard',
      rawPath,
      productId: parsedProductId,
      refCode: rawRef,
    };
  }

  const topSegment = lowerPath.replace(/^\/+/, '');
  if (topSegment in CUSTOMER_ONLY_SEGMENT_MAP) {
    return {
      zone: 'customer',
      customerTab: CUSTOMER_ONLY_SEGMENT_MAP[topSegment],
      ambassadorTab: 'overview',
      adminTab: 'dashboard',
      rawPath,
      productId: parsedProductId,
      refCode: rawRef,
    };
  }

  return {
    zone: 'unknown',
    customerTab: 'store',
    ambassadorTab: 'overview',
    adminTab: 'dashboard',
    rawPath,
    productId: null,
    refCode: rawRef,
  };
}

export function getZoneLabel(zone: RouteZone): string {
  switch (zone) {
    case 'customer':
      return 'Khu vực Cửa hàng & Mua sắm (Customers)';
    case 'ambassador':
      return 'Portal Đại sứ & Hệ sinh thái B2A (Ambassadors)';
    case 'admin':
      return 'Khu vực Quản trị Hệ thống (Admin)';
    default:
      return 'Đường dẫn này';
  }
}
