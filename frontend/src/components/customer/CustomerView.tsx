import React from 'react';
import { AmbassadorCustomerPage } from '../../pages/AmbassadorCustomerPage';
import { B2AImpactPage } from '../../pages/B2AImpactPage';
import { CustomerProfilePage } from '../../pages/CustomerProfilePage';
import { EcosystemPage } from '../../pages/EcosystemPage';
import { ProductsPage } from '../../pages/ProductsPage';
import {
  Ambassador,
  AuthUser,
  B2AAnalytics,
  CartItem,
  CustomerTab,
  Product,
  SortOption,
  Voucher,
} from '../../types';
import { ProductDetailView } from '../products/ProductDetailView';
import { CustomGiftRequestView } from './CustomGiftRequestView';
import { LotusDribbbleLanding } from './LotusDribbbleLanding';
import { OrderLookup } from './OrderLookup';

interface CustomerViewProps {
  activeTab: CustomerTab;
  onTabChange: (tab: CustomerTab) => void;
  inspectedProductId: number | null;
  onNavigateProduct: (productId: number | null) => void;
  products: Product[];
  vouchers: Voucher[];
  ambassadors: Ambassador[];
  b2aAnalytics: B2AAnalytics | null;
  selectedAmbassador: Ambassador | null;
  onSelectAmbassador: (amb: Ambassador | null) => void;
  loadingProducts: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  category: string;
  onCategoryChange: (cat: string) => void;
  sort: SortOption;
  onSortChange: (sort: SortOption) => void;
  cartItems: CartItem[];
  onAddToCart: (product: Product, quantity?: number) => void;
  onOpenCart?: () => void;
  lookupInitialPhone?: string;
  currentUser?: AuthUser | null;
  onUserUpdated?: (user: AuthUser) => void;
  onRequestLogin?: () => void;
  onOpenAmbassadorPortal: () => void;
  onOrderCancelled: () => Promise<void> | void;
  onGiftRequestCreated: () => Promise<void> | void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

export const CustomerView: React.FC<CustomerViewProps> = ({
  activeTab,
  onTabChange,
  inspectedProductId,
  onNavigateProduct,
  products,
  vouchers,
  ambassadors,
  b2aAnalytics,
  selectedAmbassador,
  onSelectAmbassador,
  loadingProducts,
  search,
  onSearchChange,
  category,
  onCategoryChange,
  sort,
  onSortChange,
  cartItems,
  onAddToCart,
  onOpenCart,
  lookupInitialPhone,
  currentUser,
  onUserUpdated,
  onRequestLogin,
  onOpenAmbassadorPortal,
  onOrderCancelled,
  onGiftRequestCreated,
  notify,
}) => {
  const [onlyAmbassadorCurated, setOnlyAmbassadorCurated] = React.useState(false);

  const inspectedProduct =
    inspectedProductId !== null
      ? products.find((p) => p.id === inspectedProductId) ?? null
      : null;

  const handleOpenProductDetail = (product: Product) => {
    onNavigateProduct(product.id);
  };

  if (inspectedProduct && (activeTab === 'store' || activeTab === 'products')) {
    const cartQty =
      cartItems.find((item) => item.productId === inspectedProduct.id)?.quantity ?? 0;
    return (
      <ProductDetailView
        product={inspectedProduct}
        allProducts={products}
        vouchers={vouchers}
        selectedAmbassador={selectedAmbassador}
        cartQuantity={cartQty}
        onBack={() => onNavigateProduct(null)}
        onSelectProduct={handleOpenProductDetail}
        onAddToCart={onAddToCart}
        onBuyNow={(p, qty) => {
          onAddToCart(p, qty);
          onOpenCart?.();
        }}
        onOpenCart={onOpenCart}
        notify={notify}
      />
    );
  }

  return (
    <div className="space-y-8">
      {activeTab === 'store' && (
        <LotusDribbbleLanding
          products={products}
          vouchers={vouchers}
          ambassadors={ambassadors}
          b2aAnalytics={b2aAnalytics}
          selectedAmbassador={selectedAmbassador}
          onSelectAmbassador={onSelectAmbassador}
          loadingProducts={loadingProducts}
          search={search}
          onSearchChange={onSearchChange}
          category={category}
          onCategoryChange={onCategoryChange}
          sort={sort}
          onSortChange={onSortChange}
          cartItems={cartItems}
          onAddToCart={onAddToCart}
          onInspectProduct={handleOpenProductDetail}
          onlyAmbassadorCurated={onlyAmbassadorCurated}
          onToggleAmbassadorCurated={setOnlyAmbassadorCurated}
          onNavigateTab={onTabChange}
          onOpenAmbassadorPortal={onOpenAmbassadorPortal}
        />
      )}

      {activeTab === 'products' && (
        <ProductsPage
          products={products}
          vouchers={vouchers}
          loading={loadingProducts}
          search={search}
          onSearchChange={onSearchChange}
          category={category}
          onCategoryChange={onCategoryChange}
          sort={sort}
          onSortChange={onSortChange}
          cartItems={cartItems}
          onAddToCart={onAddToCart}
          onInspectProduct={handleOpenProductDetail}
          onOpenCart={onOpenCart}
          selectedAmbassador={selectedAmbassador}
          onlyAmbassadorCurated={onlyAmbassadorCurated}
          onToggleAmbassadorCurated={setOnlyAmbassadorCurated}
          onClearAmbassador={() => {
            onSelectAmbassador(null);
            setOnlyAmbassadorCurated(false);
          }}
          onNavigateTab={onTabChange}
          notify={notify}
        />
      )}

      {activeTab === 'ecosystem' && (
        <EcosystemPage
          viewerRole="customer"
          products={products}
          ambassadors={ambassadors}
          vouchers={vouchers}
          b2aAnalytics={b2aAnalytics}
          selectedAmbassador={selectedAmbassador}
          onSelectAmbassador={(amb, openProducts) => {
            onSelectAmbassador(amb);
            if (openProducts) {
              setOnlyAmbassadorCurated(true);
              onTabChange('products');
              notify(
                'info',
                `Đã kích hoạt Góc Đại sứ ${amb.code}`,
                `Giỏ hàng tự động áp dụng ưu đãi đối tác -${amb.partnerDiscountRate}% từ ${amb.name}.`
              );
            }
          }}
          onNavigateTab={onTabChange}
          onOpenAmbassadorPortal={onOpenAmbassadorPortal}
          notify={notify}
        />
      )}

      {activeTab === 'b2a-impact' && (
        <B2AImpactPage
          viewerRole="customer"
          products={products}
          ambassadors={ambassadors}
          vouchers={vouchers}
          b2aAnalytics={b2aAnalytics}
          selectedAmbassador={selectedAmbassador}
          onSelectAmbassador={(amb, openProducts) => {
            onSelectAmbassador(amb);
            if (openProducts) {
              setOnlyAmbassadorCurated(true);
              onTabChange('products');
              notify(
                'info',
                `Đã kích hoạt Góc Đại sứ ${amb.code}`,
                `Giỏ hàng tự động áp dụng ưu đãi đối tác -${amb.partnerDiscountRate}% từ ${amb.name}.`
              );
            }
          }}
          onJumpToCategory={(cat) => {
            onCategoryChange(cat);
            onTabChange('products');
          }}
          onNavigateTab={onTabChange}
          onOpenAmbassadorPortal={onOpenAmbassadorPortal}
          notify={notify}
        />
      )}

      {activeTab === 'ambassadors' && (
        <AmbassadorCustomerPage
          viewerRole="customer"
          ambassadors={ambassadors}
          products={products}
          vouchers={vouchers}
          cart={cartItems}
          selectedAmbassador={selectedAmbassador}
          onSelectAmbassador={(amb, openStore) => {
            onSelectAmbassador(amb);
            if (openStore) {
              setOnlyAmbassadorCurated(true);
              onTabChange('products');
              notify(
                'info',
                `Đã kích hoạt Góc Đại sứ ${amb.code}`,
                `Giỏ hàng tự động áp dụng ưu đãi đối tác -${amb.partnerDiscountRate}% từ ${amb.name}.`
              );
            }
          }}
          onAddToCart={onAddToCart}
          onInspectProduct={handleOpenProductDetail}
          onNavigateTab={onTabChange}
          onOpenAmbassadorPortal={onOpenAmbassadorPortal}
          notify={notify}
        />
      )}

      {activeTab === 'gift-service' && (
        <CustomGiftRequestView
          ambassadors={ambassadors}
          selectedAmbassador={selectedAmbassador}
          currentUser={currentUser ?? null}
          onRequestCreated={onGiftRequestCreated}
          notify={notify}
        />
      )}

      {activeTab === 'lookup' && (
        <OrderLookup
          initialPhone={lookupInitialPhone}
          currentUser={currentUser}
          onRequestLogin={onRequestLogin}
          onOrderCancelled={onOrderCancelled}
          notify={notify}
        />
      )}

      {activeTab === 'profile' && (
        <CustomerProfilePage
          currentUser={currentUser ?? null}
          onUserUpdated={onUserUpdated}
          products={products}
          vouchers={vouchers}
          selectedAmbassador={selectedAmbassador}
          cartItems={cartItems}
          onRequestLogin={onRequestLogin}
          onAddToCart={onAddToCart}
          onOpenCart={onOpenCart}
          onOrderCancelled={onOrderCancelled}
          onNavigateTab={onTabChange}
          notify={notify}
        />
      )}
    </div>
  );
};
