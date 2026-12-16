export type AppRole = 'customer' | 'ambassador' | 'admin';

export type CustomerTab =
    | 'store'
    | 'products'
    | 'ecosystem'
    | 'b2a-impact'
    | 'ambassadors'
    | 'gift-service'
    | 'lookup'
    | 'profile';
export type AmbassadorTab = 'overview' | 'orders' | 'ecosystem' | 'b2a-impact' | 'curated' | 'profile';
export type AdminTab =
    | 'dashboard'
    | 'products'
    | 'orders'
    | 'vouchers'
    | 'ambassadors'
    | 'users'
    | 'gift-requests'
    | 'profile';

export type ProductCategory =
    | 'Trà & Dưỡng sinh'
    | 'Chăm sóc & Hương trị liệu'
    | 'Thiết kế & Quà tặng Sen';

export const LOTUS_CATEGORIES: ProductCategory[] = [
    'Trà & Dưỡng sinh',
    'Chăm sóc & Hương trị liệu',
    'Thiết kế & Quà tặng Sen',
];

export type SortOption = 'default' | 'price_asc' | 'price_desc' | 'stock_desc';

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';

export type GiftRequestStatus = 'NEW' | 'QUOTED' | 'COMPLETED' | 'CANCELLED';

export interface Product {
    id: number;
    name: string;
    category: string;
    price: number;
    stock: number;
    imageUrl: string;
    description: string;
    createdAt: string;
    updatedAt: string;
}

export interface ProductPayload {
    name: string;
    category: string;
    price: number;
    stock: number;
    imageUrl: string;
    description: string;
}

export interface Voucher {
    id: number;
    code: string;
    discountType: 'PERCENT' | 'FIXED';
    discountValue: number;
    maxDiscount: number;
    minOrderAmount: number;
    description: string;
    active: boolean;
}

export interface VoucherValidateResponse {
    valid: boolean;
    code: string;
    discountAmount: number;
    finalTotal: number;
    description: string;
    message: string;
}

export interface Ambassador {
    id: number;
    code: string;
    name: string;
    segment: string;
    phone: string;
    email: string;
    bio: string;
    avatarUrl: string;
    commissionRate: number;
    partnerDiscountRate: number;
    partnerDiscountCap?: number;
    curatedProductIds: number[];
    active: boolean;
}

export interface UpdateAmbassadorProfilePayload {
    name: string;
    segment: string;
    phone: string;
    email: string;
    bio: string;
    avatarUrl?: string;
    curatedProductIds?: number[];
}

export interface B2AAnalytics {
    totalAmbassadors: number;
    activeAmbassadors: number;
    totalProducts: number;
    totalStock: number;
    totalOrders: number;
    b2aOrders: number;
    b2aOrderSharePercent: number;
    completedB2aRevenue: number;
    totalEarnedCommission: number;
    totalPendingCommission: number;
    totalGiftRequests: number;
    totalGiftBudget: number;
    totalGiftCommission: number;
    totalPendingGiftCommission?: number;
    minCommissionRate: number;
    maxCommissionRate: number;
    partnerDiscountRate: number;
    partnerDiscountCap?: number;
    serviceCommissionRate?: number;
    statusBreakdown: {
        completedOrders: number;
        shippingOrders: number;
        pendingOrders: number;
        cancelledOrders: number;
        completedGifts: number;
        quotedGifts: number;
        newGifts: number;
        cancelledGifts: number;
    };
    categoryDemands: {
        category: string;
        productCount: number;
        totalStock: number;
        unitsSold: number;
        revenue: number;
        sharePercent: number;
    }[];
    ambassadorPerformances: {
        code: string;
        name: string;
        segment: string;
        avatarUrl: string;
        commissionRate: number;
        partnerDiscountRate: number;
        curatedProductCount: number;
        totalOrders: number;
        completedOrders: number;
        pendingOrders: number;
        cancelledOrders: number;
        completedRevenue: number;
        earnedCommission: number;
        pendingCommission: number;
        giftRequestCount: number;
        giftCommission: number;
        tier: string;
    }[];
    dailySeries: {
        dateKey: string;
        dateLabel: string;
        revenue: number;
        b2aRevenue: number;
        orderCount: number;
        b2aOrderCount: number;
    }[];
    topProducts: {
        id: number;
        name: string;
        category: string;
        price: number;
        stock: number;
        unitsSold: number;
    }[];
}

export interface GiftSetRequest {
    id: number;
    requestCode: string;
    requesterName: string;
    requesterPhone: string;
    organizationName: string;
    occasion: string;
    quantity: number;
    budgetPerSet: number;
    estimatedTotal: number;
    customEngraving: string;
    ambassadorCode: string | null;
    estimatedCommission: number;
    status: GiftRequestStatus;
    statusLabel: string;
    notes: string;
    ownerUsername?: string | null;
    createdAt: string;
}

export interface CreateGiftSetRequestPayload {
    requesterName: string;
    requesterPhone: string;
    organizationName?: string;
    occasion: string;
    quantity: number;
    budgetPerSet: number;
    customEngraving?: string;
    ambassadorCode?: string | null;
    notes?: string;
}

