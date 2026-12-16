import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Ban,
  Check,
  Copy,
  Eye,
  Gift,
  KeyRound,
  Leaf,
  LogIn,
  MapPin,
  Package,
  PackageSearch,
  Pencil,
  Printer,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Tag,
  Trophy,
  Wallet,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { AddressMapPickerModal } from '../components/customer/AddressMapPickerModal';
import { resolveAmbassadorAvatar } from '../data/b2aPagesContent';
import {
  DualSegmentBarCard,
  DualSegmentRow,
  EmeraldProgressCard,
  EmeraldProgressRow,
  HighlightCarouselCard,
  HighlightSlideItem,
  SnappyBadgeItem,
  SnappyBoardFilterBar,
  SnappyInsightsHeader,
  SnappyProfileHeader,
  SnappyPromoBanner,
} from '../components/profile/SnappyProfilePrimitives';
import {
  Ambassador,
  AuthUser,
  CartItem,
  CustomerTab,
  LOTUS_CATEGORIES,
  Order,
  OrderStatus,
  Product,
  Voucher,
} from '../types';
import {
  FALLBACK_PRODUCT_IMAGE,
  formatDateTime,
  formatVND,
  ORDER_STATUS_META,
} from '../utils/format';

interface CustomerProfilePageProps {
  currentUser: AuthUser | null;
  onUserUpdated?: (user: AuthUser) => void;
  products: Product[];
  vouchers: Voucher[];
  selectedAmbassador: Ambassador | null;
  cartItems: CartItem[];
  onRequestLogin?: () => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onOpenCart?: () => void;
  onOrderCancelled: () => Promise<void> | void;
  onNavigateTab: (tab: CustomerTab) => void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

type BoardFilter = 'ALL' | OrderStatus | 'VOUCHERS';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'LS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatCompactVND(amount: number): string {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1)}B`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`;
  return `${amount}đ`;
}

