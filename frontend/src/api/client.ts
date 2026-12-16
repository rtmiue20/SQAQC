import {
  AdminAmbassador,
  AdminCreateAmbassadorPayload,
  AdminCreateUserPayload,
  AdminUpdateAmbassadorPayload,
  AdminUser,
  AdminVoucherPayload,
  Ambassador,
  AmbassadorDashboard,
  AuthTokenResponse,
  AuthUser,
  B2AAnalytics,
  ChangePasswordPayload,
  CreateGiftSetRequestPayload,
  CreateOrderPayload,
  DashboardSummary,
  GiftRequestStatus,
  GiftSetRequest,
  LoginPayload,
  Order,
  OrderStatus,
  Product,
  ProductPayload,
  RegisterPayload,
  SeedResetResponse,
  SortOption,
  UpdateAmbassadorProfilePayload,
  UpdateGiftRequestStatusPayload,
  UpdateUserProfilePayload,
  UserRole,
  Voucher,
  VoucherValidateResponse,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';
export const AUTH_TOKEN_KEY = 'lotus_shop_jwt_v2';
export const AUTH_USER_KEY = 'lotus_shop_user_v2';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) ?? sessionStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
      sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      sessionStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (
      parsed &&
      typeof parsed.username === 'string' &&
      (parsed.role === 'CUSTOMER' || parsed.role === 'AMBASSADOR' || parsed.role === 'ADMIN')
    ) {
      return parsed as AuthUser;
    }
    return null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: AuthUser | null): void {
  try {
    if (user) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(AUTH_USER_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
  });

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errObj = (data ?? {}) as {
      message?: string;
      fieldErrors?: Record<string, string>;
    };
    throw new ApiError(
      errObj.message || `Yêu cầu thất bại (HTTP ${response.status})`,
      response.status,
      errObj.fieldErrors
    );
  }

  return data as T;
}

