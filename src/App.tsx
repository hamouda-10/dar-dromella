/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { ScrollStory, ScrollStoryHandle } from './components/ScrollStory';
import { ShopView } from './components/ShopView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import {
  BranchesModal,
  ConciergeModal,
  OrdersModal,
} from './components/ConciergeAndModals';
import { GIFT_WRAP_FEE_EGP, PRODUCTS } from './data/products';
import {
  CartItem,
  NavTheme,
  OrderRecord,
  Product,
  ShopCategory,
  ViewMode,
} from './types/shop';

const CART_STORAGE_KEY = 'morello_house_ar_cart_v1';
const ORDERS_STORAGE_KEY = 'morello_house_ar_orders_v1';

export default function App() {
  const [view, setView] = useState<ViewMode>('story');
  const [navTheme, setNavTheme] = useState<NavTheme>('cream');
  const [activeCategory, setActiveCategory] = useState<ShopCategory>('all');
  const [focusSearchTrigger, setFocusSearchTrigger] = useState(0);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [branchesOpen, setBranchesOpen] = useState(false);

  const [promoCode, setPromoCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const storyRef = useRef<ScrollStoryHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('in-shop', view === 'shop');
    if (view === 'shop') {
      document.documentElement.classList.remove('lenis-stopped');
    }
  }, [view]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage quota errors
    }
  }, [orders]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2600);
  }, []);

  const handleOpenShop = useCallback(
    (category: ShopCategory = 'all', focusSearch = false) => {
      setActiveCategory(category);
      setView('shop');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      if (focusSearch) {
        setFocusSearchTrigger((n) => n + 1);
      }
    },
    []
  );

  const handleGoStory = useCallback(() => {
    setView('story');
  }, []);

  const handleAddToCart = useCallback(
    ({
      product,
      variantId,
      quantity,
      giftWrap,
    }: {
      product: Product;
      variantId: string;
      quantity: number;
      giftWrap: boolean;
    }) => {
      const variant =
        product.variants.find((v) => v.id === variantId) || product.variants[0];
      const unitPriceEgp = variant.priceEgp + (giftWrap ? GIFT_WRAP_FEE_EGP : 0);
      const key = `${product.id}__${variant.id}__${giftWrap ? 'gift' : 'std'}`;

      setCart((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          return prev.map((item) =>
            item.key === key
              ? { ...item, quantity: item.quantity + quantity }
              : item
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            variantId: variant.id,
            variantLabel: `${variant.label} (${variant.weight})`,
            name: product.name,
            image: product.image,
            unitPriceEgp,
            quantity,
            giftWrap,
          },
        ];
      });

      showToast(`تمت إضافة "${product.name}" إلى حقيبة التسوق`);
    },
    [showToast]
  );

  const handleQuickAdd = useCallback(
    (product: Product) => {
      handleAddToCart({
        product,
        variantId: product.variants[0].id,
        quantity: 1,
        giftWrap: false,
      });
    },
    [handleAddToCart]
  );

  const handleQuickAddHeroBar = useCallback(() => {
    const hero = PRODUCTS[0];
    handleAddToCart({
      product: hero,
      variantId: hero.variants[0].id,
      quantity: 1,
      giftWrap: false,
    });
    setCartOpen(true);
  }, [handleAddToCart]);

  const handleUpdateQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const handleApplyPromo = useCallback((code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setPromoCode('');
      setDiscountPercent(0);
      return { ok: false, message: 'يرجى إدخال كود الخصم أولاً.' };
    }
    if (normalized === 'MORELLO10' || normalized === 'EGYPT10') {
      setPromoCode(normalized);
      setDiscountPercent(10);
      return { ok: true, message: 'تم تفعيل خصم ١٠٪ على طلبك بنجاح!' };
    }
    if (normalized === 'KIRSCH15') {
      setPromoCode(normalized);
      setDiscountPercent(15);
      return { ok: true, message: 'تم تفعيل خصم ١٥٪ الخاص بنجاح!' };
    }
    return {
      ok: false,
      message: 'الكود غير صالح. يمكنك استخدام كود MORELLO10 لخصم ١٠٪.',
    };
  }, []);

  const handleOrderConfirmed = useCallback((order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    setPromoCode('');
    setDiscountPercent(0);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div dir="rtl" className="min-h-screen font-body">
      {/* Unified Pinned Navigation Bar */}
      <Navbar
        view={view}
        navTheme={navTheme}
        activeCategory={activeCategory}
        cartCount={cartCount}
        ordersCount={orders.length}
        onGoStory={handleGoStory}
        onOpenShop={handleOpenShop}
        onOpenCart={() => setCartOpen(true)}
        onOpenOrders={() => setOrdersOpen(true)}
        onOpenBranches={() => setBranchesOpen(true)}
      />

      {/* Interactive 5-Section WebGL2 Chroma-Keyed Scroll Story (kept mounted so video frames stay warm) */}
      <ScrollStory
        active={view === 'story'}
        onNavThemeChange={setNavTheme}
        onOpenShop={(cat) => handleOpenShop(cat || 'all')}
        onOpenProduct={(id) => {
          const found = PRODUCTS.find((p) => p.id === id);
          if (found) setSelectedProduct(found);
        }}
        onQuickAddHeroBar={handleQuickAddHeroBar}
        onOpenConcierge={() => setConciergeOpen(true)}
        storyRef={storyRef}
      />

      {/* Full Arabic Boutique Storefront */}
      {view === 'shop' && (
        <ShopView
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          focusSearchTrigger={focusSearchTrigger}
          onBackToStory={handleGoStory}
          onSelectProduct={setSelectedProduct}
          onQuickAdd={handleQuickAdd}
          onOpenBranches={() => setBranchesOpen(true)}
          onOpenConcierge={() => setConciergeOpen(true)}
        />
      )}

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Slide-Over Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        promoCode={promoCode}
        discountPercent={discountPercent}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onApplyPromo={handleApplyPromo}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
        onBrowseShop={() => handleOpenShop('all')}
      />

      {/* Egyptian Local Payment Checkout Modal */}
      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        discountPercent={discountPercent}
        onClose={() => setCheckoutOpen(false)}
        onOrderConfirmed={handleOrderConfirmed}
      />

      {/* Concierge, Orders, and Branches Modals */}
      <ConciergeModal
        open={conciergeOpen}
        onClose={() => setConciergeOpen(false)}
        onOpenShop={() => handleOpenShop('all')}
      />
      <OrdersModal
        open={ordersOpen}
        orders={orders}
        onClose={() => setOrdersOpen(false)}
        onOpenShop={() => handleOpenShop('all')}
      />
      <BranchesModal
        open={branchesOpen}
        onClose={() => setBranchesOpen(false)}
      />

      {/* Subtle Add-to-Cart Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-[#1A0807] text-[#F6EADB] border border-[#F6EADB]/15 shadow-xl flex items-center gap-2.5 text-sm"
        >
          <Check className="w-4 h-4 text-[#F6EADB] shrink-0" />
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => {
              setToastMsg(null);
              setCartOpen(true);
            }}
            className="mr-2 underline underline-offset-4 text-xs text-[#F6EADB]/90 hover:text-white cursor-pointer whitespace-nowrap"
          >
            عرض السلة
          </button>
        </div>
      )}
    </div>
  );
}
