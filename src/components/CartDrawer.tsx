import React, { useState } from 'react';
import { X, Minus, Plus, Trash2, ShoppingBag, Tag } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD_EGP, formatEgp } from '../data/products';
import { CartItem } from '../types/shop';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  promoCode: string;
  discountPercent: number;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onApplyPromo: (code: string) => { ok: boolean; message: string };
  onCheckout: () => void;
  onBrowseShop: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  promoCode,
  discountPercent,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onApplyPromo,
  onCheckout,
  onBrowseShop,
}) => {
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoStatus, setPromoStatus] = useState<{ ok: boolean; message: string } | null>(null);

  if (!open) return null;

  const subtotal = items.reduce((s, item) => s + item.unitPriceEgp * item.quantity, 0);
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD_EGP - afterDiscount);
  const freeProgress = Math.min(100, (afterDiscount / FREE_SHIPPING_THRESHOLD_EGP) * 100);

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onApplyPromo(promoInput);
    setPromoStatus(res);
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="حقيبة التسوق"
    >
      <div
        className="fixed inset-0 bg-[#1A0807]/60 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-[440px] h-full bg-[#F8F1E7] text-[#2A0F0D] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#2A0F0D]/12 flex items-center justify-between">
          <div>
            <h2 className="font-ruqaa text-2xl font-bold leading-snug">حقيبة التسوق</h2>
            <p className="text-xs text-[#2A0F0D]/60 tabular-nums">
              {items.reduce((s, i) => s + i.quantity, 0)} قطعة مختارة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق حقيبة التسوق"
            className="w-10 h-10 rounded-full hover:bg-[#2A0F0D]/10 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Chilled Shipping Progress */}
        {items.length > 0 && (
          <div className="px-6 py-3.5 bg-[#F2E8DA] border-b border-[#2A0F0D]/10">
            <div className="text-xs font-medium text-[#2A0F0D] tabular-nums">
              {remainingForFree === 0 ? (
                <span className="text-[#8E2A2C] font-semibold">
                  مبروك! حصلت على شحن مبرد مجاني داخل مصر
                </span>
              ) : (
                <span>
                  أضف منتجات بقيمة{' '}
                  <strong className="text-[#8E2A2C]">{formatEgp(remainingForFree)}</strong> للحصول
                  على شحن مبرد مجاني
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#2A0F0D]/12 overflow-hidden">
              <div
                className="h-full bg-[#8E2A2C] transition-all duration-300"
                style={{ width: `${freeProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#2A0F0D]/30 mb-3" />
              <p className="font-ruqaa text-2xl text-[#2A0F0D]">حقيبتك فارغة حالياً</p>
              <p className="text-sm text-[#2A0F0D]/65 mt-1.5 max-w-[26ch]">
                تصفح تشكيلة ألواح الشوكولاتة المحشوة وصناديق الهدايا الفاخرة.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseShop();
                }}
                className="mt-6 h-11 px-7 rounded-full bg-[#8E2A2C] hover:bg-[#7A2224] text-[#F8EDE3] text-sm font-semibold cursor-pointer"
              >
                تصفح المتجر
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#2A0F0D]/10">
              {items.map((item) => (
                <li key={item.key} className="py-4 flex gap-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-cover bg-[#EADCC8] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm text-[#2A0F0D] leading-snug">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        aria-label="حذف المنتج"
                        onClick={() => onRemoveItem(item.key)}
                        className="text-[#2A0F0D]/45 hover:text-[#8E2A2C] p-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-xs text-[#2A0F0D]/60 mt-0.5">
                      {item.variantLabel}
                      {item.giftWrap ? ' · تغليف هدايا مخملي' : ''}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center h-8 rounded-full border border-[#2A0F0D]/18 bg-[#F2E8DA] px-1">
                        <button
                          type="button"
                          aria-label="زيادة"
                          onClick={() => onUpdateQty(item.key, 1)}
                          className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-[#2A0F0D]/10 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="إنقاص"
                          onClick={() => onUpdateQty(item.key, -1)}
                          className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-[#2A0F0D]/10 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-sm font-bold text-[#2A0F0D] tabular-nums">
                        {formatEgp(item.unitPriceEgp * item.quantity)}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Promo & Checkout Footer */}
        {items.length > 0 && (
          <div className="p-6 border-t border-[#2A0F0D]/12 bg-[#F2E8DA] space-y-4">
            <form onSubmit={handlePromoSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-[#2A0F0D]/45 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="كود الخصم (جرّب MORELLO10)"
                  className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#F8F1E7] border border-[#2A0F0D]/15 text-xs text-[#2A0F0D] placeholder:text-[#2A0F0D]/45 focus:outline-none focus:border-[#8E2A2C]"
                />
              </div>
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-[#2A0F0D] text-[#F6EADB] text-xs font-semibold hover:bg-[#2A0F0D]/90 cursor-pointer whitespace-nowrap"
              >
                تطبيق
              </button>
            </form>

            {promoStatus && (
              <div
                className={`text-xs ${
                  promoStatus.ok ? 'text-[#2A0F0D] font-medium' : 'text-[#8E2A2C]'
                }`}
              >
                {promoStatus.message}
              </div>
            )}

            <div className="space-y-1.5 text-sm tabular-nums">
              <div className="flex items-center justify-between text-[#2A0F0D]/75">
                <span>المجموع الفرعي</span>
                <span>{formatEgp(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-[#8E2A2C] font-medium">
                  <span>خصم ({discountPercent}%)</span>
                  <span>−{formatEgp(discountAmount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-base font-bold text-[#2A0F0D] pt-2 border-t border-[#2A0F0D]/12">
                <span>الإجمالي قبل الشحن</span>
                <span>{formatEgp(afterDiscount)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="w-full h-12 rounded-full bg-[#8E2A2C] hover:bg-[#7A2224] text-[#F8EDE3] font-semibold text-sm transition-colors cursor-pointer"
            >
              إتمام الطلب واختيار وسيلة الدفع
            </button>
            <div className="text-[11px] text-center text-[#2A0F0D]/60">
              يدعم إنستا باي · فودافون كاش · بطاقات ميزة وفيزا · فاليو · الدفع عند الاستلام
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
