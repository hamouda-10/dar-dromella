import React, { useState } from 'react';
import { X } from 'lucide-react';
import { NavTheme, ShopCategory, ViewMode } from '../types/shop';

interface NavbarProps {
  view: ViewMode;
  navTheme: NavTheme;
  activeCategory: ShopCategory;
  cartCount: number;
  ordersCount: number;
  onGoStory: () => void;
  onOpenShop: (category?: ShopCategory, focusSearch?: boolean) => void;
  onOpenCart: () => void;
  onOpenOrders: () => void;
  onOpenBranches: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  view,
  navTheme,
  activeCategory,
  cartCount,
  ordersCount,
  onGoStory,
  onOpenShop,
  onOpenCart,
  onOpenOrders,
  onOpenBranches,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Spec §8: instant colour switch without transition in story mode; warm cream in shop mode
  const effectiveTheme: NavTheme = view === 'shop' ? 'cream' : navTheme;
  const bgColor =
    effectiveTheme === 'dark'
      ? '#1A0807'
      : effectiveTheme === 'cream2'
      ? '#F8F1E7'
      : '#F2E8DA';
  const textColor = effectiveTheme === 'dark' ? '#F6EADB' : '#2A0F0D';

  const handleMobileAction = (fn: () => void) => {
    setMobileMenuOpen(false);
    fn();
  };

  return (
    <>
      <nav
        className="mh-nav"
        aria-label="التنقل الرئيسي"
        style={{
          backgroundColor: bgColor,
          color: textColor,
        }}
      >
        {/* Mobile Burger (spec §10) */}
        <button
          type="button"
          className="mh-burger"
          aria-label="فتح القائمة"
          onClick={() => setMobileMenuOpen(true)}
        >
          <span />
          <span />
          <span />
        </button>

        {/* Right Links (RTL Start, spec §4) */}
        <div className="mh-nav-links-r">
          <button
            type="button"
            className="mh-nav-link"
            data-active={view === 'shop' && activeCategory === 'all' ? 'true' : 'false'}
            onClick={() => onOpenShop('all')}
          >
            المتجر
          </button>
          <button
            type="button"
            className="mh-nav-link"
            data-active={view === 'shop' && activeCategory === 'filled-bars' ? 'true' : 'false'}
            onClick={() => onOpenShop('filled-bars')}
          >
            الألواح
          </button>
          <button
            type="button"
            className="mh-nav-link"
            data-active={view === 'shop' && activeCategory === 'gift-boxes' ? 'true' : 'false'}
            onClick={() => onOpenShop('gift-boxes')}
          >
            الهدايا
          </button>
          <button
            type="button"
            className="mh-nav-link"
            data-active={view === 'story' ? 'true' : 'false'}
            onClick={onGoStory}
          >
            القصة
          </button>
        </div>

        {/* Centered Brand Logo in Professional Ruq'ah (spec §4) */}
        <button
          type="button"
          className="mh-nav-logo"
          onClick={onGoStory}
          aria-label="العودة إلى قصة دار موريلو"
        >
          <span className="mh-nav-logo-title">دار موريلو</span>
          <span className="mh-nav-logo-sub">شوكولاتة وكرز فاخر</span>
        </button>

        {/* Left Links (RTL End, spec §4) */}
        <div className="mh-nav-links-l">
          <button type="button" className="mh-nav-link" onClick={onOpenOrders}>
            طلباتي{ordersCount > 0 ? ` (${ordersCount})` : ''}
          </button>
          <button type="button" className="mh-nav-link" onClick={onOpenBranches}>
            فروعنا
          </button>
        </div>

        {/* Search & Shopping Bag Icons (exact SVG paths per spec §4) */}
        <div className="mh-nav-icons">
          <button
            type="button"
            className="mh-nav-icon-btn"
            aria-label="بحث في المنتجات"
            onClick={() => onOpenShop('all', true)}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-full h-full"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <line x1="15.2" y1="15.2" x2="21" y2="21" />
            </svg>
          </button>

          <button
            type="button"
            className="mh-nav-icon-btn"
            aria-label={`حقيبة التسوق (${cartCount} منتج)`}
            onClick={onOpenCart}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-full h-full"
            >
              <path d="M5 8h14l-1 13H6z" />
              <path d="M9 8V6a3 3 0 016 0v2" />
            </svg>
            {cartCount > 0 && (
              <span
                className="tabular-nums absolute -top-1.5 -left-2 min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-semibold flex items-center justify-center leading-none"
                style={{
                  backgroundColor: effectiveTheme === 'dark' ? '#F6EADB' : '#8E2A2C',
                  color: effectiveTheme === 'dark' ? '#1A0807' : '#F8EDE3',
                }}
              >
                {cartCount}
              </span>
            )}
          </button>
        </div>

        {/* Two hairline rules leaving a gap under centered logo (spec §4) */}
        <div className="mh-nav-rule-r" />
        <div className="mh-nav-rule-l" />
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#1A0807]/60 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[82vw] max-w-[320px] h-full bg-[#F8F1E7] text-[#2A0F0D] p-6 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#2A0F0D]/15">
                <div>
                  <div className="font-ruqaa text-2xl font-bold leading-snug">دار موريلو</div>
                  <div className="text-xs text-[#2A0F0D]/65">شوكولاتة وكرز فاخر</div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="إغلاق القائمة"
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#2A0F0D]/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-6 flex flex-col gap-1">
                {[
                  { label: 'القصة التفاعلية', action: onGoStory, active: view === 'story' },
                  {
                    label: 'المتجر الكامل',
                    action: () => onOpenShop('all'),
                    active: view === 'shop' && activeCategory === 'all',
                  },
                  {
                    label: 'الألواح المحشوة',
                    action: () => onOpenShop('filled-bars'),
                    active: view === 'shop' && activeCategory === 'filled-bars',
                  },
                  {
                    label: 'الإصدارات الخاصة',
                    action: () => onOpenShop('signature'),
                    active: view === 'shop' && activeCategory === 'signature',
                  },
                  {
                    label: 'بونبون وترافل',
                    action: () => onOpenShop('truffles'),
                    active: view === 'shop' && activeCategory === 'truffles',
                  },
                  {
                    label: 'صناديق الهدايا',
                    action: () => onOpenShop('gift-boxes'),
                    active: view === 'shop' && activeCategory === 'gift-boxes',
                  },
                  {
                    label: `طلباتي${ordersCount > 0 ? ` (${ordersCount})` : ''}`,
                    action: onOpenOrders,
                    active: false,
                  },
                  { label: 'فروعنا في مصر', action: onOpenBranches, active: false },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleMobileAction(item.action)}
                    className={`w-full text-right py-3 px-3 rounded-lg text-base font-medium transition-colors cursor-pointer ${
                      item.active
                        ? 'bg-[#8E2A2C] text-[#F8EDE3]'
                        : 'hover:bg-[#2A0F0D]/5 text-[#2A0F0D]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#2A0F0D]/15 text-xs text-[#2A0F0D]/70 leading-relaxed">
              توصيل مبرد لجميع محافظات مصر · الدفع عبر إنستا باي، المحافظ الإلكترونية، ميزة، فاليو أو عند الاستلام.
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