export interface AmbassadorDashboard {
    ambassador: Ambassador;
    totalReferredOrders: number;
    completedOrdersCount: number;
    pendingOrdersCount: number;
    cancelledOrdersCount: number;
    referredGrossSubtotal: number;
    completedNetRevenue: number;
    earnedCommission: number;
    pendingCommission: number;
    giftServiceCommission: number;
    pendingGiftCommission?: number;
    totalPayoutEligible: number;
    tier: string;
    referredOrders: Order[];
    referredGiftRequests: GiftSetRequest[];
}

export interface CartItem {
    productId: number;
    name: string;
    category: string;
    price: number;
    stock: number;
    imageUrl: string;
    quantity: number;
}

export interface OrderItem {
    id: number;
    productId: number | null;
    productName: string;
    productCategory: string;
    productImageUrl: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
}

export interface Order {
    id: number;
    orderCode: string;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    status: OrderStatus;
    statusLabel: string;
    subtotal: number;
    voucherCode: string | null;
    discountAmount: number;
    finalTotal: number;
    ambassadorCode: string | null;
    ambassadorName: string | null;
    commissionAmount: number;
    ownerUsername?: string | null;
    createdAt: string;
    updatedAt: string;
    items: OrderItem[];
}

export interface CreateOrderPayload {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    voucherCode?: string | null;
    ambassadorCode?: string | null;
    items: { productId: number; quantity: number }[];
}

export interface DailyRevenuePoint {
    date: string;
    label: string;
    completedRevenue: number;
    totalOrderValue: number;
    orderCount: number;
}

export interface CategoryRevenuePoint {
    category: string;
    revenue: number;
    unitsSold: number;
}

export interface DashboardSummary {
    totalCompletedRevenue: number;
    totalOrders: number;
    lowStockCount: number;
    averageOrderValue: number;
    totalProducts: number;
    totalUsers: number;
    totalCustomers: number;
    totalAmbassadors: number;
    activeAmbassadors: number;
    totalGiftRequests: number;
    totalVouchers?: number;
    activeVouchers?: number;
    seedResetEnabled?: boolean;
    lowStockProducts: Product[];
    statusCounts: Record<OrderStatus, number>;
    dailyRevenue: DailyRevenuePoint[];
    categoryRevenue: CategoryRevenuePoint[];
}

export type UserRole = 'CUSTOMER' | 'AMBASSADOR' | 'ADMIN';

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  role: UserRole;
  phone: string | null;
  email?: string | null;
  defaultAddress?: string | null;
  avatarUrl?: string | null;
  ambassadorCode: string | null;
}

export interface AdminUser {
  id: number;
  username: string;
  fullName: string;
  role: UserRole;
  phone: string | null;
  email?: string | null;
  defaultAddress?: string | null;
  avatarUrl?: string | null;
  ambassadorCode: string | null;
  active: boolean;
  createdAt: string;
}

export interface AdminAmbassador {
  id: number;
  code: string;
  name: string;
  segment: string;
  phone: string;
  email: string;
  bio: string | null;
  avatarUrl: string | null;
  commissionRate: number;
  partnerDiscountRate: number;
  curatedProductIds?: number[];
  active: boolean;
  createdAt: string;
  totalReferredOrders: number;
  completedOrdersCount: number;
  pendingOrdersCount: number;
  cancelledOrdersCount: number;
  completedNetRevenue: number;
  earnedCommission: number;
  pendingCommission: number;
  giftServiceCommission: number;
  pendingGiftCommission?: number;
  totalPayoutEligible: number;
  giftRequestsCount: number;
  tier: string;
}

export interface RegisterPayload {
  username: string;
  password: string;
  fullName: string;
  phone: string;
  email?: string;
}

export interface UpdateUserProfilePayload {
  fullName: string;
  phone: string;
  email?: string;
  defaultAddress?: string;
  avatarUrl?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface AdminVoucherPayload {
  code: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  maxDiscount: number;
  minOrderAmount: number;
  description: string;
  active: boolean;
}

export interface AdminCreateAmbassadorPayload {
  code: string;
  name: string;
  segment: string;
  phone: string;
  email: string;
  bio?: string;
  avatarUrl?: string;
  commissionRate: number;
  partnerDiscountRate: number;
  curatedProductIds?: number[];
  createAccount?: boolean;
  username?: string;
  password?: string;
}

export interface AdminUpdateAmbassadorPayload {
  name: string;
  segment: string;
  phone: string;
  email: string;
  bio?: string;
  avatarUrl?: string;
  commissionRate: number;
  partnerDiscountRate: number;
  curatedProductIds?: number[];
  active: boolean;
}

export interface AdminCreateUserPayload {
  username: string;
  password: string;
  fullName: string;
  phone: string;
  email?: string;
  role: UserRole;
  ambassadorCode?: string | null;
}

export interface UpdateGiftRequestStatusPayload {
  status: GiftRequestStatus;
  notes?: string;
  budgetPerSet?: number;
  ambassadorCode?: string | null;
}

export interface SeedResetResponse {
  reset: boolean;
  message: string;
  productsCount: number;
  vouchersCount: number;
  ordersCount: number;
  ambassadorsCount: number;
  giftRequestsCount: number;
}

export interface AuthTokenResponse {
  token: string;
  user: AuthUser;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface ToastMessage {
    id: string;
    type: 'success' | 'error' | 'info' | 'warning';
    title: string;
    description?: string;
}