export const api = {
  login(payload: LoginPayload): Promise<AuthTokenResponse> {
    return request<AuthTokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  register(payload: RegisterPayload): Promise<AuthTokenResponse> {
    return request<AuthTokenResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(): Promise<AuthUser> {
    return request<AuthUser>('/auth/me');
  },

  updateProfile(payload: UpdateUserProfilePayload): Promise<AuthUser> {
    return request<AuthUser>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  changePassword(payload: ChangePasswordPayload): Promise<{ updated: boolean; message: string }> {
    return request<{ updated: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getProducts(params?: { search?: string; category?: string; sort?: SortOption }): Promise<Product[]> {
    const sp = new URLSearchParams();
    if (params?.search) sp.set('search', params.search);
    if (params?.category && params.category !== 'Tất cả') sp.set('category', params.category);
    if (params?.sort && params.sort !== 'default') sp.set('sort', params.sort);
    const qs = sp.toString();
    return request<Product[]>(`/products${qs ? `?${qs}` : ''}`);
  },

  getVouchers(): Promise<Voucher[]> {
    return request<Voucher[]>('/vouchers');
  },

  validateVoucher(code: string, subtotal: number): Promise<VoucherValidateResponse> {
    return request<VoucherValidateResponse>('/vouchers/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    });
  },

  getAmbassadors(): Promise<Ambassador[]> {
    return request<Ambassador[]>('/ambassadors');
  },

  getB2AAnalytics(): Promise<B2AAnalytics> {
    return request<B2AAnalytics>('/ambassadors/analytics');
  },

  getAmbassadorDashboard(code: string): Promise<AmbassadorDashboard> {
    return request<AmbassadorDashboard>(`/ambassadors/${encodeURIComponent(code)}/dashboard`);
  },

  updateAmbassadorProfile(
    code: string,
    payload: UpdateAmbassadorProfilePayload
  ): Promise<Ambassador> {
    return request<Ambassador>(`/ambassadors/${encodeURIComponent(code)}/profile`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  getMyGiftRequests(): Promise<GiftSetRequest[]> {
    return request<GiftSetRequest[]>('/gift-requests/my');
  },

  lookupGiftRequests(phone: string, requestCode?: string): Promise<GiftSetRequest[]> {
    const sp = new URLSearchParams({ phone });
    if (requestCode?.trim()) sp.set('requestCode', requestCode.trim());
    return request<GiftSetRequest[]>(`/gift-requests/lookup?${sp.toString()}`);
  },

  createGiftRequest(payload: CreateGiftSetRequestPayload): Promise<GiftSetRequest> {
    return request<GiftSetRequest>('/gift-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  customerCancelGiftRequest(id: number): Promise<GiftSetRequest> {
    return request<GiftSetRequest>(`/gift-requests/${id}/customer-cancel`, {
      method: 'POST',
    });
  },

  getMyOrders(): Promise<Order[]> {
    return request<Order[]>('/orders/my');
  },

  lookupOrders(phone: string, orderCode?: string): Promise<Order[]> {
    const sp = new URLSearchParams({ phone });
    if (orderCode?.trim()) sp.set('orderCode', orderCode.trim());
    return request<Order[]>(`/orders/lookup?${sp.toString()}`);
  },

  createOrder(payload: CreateOrderPayload): Promise<Order> {
    return request<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  customerCancelOrder(id: number): Promise<Order> {
    return request<Order>(`/orders/${id}/customer-cancel`, {
      method: 'POST',
    });
  },

  resetSeedData(): Promise<SeedResetResponse> {
    return request<SeedResetResponse>('/seed/reset', {
      method: 'POST',
    });
  },

  getAdminDashboard(): Promise<DashboardSummary> {
    return request<DashboardSummary>('/admin/dashboard');
  },

  getAdminProducts(params?: {
    search?: string;
    category?: string;
    stockStatus?: string;
    sort?: SortOption;
  }): Promise<Product[]> {
    const sp = new URLSearchParams();
    if (params?.search?.trim()) sp.set('search', params.search.trim());
    if (params?.category && params.category !== 'ALL' && params.category !== 'Tất cả') {
      sp.set('category', params.category);
    }
    if (params?.stockStatus && params.stockStatus !== 'ALL') {
      sp.set('stockStatus', params.stockStatus);
    }
    if (params?.sort && params.sort !== 'default') sp.set('sort', params.sort);
    const qs = sp.toString();
    return request<Product[]>(`/admin/products${qs ? `?${qs}` : ''}`);
  },

  createAdminProduct(payload: ProductPayload): Promise<Product> {
    return request<Product>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAdminProduct(id: number, payload: ProductPayload): Promise<Product> {
    return request<Product>(`/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteAdminProduct(id: number): Promise<{ deleted: boolean; id: number }> {
    return request<{ deleted: boolean; id: number }>(`/admin/products/${id}`, {
      method: 'DELETE',
    });
  },

  getAdminOrders(params?: { status?: OrderStatus | 'ALL'; search?: string }): Promise<Order[]> {
    const sp = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') sp.set('status', params.status);
    if (params?.search?.trim()) sp.set('search', params.search.trim());
    const qs = sp.toString();
    return request<Order[]>(`/admin/orders${qs ? `?${qs}` : ''}`);
  },

  updateAdminOrderStatus(id: number, status: OrderStatus): Promise<Order> {
    return request<Order>(`/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  getAdminGiftRequests(params?: {
    status?: GiftRequestStatus | 'ALL';
    search?: string;
  }): Promise<GiftSetRequest[]> {
    const sp = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') sp.set('status', params.status);
    if (params?.search?.trim()) sp.set('search', params.search.trim());
    const qs = sp.toString();
    return request<GiftSetRequest[]>(`/admin/gift-requests${qs ? `?${qs}` : ''}`);
  },

  updateAdminGiftRequestStatus(
    id: number,
    payload: UpdateGiftRequestStatusPayload | GiftRequestStatus
  ): Promise<GiftSetRequest> {
    const body = typeof payload === 'string' ? { status: payload } : payload;
    return request<GiftSetRequest>(`/admin/gift-requests/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  getAdminVouchers(params?: { active?: boolean; search?: string }): Promise<Voucher[]> {
    const sp = new URLSearchParams();
    if (typeof params?.active === 'boolean') sp.set('active', String(params.active));
    if (params?.search?.trim()) sp.set('search', params.search.trim());
    const qs = sp.toString();
    return request<Voucher[]>(`/admin/vouchers${qs ? `?${qs}` : ''}`);
  },

  createAdminVoucher(payload: AdminVoucherPayload): Promise<Voucher> {
    return request<Voucher>('/admin/vouchers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAdminVoucher(id: number, payload: AdminVoucherPayload): Promise<Voucher> {
    return request<Voucher>(`/admin/vouchers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  updateAdminVoucherStatus(id: number, active: boolean): Promise<Voucher> {
    return request<Voucher>(`/admin/vouchers/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    });
  },

  deleteAdminVoucher(id: number): Promise<{ deleted: boolean; id: number }> {
    return request<{ deleted: boolean; id: number }>(`/admin/vouchers/${id}`, {
      method: 'DELETE',
    });
  },

  getAdminAmbassadors(params?: { active?: boolean; search?: string }): Promise<AdminAmbassador[]> {
    const sp = new URLSearchParams();
    if (typeof params?.active === 'boolean') sp.set('active', String(params.active));
    if (params?.search?.trim()) sp.set('search', params.search.trim());
    const qs = sp.toString();
    return request<AdminAmbassador[]>(`/admin/ambassadors${qs ? `?${qs}` : ''}`);
  },

  createAdminAmbassador(payload: AdminCreateAmbassadorPayload): Promise<AdminAmbassador> {
    return request<AdminAmbassador>('/admin/ambassadors', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAdminAmbassador(id: number, payload: AdminUpdateAmbassadorPayload): Promise<AdminAmbassador> {
    return request<AdminAmbassador>(`/admin/ambassadors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  updateAdminAmbassadorStatus(id: number, active: boolean): Promise<AdminAmbassador> {
    return request<AdminAmbassador>(`/admin/ambassadors/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    });
  },

  updateAdminAmbassadorCommission(
    id: number,
    commissionRate: number,
    partnerDiscountRate: number
  ): Promise<AdminAmbassador> {
    return request<AdminAmbassador>(`/admin/ambassadors/${id}/commission`, {
      method: 'PATCH',
      body: JSON.stringify({ commissionRate, partnerDiscountRate }),
    });
  },

  getAdminUsers(params?: { role?: UserRole | 'ALL'; search?: string }): Promise<AdminUser[]> {
    const sp = new URLSearchParams();
    if (params?.role && params.role !== 'ALL') sp.set('role', params.role);
    if (params?.search?.trim()) sp.set('search', params.search.trim());
    const qs = sp.toString();
    return request<AdminUser[]>(`/admin/users${qs ? `?${qs}` : ''}`);
  },

  createAdminUser(payload: AdminCreateUserPayload): Promise<AdminUser> {
    return request<AdminUser>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  resetAdminUserPassword(id: number, newPassword: string): Promise<AdminUser> {
    return request<AdminUser>(`/admin/users/${id}/reset-password`, {
      method: 'PATCH',
      body: JSON.stringify({ newPassword }),
    });
  },

  updateAdminUserStatus(id: number, active: boolean): Promise<AdminUser> {
    return request<AdminUser>(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    });
  },

  updateAdminUserRole(
    id: number,
    role: UserRole,
    ambassadorCode?: string | null
  ): Promise<AdminUser> {
    return request<AdminUser>(`/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role, ambassadorCode: ambassadorCode ?? null }),
    });
  },
};