export const CustomerProfilePage: React.FC<CustomerProfilePageProps> = ({
  currentUser,
  onUserUpdated,
  products,
  vouchers,
  selectedAmbassador,
  cartItems,
  onRequestLogin,
  onAddToCart,
  onOpenCart,
  onOrderCancelled,
  onNavigateTab,
  notify,
}) => {
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [boardFilter, setBoardFilter] = useState<BoardFilter>('ALL');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  // Profile & Password edit modal states
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editTab, setEditTab] = useState<'profile' | 'password'>('profile');
  const [profileFullName, setProfileFullName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profileAvatarUrl, setProfileAvatarUrl] = useState('');
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const openEditProfileModal = (tab: 'profile' | 'password' = 'profile') => {
    if (!currentUser) return;
    setProfileFullName(currentUser.fullName || '');
    setProfilePhone(currentUser.phone || '');
    setProfileEmail(currentUser.email || '');
    setProfileAddress(currentUser.defaultAddress || '');
    setProfileAvatarUrl(currentUser.avatarUrl || '');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setEditTab(tab);
    setEditModalOpen(true);
  };

  const loadMyOrders = useCallback(async () => {
    if (!currentUser) {
      setMyOrders([]);
      setOrdersError(null);
      return;
    }
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const list = await api.getMyOrders();
      setMyOrders(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tải lịch sử đơn hàng cá nhân';
      setOrdersError(msg);
    } finally {
      setLoadingOrders(false);
    }
  }, [currentUser]);

  useEffect(() => {
    void loadMyOrders();
  }, [loadMyOrders]);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const activeVouchers = useMemo(() => vouchers.filter((v) => v.active), [vouchers]);

  const cartStats = useMemo(() => {
    let totalQty = 0;
    let totalAmount = 0;
    for (const item of cartItems) {
      totalQty += item.quantity;
      totalAmount += item.price * item.quantity;
    }
    return { totalQty, totalAmount };
  }, [cartItems]);

  const insights = useMemo(() => {
    const statusCounts: Record<OrderStatus, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      SHIPPING: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    let totalSpent = 0;
    let totalSaved = 0;
    let totalGross = 0;

    const categoryCompletedQty: Record<string, number> = {};
    const categoryActiveQty: Record<string, number> = {};
    let totalOrderedQty = 0;

    for (const order of myOrders) {
      statusCounts[order.status] = (statusCounts[order.status] ?? 0) + 1;
      if (order.status !== 'CANCELLED') {
        totalSpent += order.finalTotal ?? 0;
        totalSaved += order.discountAmount ?? 0;
        totalGross += order.subtotal ?? 0;
      }
      for (const item of order.items) {
        const cat = item.productCategory || 'Khác';
        totalOrderedQty += item.quantity;
        if (order.status === 'COMPLETED') {
          categoryCompletedQty[cat] = (categoryCompletedQty[cat] ?? 0) + item.quantity;
        } else if (order.status !== 'CANCELLED') {
          categoryActiveQty[cat] = (categoryActiveQty[cat] ?? 0) + item.quantity;
        }
      }
    }

    const completionRate =
      myOrders.length > 0 ? Math.round((statusCounts.COMPLETED / myOrders.length) * 100) : 0;
    const savingRate =
      totalGross > 0 && totalSaved > 0 ? Math.round((totalSaved / totalGross) * 100) : 0;

    return {
      totalOrders: myOrders.length,
      completedCount: statusCounts.COMPLETED,
      totalSpent,
      totalSaved,
      completionRate,
      savingRate,
      statusCounts,
      categoryCompletedQty,
      categoryActiveQty,
      totalOrderedQty,
    };
  }, [myOrders, selectedAmbassador]);

  const dualSegmentRows: DualSegmentRow[] = useMemo(() => {
    const hasPersonalOrders = insights.totalOrderedQty > 0;
    return LOTUS_CATEGORIES.map((cat) => {
      if (hasPersonalOrders) {
        const comp = insights.categoryCompletedQty[cat] ?? 0;
        const active = insights.categoryActiveQty[cat] ?? 0;
        const total = comp + active;
        const share = Math.round((total / Math.max(1, insights.totalOrderedQty)) * 100);
        const primaryPct = total > 0 ? Math.round((comp / total) * share) : 0;
        const secondaryPct = Math.max(0, share - primaryPct);
        return {
          id: cat,
          label: cat,
          primaryPercent: primaryPct,
          secondaryPercent: secondaryPct,
          primaryText: comp > 0 ? `${comp} SP` : undefined,
          secondaryText: active > 0 ? `${active} SP` : undefined,
          rightText: `${share}%`,
        };
      }
      // Graceful catalog overview when user has 0 orders yet
      const inCat = products.filter((p) => p.category === cat);
      const inStock = inCat.filter((p) => p.stock > 5).length;
      const lowStock = inCat.length - inStock;
      const share = products.length > 0 ? Math.round((inCat.length / products.length) * 100) : 33;
      const primaryPct = inCat.length > 0 ? Math.round((inStock / inCat.length) * share) : 0;
      const secondaryPct = Math.max(0, share - primaryPct);
      return {
        id: cat,
        label: cat,
        primaryPercent: primaryPct,
        secondaryPercent: secondaryPct,
        primaryText: `${inStock}`,
        secondaryText: lowStock > 0 ? `${lowStock}` : undefined,
        rightText: `${inCat.length} SP`,
      };
    });
  }, [insights, products]);

  const progressRows: EmeraldProgressRow[] = useMemo(() => {
    const total = Math.max(1, insights.totalOrders);
    return [
      {
        id: 'completed',
        label: 'Đơn hoàn thành',
        percent: insights.totalOrders > 0 ? Math.round((insights.statusCounts.COMPLETED / total) * 100) : 0,
        rightText: `${insights.statusCounts.COMPLETED} đơn`,
      },
      {
        id: 'shipping',
        label: 'Đang vận chuyển',
        percent: insights.totalOrders > 0 ? Math.round((insights.statusCounts.SHIPPING / total) * 100) : 0,
        rightText: `${insights.statusCounts.SHIPPING} đơn`,
      },
      {
        id: 'confirmed',
        label: 'Đã xác nhận',
        percent: insights.totalOrders > 0 ? Math.round((insights.statusCounts.CONFIRMED / total) * 100) : 0,
        rightText: `${insights.statusCounts.CONFIRMED} đơn`,
      },
      {
        id: 'pending',
        label: 'Chờ xác nhận',
        percent: insights.totalOrders > 0 ? Math.round((insights.statusCounts.PENDING / total) * 100) : 0,
        rightText: `${insights.statusCounts.PENDING} đơn`,
      },
      {
        id: 'cancelled',
        label: 'Đã hủy',
        percent: insights.totalOrders > 0 ? Math.round((insights.statusCounts.CANCELLED / total) * 100) : 0,
        rightText: `${insights.statusCounts.CANCELLED} đơn`,
      },
    ];
  }, [insights]);

  const highlightSlides: HighlightSlideItem[] = useMemo(
    () => [
      {
        id: 'completion',
        eyebrow: 'Tỷ lệ giao dịch thành công',
        label: insights.totalOrders > 0 ? 'Đơn hoàn thành' : 'Sẵn sàng đặt đơn',
        value: `${insights.completionRate}%`,
        subtext: `${insights.completedCount}/${insights.totalOrders} đơn hàng`,
      },
      {
        id: 'vouchers',
        eyebrow: 'Ví ưu đãi LotusShop',
        label: 'Voucher khả dụng',
        value: `${activeVouchers.length}`,
        subtext: 'Áp dụng trực tiếp khi thanh toán',
      },
      {
        id: 'ambassador',
        eyebrow: 'Đại sứ đồng hành',
        label: selectedAmbassador ? selectedAmbassador.name : 'Chưa gắn mã',
        value: selectedAmbassador ? `-${selectedAmbassador.partnerDiscountRate}%` : '0%',
        subtext: selectedAmbassador ? selectedAmbassador.code : 'Chọn Đại sứ để nhận ưu đãi',
      },
    ],
    [insights, activeVouchers.length, selectedAmbassador]
  );

  const filteredOrders = useMemo(() => {
    if (boardFilter === 'ALL' || boardFilter === 'VOUCHERS') return myOrders;
    return myOrders.filter((o) => o.status === boardFilter);
  }, [myOrders, boardFilter]);

  const handleCopyVoucher = async (code: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      }
      setCopiedCode(code);
      notify('success', `Đã sao chép mã ${code}`, 'Áp dụng mã này ngay trong giỏ hàng khi thanh toán.');
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 2200);
    } catch {
      notify('info', `Mã ưu đãi ${code}`, 'Nhập trực tiếp mã này trong giỏ hàng.');
    }
  };

  const handleReorder = (order: Order) => {
    let addedProducts = 0;
    let totalUnits = 0;
    let unavailableCount = 0;
    for (const item of order.items) {
      if (!item.productId) {
        unavailableCount += 1;
        continue;
      }
      const liveProd = productMap.get(item.productId);
      if (!liveProd || liveProd.stock <= 0) {
        unavailableCount += 1;
        continue;
      }
      const qtyToAdd = Math.max(1, Math.min(item.quantity, liveProd.stock));
      onAddToCart(liveProd, qtyToAdd);
      addedProducts += 1;
      totalUnits += qtyToAdd;
    }
    if (addedProducts === 0) {
      notify(
        'warning',
        'Không thể mua lại đơn hàng này',
        'Các sản phẩm trong đơn hiện tạm hết hàng hoặc không còn kinh doanh.'
      );
      return;
    }
    if (unavailableCount > 0) {
      notify(
        'info',
        `Đã thêm ${totalUnits} sản phẩm vào giỏ`,
        `${unavailableCount} sản phẩm còn lại hiện đã hết hàng.`
      );
    } else {
      notify('success', `Đã thêm lại ${totalUnits} sản phẩm từ đơn ${order.orderCode}`);
    }
    onOpenCart?.();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const cleanPhone = profilePhone.trim().replace(/\s+/g, '');
    if (!profileFullName.trim()) {
      notify('warning', 'Thiếu họ tên', 'Vui lòng nhập họ tên hiển thị.');
      return;
    }
    if (!/^[0-9]{9,12}$/.test(cleanPhone)) {
      notify('warning', 'SĐT chưa hợp lệ', 'Số điện thoại phải gồm 9–12 chữ số.');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await api.updateProfile({
        fullName: profileFullName.trim(),
        phone: cleanPhone,
        email: profileEmail.trim() || undefined,
        defaultAddress: profileAddress.trim() || undefined,
        avatarUrl: profileAvatarUrl.trim(),
      });
      onUserUpdated?.(updated);
      notify('success', 'Đã cập nhật hồ sơ cá nhân');
      setEditModalOpen(false);
    } catch (err) {
      notify('error', 'Cập nhật thất bại', err instanceof Error ? err.message : 'Vui lòng thử lại');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      notify('warning', 'Thiếu mật khẩu', 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.');
      return;
    }
    if (newPassword.length < 6) {
      notify('warning', 'Mật khẩu mới quá ngắn', 'Mật khẩu mới phải từ 6 ký tự trở lên.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      notify('warning', 'Mật khẩu xác nhận chưa khớp', 'Vui lòng nhập lại mật khẩu mới giống nhau.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      notify('success', 'Đã đổi mật khẩu thành công');
      setEditModalOpen(false);
    } catch (err) {
      notify('error', 'Đổi mật khẩu thất bại', err instanceof Error ? err.message : 'Kiểm tra lại mật khẩu hiện tại');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.customerCancelOrder(cancelTarget.id);
      notify(
        'success',
        `Đã hủy đơn ${cancelTarget.orderCode}`,
        'Đơn hàng đã được cập nhật trạng thái và hoàn lại tồn kho.'
      );
      setCancelTarget(null);
      await loadMyOrders();
      await onOrderCancelled();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể hủy đơn hàng';
      notify('error', 'Hủy đơn thất bại', msg);
    } finally {
      setCancelling(false);
    }
  };

  /* ==================== GUEST VIEW ==================== */
  if (!currentUser) {
    return (
      <div className="space-y-6 py-2">
        <SnappyPromoBanner
          badgeLabel="LOTUS MEMBER"
          message="Đăng nhập để mở khóa hồ sơ mua sắm cá nhân, thống kê chi tiêu và đặt lại đơn trong 1 chạm."
          actionLabel="Đăng nhập ngay"
          onAction={onRequestLogin}
        />

        <div className="rounded-[26px] border border-[#ECEBF0] bg-white p-6 sm:p-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#ECEBF0] bg-[#FAFAFC] px-3.5 py-1.5 text-xs font-medium text-[#5e27f7]">
              <Sparkles className="h-3.5 w-3.5 text-[#ff559d]" />
              <span>Hồ sơ Khách hàng LotusShop</span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#14121a] sm:text-4xl">
              Không gian cá nhân hóa cho trải nghiệm mua sắm Sen
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#6f6d78]">
              Theo dõi hành trình đơn hàng, tổng chi tiêu, ưu đãi đã tiết kiệm và kho voucher khả dụng
              trong một bảng hồ sơ trực quan.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {onRequestLogin && (
                <button type="button" onClick={onRequestLogin} className="btn-violet">
                  <LogIn className="h-4 w-4" />
                  <span>Đăng nhập / Đăng ký</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigateTab('lookup')}
                className="btn-outline-pill"
              >
                <PackageSearch className="h-4 w-4 text-[#5e27f7]" />
                <span>Tra cứu đơn bằng SĐT</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('products')}
                className="btn-outline-pill"
              >
                <ShoppingBag className="h-4 w-4 text-[#10B981]" />
                <span>Khám phá Cửa hàng Sen</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== AUTHENTICATED CUSTOMER SNAPPY PROFILE ==================== */
  const badges: SnappyBadgeItem[] = [
    {
      id: 'member',
      icon: <Trophy className="h-3.5 w-3.5 text-[#F59E0B]" />,
      label: insights.totalSpent >= 1_000_000 ? 'Thành viên Sen Vàng' : 'Thành viên Lotus Shop',
    },
    {
      id: 'role',
      icon: <Leaf className="h-3.5 w-3.5 text-[#10B981]" />,
      label: 'Khách hàng Sống Xanh',
    },
    {
      id: 'vouchers',
      icon: <Tag className="h-3.5 w-3.5 text-[#7C3AED]" />,
      label: `${activeVouchers.length} Voucher khả dụng`,
    },
    {
      id: 'gift',
      icon: <Gift className="h-3.5 w-3.5 text-[#EC4899]" />,
      label: 'Quà tặng Sen thiết kế',
    },
    ...(selectedAmbassador
      ? [
          {
            id: 'ambassador',
            icon: <Award className="h-3.5 w-3.5 text-[#EC4899]" />,
            label: `Đại sứ ${selectedAmbassador.code} (-${selectedAmbassador.partnerDiscountRate}%)`,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6 py-2">
      {/* 1. Top Subtle Lavender Banner */}
      <SnappyPromoBanner
        badgeLabel="MEMBER"
        message={
          selectedAmbassador
            ? `Đang kích hoạt ưu đãi Đại sứ ${selectedAmbassador.name} (-${selectedAmbassador.partnerDiscountRate}%) cho đơn hàng tiếp theo`
            : `Bạn đang có ${activeVouchers.length} mã ưu đãi khả dụng — áp dụng ngay khi đặt mua sản phẩm Sen`
        }
        actionLabel={cartStats.totalQty > 0 ? `Mở giỏ hàng (${cartStats.totalQty})` : 'Mua sắm tiếp'}
        onAction={() => (cartStats.totalQty > 0 && onOpenCart ? onOpenCart() : onNavigateTab('products'))}
      />

      {/* 2. Profile Hero + 3 Stepped Vertical KPI Bars */}
      <SnappyProfileHeader
        name={currentUser.fullName}
        avatarUrl={currentUser.avatarUrl}
        initials={getInitials(currentUser.fullName || currentUser.username)}
        avatarGradientClass="from-[#FDE68A] via-[#FBCFE8] to-[#DDD6FE]"
        verifiedColorClass="bg-[#3B82F6]"
        onEditOrQuickAction={() => openEditProfileModal('profile')}
        quickActionTitle="Chỉnh sửa hồ sơ & đổi mật khẩu"
        quickActionIcon={<Pencil className="h-4 w-4" />}
        inlineStats={[
          { value: insights.totalOrders, label: 'Đơn đã đặt' },
          { value: activeVouchers.length, label: 'Ưu đãi khả dụng' },
          { label: `@${currentUser.username}` },
          ...(currentUser.phone ? [{ label: currentUser.phone }] : []),
          ...(currentUser.email ? [{ label: currentUser.email }] : []),
        ]}
        badges={badges}
        kpiBars={[
          {
            id: 'orders',
            label: 'Đơn đã đặt',
            value: insights.totalOrders,
            sublabel: `${insights.completedCount} hoàn thành`,
            trendText: `${insights.completionRate}% xong`,
            trendDirection: insights.completedCount > 0 ? 'up' : 'neutral',
            tone: 'blue',
            heightClass: 'min-h-[152px] sm:min-h-[164px]',
            onClick: () => setBoardFilter('ALL'),
          },
          {
            id: 'cart',
            label: 'Giỏ hàng',
            value: cartStats.totalQty,
            sublabel: formatCompactVND(cartStats.totalAmount),
            trendText: cartStats.totalQty > 0 ? 'Sẵn sàng' : 'Trống',
            trendDirection: cartStats.totalQty > 0 ? 'up' : 'neutral',
            tone: 'purple',
            heightClass: 'min-h-[128px] sm:min-h-[138px]',
            showArrow: true,
            onClick: () => (onOpenCart ? onOpenCart() : onNavigateTab('products')),
          },
          {
            id: 'saved',
            label: 'Tiết kiệm',
            value: formatCompactVND(insights.totalSaved),
            sublabel: `Chi: ${formatCompactVND(insights.totalSpent)}`,
            trendText: insights.savingRate > 0 ? `+${insights.savingRate}%` : 'Chưa phát sinh',
            trendDirection: insights.savingRate > 0 ? 'up' : 'neutral',
            tone: 'emerald',
            heightClass: 'min-h-[186px] sm:min-h-[204px]',
            onClick: () => setBoardFilter('VOUCHERS'),
          },
        ]}
      />

      {/* 3. Main 2-Column Snappy Split: Left Insights (4 cols) + Right Activity Board (8 cols) */}
      <div className="grid grid-cols-1 gap-7 pt-1 lg:grid-cols-12">
        {/* Left Insights Column */}
        <aside className="space-y-4 lg:col-span-4">
          <SnappyInsightsHeader
            title="Thống kê Mua sắm"
            subtitle="Tổng hợp dữ liệu cá nhân • Cập nhật thời gian thực"
          />

          <DualSegmentBarCard
            title={
              insights.totalOrderedQty > 0
                ? 'Danh mục đã mua'
                : 'Cơ cấu danh mục cửa hàng'
            }
            primaryLegend={insights.totalOrderedQty > 0 ? 'Hoàn thành' : 'Còn nhiều'}
            secondaryLegend={insights.totalOrderedQty > 0 ? 'Đang xử lý' : 'Sắp hết'}
            rows={dualSegmentRows}
          />

          <EmeraldProgressCard title="Tiến độ đơn hàng" rows={progressRows} />

          <HighlightCarouselCard slides={highlightSlides} />
        </aside>

        {/* Right Board Column */}
        <section className="lg:col-span-8">
          <SnappyBoardFilterBar
            title="Hoạt động & Đơn hàng"
            activeTabId={boardFilter}
            onTabChange={(id) => setBoardFilter(id as BoardFilter)}
            rightAction={
              <button
                type="button"
                onClick={() => openEditProfileModal('profile')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#ECEBF0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#14121a] transition hover:border-[#7C3AED] hover:text-[#6D28D9]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Chỉnh sửa hồ sơ</span>
              </button>
            }
            tabs={[
              { id: 'ALL', label: 'Tất cả', count: myOrders.length },
              { id: 'PENDING', label: 'Chờ xác nhận', count: insights.statusCounts.PENDING },
              { id: 'CONFIRMED', label: 'Đã xác nhận', count: insights.statusCounts.CONFIRMED },
              { id: 'SHIPPING', label: 'Đang giao', count: insights.statusCounts.SHIPPING },
              { id: 'COMPLETED', label: 'Hoàn thành', count: insights.statusCounts.COMPLETED },
              { id: 'CANCELLED', label: 'Đã hủy', count: insights.statusCounts.CANCELLED },
              { id: 'VOUCHERS', label: 'Ví ưu đãi', count: activeVouchers.length },
            ]}
          />

          {/* VOUCHERS & WALLET BOARD TAB */}
          {boardFilter === 'VOUCHERS' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {activeVouchers.map((voucher) => {
                const isCopied = copiedCode === voucher.code;
                return (
                  <article
                    key={voucher.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#ECEBF0] bg-white p-4 transition hover:border-[#D4D2E0] hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F3ECFF] text-[#7C3AED]">
                            <Tag className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="font-mono text-xs font-bold text-[#14121a]">
                              #{voucher.code}
                            </p>
                            <p className="text-[11px] text-[#6f6d78]">
                              {voucher.discountType === 'PERCENT'
                                ? `Giảm ${voucher.discountValue}%`
                                : `Giảm ${formatVND(voucher.discountValue)}`}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyVoucher(voucher.code)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F9] text-[#14121a] transition hover:bg-[#14121a] hover:text-white"
                          title="Sao chép mã ưu đãi"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="mt-3 flex h-28 flex-col justify-between rounded-xl bg-gradient-to-br from-[#F3ECFF] via-[#FDF2F8] to-[#FEF9C3] p-4">
                        <span className="w-fit rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#6D28D9]">
                          Voucher LotusShop
                        </span>
                        <p className="font-display text-2xl font-bold text-[#14121a]">
                          {voucher.discountType === 'PERCENT'
                            ? `-${voucher.discountValue}%`
                            : `-${formatCompactVND(voucher.discountValue)}`}
                        </p>
                      </div>

                      <h3 className="mt-3 text-sm font-bold text-[#14121a] line-clamp-1">
                        {voucher.description}
                      </h3>
                      <p className="mt-1 text-xs text-[#6f6d78]">
                        {voucher.minOrderAmount > 0
                          ? `Áp dụng cho đơn từ ${formatVND(voucher.minOrderAmount)}`
                          : 'Áp dụng cho mọi đơn hàng Sen'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopyVoucher(voucher.code)}
                      className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#14121a] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#5e27f7]"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#ffce2b]" />
                          <span>Đã sao chép mã</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Sao chép mã {voucher.code}</span>
                        </>
                      )}
                    </button>
                  </article>
                );
              })}

              {/* Ambassador Card inside Wallet Grid */}
              <article className="flex flex-col justify-between rounded-2xl border border-[#ECEBF0] bg-white p-4 transition hover:border-[#D4D2E0] hover:shadow-md">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFE4EF] text-[#DB2777]">
                      <Award className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#14121a]">#ĐạiSứĐồngHành</p>
                      <p className="text-[11px] text-[#6f6d78]">Ưu đãi đối tác B2A2C</p>
                    </div>
                  </div>

                  <div className="mt-3 flex h-28 items-center gap-3 rounded-xl bg-[#FFF1F7] p-4">
                    {selectedAmbassador ? (
                      <>
                        <img
                          src={resolveAmbassadorAvatar(selectedAmbassador)}
                          alt={selectedAmbassador.name}
                          className="h-14 w-14 rounded-full object-cover ring-2 ring-white"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-bold text-[#14121a]">
                            {selectedAmbassador.name}
                          </p>
                          <p className="font-mono text-xs font-semibold text-[#DB2777]">
                            {selectedAmbassador.code} • -{selectedAmbassador.partnerDiscountRate}%
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="text-xs leading-relaxed text-[#6f6d78]">
                        Chọn một Đại sứ Xanh để tự động nhận ưu đãi đối tác khi thanh toán đơn hàng.
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateTab(selectedAmbassador ? 'products' : 'ambassadors')}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#ECEBF0] bg-[#FAFAFC] px-3 py-2 text-xs font-semibold text-[#14121a] transition hover:border-[#7C3AED] hover:text-[#6D28D9]"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span>{selectedAmbassador ? 'Mua sắm với mã ưu đãi' : 'Chọn Đại sứ Xanh'}</span>
                </button>
              </article>
            </div>
          ) : loadingOrders ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-72 animate-pulse rounded-2xl border border-[#ECEBF0] bg-[#F7F7F9]"
                />
              ))}
            </div>
          ) : ordersError ? (
            <div className="rounded-2xl border border-[#fbc7de] bg-[#ffeef5] p-6 text-center">
              <p className="text-sm font-semibold text-[#14121a]">{ordersError}</p>
              <button
                type="button"
                onClick={() => void loadMyOrders()}
                className="btn-dark-pill mt-4 !px-4 !py-2 !text-xs"
              >
                Thử tải lại
              </button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8D6E2] bg-[#FAFAFC] px-6 py-12 text-center">
              <Package className="mx-auto h-10 w-10 text-[#9e9ca8]" />
              <h3 className="mt-3 font-display text-base font-bold text-[#14121a]">
                {myOrders.length === 0
                  ? 'Bạn chưa có đơn hàng nào'
                  : 'Không có đơn hàng ở trạng thái này'}
              </h3>
              <p className="mt-1 text-xs text-[#6f6d78]">
                {myOrders.length === 0
                  ? 'Khám phá bộ sưu tập sản phẩm Sen để đặt đơn đầu tiên hoặc xem ví ưu đãi của bạn.'
                  : 'Chọn "Tất cả" để xem toàn bộ lịch sử đơn hàng cá nhân.'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                {myOrders.length === 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('products')}
                      className="btn-violet !px-4 !py-2 !text-xs"
                    >
                      Mua sắm ngay
                    </button>
                    <button
                      type="button"
                      onClick={() => setBoardFilter('VOUCHERS')}
                      className="btn-outline-pill !px-4 !py-2 !text-xs"
                    >
                      Xem ví ưu đãi ({activeVouchers.length})
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setBoardFilter('ALL')}
                    className="btn-dark-pill !px-4 !py-2 !text-xs"
                  >
                    Xem tất cả đơn
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* 2-Column Visual Order Cards Grid (Snappy "Recent Posts" Style) */
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredOrders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status];
                const leadItem = order.items[0];
                const extraCount = Math.max(0, order.items.length - 1);
                return (
                  <article
                    key={order.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#ECEBF0] bg-white p-4 transition hover:border-[#D4D2E0] hover:shadow-md"
                  >
                    <div>
                      {/* Card Top Row: Tag icon + #OrderCode + Date + Quick Reorder Icon */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3ECFF] text-[#6D28D9]">
                            <Package className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs font-bold text-[#14121a]">
                              #{order.orderCode}
                            </p>
                            <p className="truncate text-[11px] text-[#6f6d78]">
                              {formatDateTime(order.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailOrder(order)}
                            title="Xem chi tiết phiếu đơn"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7F7F9] text-[#374151] transition hover:bg-[#5e27f7] hover:text-white"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReorder(order)}
                            title="Mua lại sản phẩm trong đơn này"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7F7F9] text-[#374151] transition hover:bg-[#14121a] hover:text-white"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Visual Product Preview Banner */}
                      <div className="relative mt-3 h-36 overflow-hidden rounded-xl bg-[#F5F5F7]">
                        <img
                          src={leadItem?.productImageUrl || FALLBACK_PRODUCT_IMAGE}
                          alt={leadItem?.productName || order.orderCode}
                          onError={(e) => {
                            const img = e.currentTarget;
                            if (img.src !== FALLBACK_PRODUCT_IMAGE) {
                              img.src = FALLBACK_PRODUCT_IMAGE;
                            }
                          }}
                          className="h-full w-full object-cover transition duration-500 hover:scale-105"
                        />
                        <span
                          className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold shadow-sm backdrop-blur-sm ${statusMeta.badgeClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
                          {statusMeta.label}
                        </span>
                        {extraCount > 0 && (
                          <span className="absolute bottom-2.5 right-2.5 rounded-full bg-[#14121a]/80 px-2.5 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-sm">
                            +{extraCount} SP khác
                          </span>
                        )}
                      </div>

                      {/* Title & Subtitle */}
                      <h3 className="mt-3 line-clamp-1 font-display text-sm font-bold text-[#14121a]">
                        {leadItem ? leadItem.productName : `Đơn hàng ${order.orderCode}`}
                      </h3>
                      <p className="mt-1 line-clamp-1 text-xs text-[#6f6d78]">
                        {order.customerAddress ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 shrink-0 text-[#7C3AED]" />
                            {order.customerAddress}
                          </span>
                        ) : (
                          `${order.items.length} sản phẩm trong đơn`
                        )}
                      </p>
                    </div>

                    {/* Footer Price & Actions */}
                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#F2F1F6] pt-3">
                      <div>
                        <p className="font-display text-base font-bold text-[#14121a]">
                          {formatVND(order.finalTotal)}
                        </p>
                        {order.discountAmount > 0 && (
                          <p className="text-[10.5px] font-medium text-emerald-600">
                            Tiết kiệm {formatVND(order.discountAmount)}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {order.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(order)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#FFE4EF] px-2.5 py-1.5 text-[11px] font-semibold text-[#C81E68] transition hover:bg-[#FBCFE3]"
                          >
                            <Ban className="h-3 w-3" />
                            <span>Hủy</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleReorder(order)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#14121a] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#5e27f7]"
                        >
                          <span>Mua lại</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Cancel Order Confirmation Modal */}
      {cancelTarget &&
        createPortal(
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0d0b14]/55 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-[26px] bg-white p-6 shadow-2xl ring-1 ring-[#ecebf0]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ffeef5] text-[#c81e68]">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#14121a]">
                      Hủy đơn hàng {cancelTarget.orderCode}?
                    </h3>
                    <p className="text-xs text-[#6f6d78]">
                      Thao tác này không thể hoàn tác sau khi xác nhận.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !cancelling && setCancelTarget(null)}
                  className="rounded-full p-1.5 text-[#6f6d78] transition hover:bg-[#f7f7f9] hover:text-[#14121a]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 rounded-2xl bg-[#f7f7f9] p-3.5 text-xs text-[#3a3745]">
                <p>
                  Tổng giá trị đơn: <strong>{formatVND(cancelTarget.finalTotal)}</strong>
                </p>
                <p className="mt-1 text-[#6f6d78]">
                  Tồn kho của {cancelTarget.items.length} sản phẩm trong đơn sẽ được hoàn lại tự
                  động.
                </p>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() => setCancelTarget(null)}
                  className="btn-outline-pill !px-4 !py-2 !text-xs"
                >
                  Giữ lại đơn
                </button>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() => void handleConfirmCancel()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#c81e68] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#a61654] disabled:opacity-50"
                >
                  <Ban className="h-3.5 w-3.5" />
                  <span>{cancelling ? 'Đang hủy...' : 'Xác nhận hủy đơn'}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Order Detail / Printable Receipt Modal */}
      {detailOrder &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0d0b14]/55 p-4 backdrop-blur-sm"
            onClick={() => setDetailOrder(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Chi tiết đơn hàng ${detailOrder.orderCode}`}
              className="w-full max-w-lg rounded-[26px] bg-white p-6 shadow-2xl ring-1 ring-[#ecebf0]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#ecebf0] pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5e27f7]">
                    Phiếu đơn hàng LotusShop
                  </p>
                  <h3 className="mt-0.5 font-mono text-lg font-bold text-[#14121a]">
                    {detailOrder.orderCode}
                  </h3>
                  <p className="text-xs text-[#6f6d78]">
                    {formatDateTime(detailOrder.createdAt)} • {ORDER_STATUS_META[detailOrder.status].label}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailOrder(null)}
                  className="rounded-full p-1.5 text-[#6f6d78] transition hover:bg-[#f7f7f9] hover:text-[#14121a]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-1.5 rounded-2xl bg-[#f7f7f9] p-4 text-xs text-[#3a3745]">
                <p>
                  <strong>Người nhận:</strong> {detailOrder.customerName} ({detailOrder.customerPhone})
                </p>
                <p>
                  <strong>Địa chỉ:</strong> {detailOrder.customerAddress}
                </p>
                {detailOrder.ambassadorCode && (
                  <p>
                    <strong>Đại sứ đồng hành:</strong> {detailOrder.ambassadorCode}
                  </p>
                )}
              </div>

              <div className="mt-4 divide-y divide-[#ecebf0] text-xs">
                {detailOrder.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between py-2">
                    <span className="text-[#14121a]">
                      {item.productName} × <strong>{item.quantity}</strong>
                    </span>
                    <span className="font-mono font-semibold text-[#14121a]">
                      {formatVND(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 space-y-1 border-t border-[#ecebf0] pt-3 text-xs">
                <div className="flex justify-between text-[#6f6d78]">
                  <span>Tạm tính</span>
                  <span>{formatVND(detailOrder.subtotal)}</span>
                </div>
                {detailOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-[#5e27f7]">
                    <span>Giảm giá {detailOrder.voucherCode ? `(${detailOrder.voucherCode})` : ''}</span>
                    <span>-{formatVND(detailOrder.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#14121a]">
                  <span>Tổng thanh toán</span>
                  <span className="text-[#ff559d]">{formatVND(detailOrder.finalTotal)}</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-outline-pill !py-2 !text-xs"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>In phiếu đơn</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailOrder(null)}
                  className="btn-violet !py-2 !text-xs"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Profile & Password Edit Modal */}
      {editModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0d0b14]/55 p-4 backdrop-blur-sm"
            onClick={() => setEditModalOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Chỉnh sửa hồ sơ khách hàng"
              className="w-full max-w-lg rounded-[26px] bg-white p-6 shadow-2xl ring-1 ring-[#ecebf0]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#ecebf0] pb-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#14121a]">
                    Cài đặt Tài khoản &amp; Hồ sơ
                  </h3>
                  <p className="text-xs text-[#6f6d78]">
                    Thông tin cập nhật được lưu trực tiếp xuống cơ sở dữ liệu MariaDB.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="rounded-full p-1.5 text-[#6f6d78] transition hover:bg-[#f7f7f9] hover:text-[#14121a]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 inline-flex rounded-full bg-[#f7f7f9] p-1">
                <button
                  type="button"
                  onClick={() => setEditTab('profile')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                    editTab === 'profile' ? 'bg-[#14121a] text-white' : 'text-[#6f6d78]'
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Hồ sơ cá nhân
                </button>
                <button
                  type="button"
                  onClick={() => setEditTab('password')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                    editTab === 'password' ? 'bg-[#5e27f7] text-white' : 'text-[#6f6d78]'
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Đổi mật khẩu
                </button>
              </div>

              {editTab === 'profile' ? (
                <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5" noValidate>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="prof-fullname" className="mb-1 block text-xs font-medium text-[#3a3745]">
                        Họ và tên <span className="text-[#ff559d]">*</span>
                      </label>
                      <input
                        id="prof-fullname"
                        type="text"
                        value={profileFullName}
                        onChange={(e) => setProfileFullName(e.target.value)}
                        className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                      />
                    </div>
                    <div>
                      <label htmlFor="prof-phone" className="mb-1 block text-xs font-medium text-[#3a3745]">
                        Số điện thoại <span className="text-[#ff559d]">*</span>
                      </label>
                      <input
                        id="prof-phone"
                        type="tel"
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prof-email" className="mb-1 block text-xs font-medium text-[#3a3745]">
                      Email liên hệ
                    </label>
                    <input
                      id="prof-email"
                      type="email"
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      placeholder="name@domain.vn"
                      className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label htmlFor="prof-address" className="block text-xs font-medium text-[#3a3745]">
                        Địa chỉ giao hàng mặc định
                      </label>
                      <button
                        type="button"
                        onClick={() => setMapPickerOpen(true)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#f3eeff] px-2.5 py-0.5 text-[11px] font-semibold text-[#5e27f7]"
                      >
                        <MapPin className="h-3 w-3" />
                        Chọn trên bản đồ
                      </button>
                    </div>
                    <textarea
                      id="prof-address"
                      rows={2}
                      value={profileAddress}
                      onChange={(e) => setProfileAddress(e.target.value)}
                      placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                      className="w-full resize-none rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                    />
                  </div>

                  <div>
                    <label htmlFor="prof-avatar" className="mb-1 block text-xs font-medium text-[#3a3745]">
                      URL ảnh đại diện (để trống dùng chữ cái viết tắt)
                    </label>
                    <input
                      id="prof-avatar"
                      type="url"
                      value={profileAvatarUrl}
                      onChange={(e) => setProfileAvatarUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditModalOpen(false)}
                      className="btn-outline-pill !py-2 !text-xs"
                    >
                      Hủy
                    </button>
                    <button type="submit" disabled={savingProfile} className="btn-violet !py-2 !text-xs">
                      {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleChangePassword} className="mt-4 space-y-3.5" noValidate>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                      Mật khẩu hiện tại <span className="text-[#ff559d]">*</span>
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                      Mật khẩu mới (tối thiểu 6 ký tự) <span className="text-[#ff559d]">*</span>
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                      Xác nhận mật khẩu mới <span className="text-[#ff559d]">*</span>
                    </label>
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full rounded-[13px] border border-[#e2e1e8] px-3.5 py-2 text-sm text-[#14121a] outline-none focus:border-[#5e27f7]"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditModalOpen(false)}
                      className="btn-outline-pill !py-2 !text-xs"
                    >
                      Hủy
                    </button>
                    <button type="submit" disabled={savingPassword} className="btn-violet !py-2 !text-xs">
                      {savingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}

      <AddressMapPickerModal
        open={mapPickerOpen}
        initialAddress={profileAddress}
        onClose={() => setMapPickerOpen(false)}
        onConfirm={(addr) => setProfileAddress(addr)}
        notify={notify}
      />
    </div>
  );
};
