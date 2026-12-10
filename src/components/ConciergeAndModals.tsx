import React from 'react';
import { X, MapPin, Clock, Phone, Package, Snowflake, ShieldCheck, Gift } from 'lucide-react';
import { formatEgp } from '../data/products';
import { OrderRecord } from '../types/shop';

interface ConciergeModalProps {
  open: boolean;
  onClose: () => void;
  onOpenShop: () => void;
}

export const ConciergeModal: React.FC<ConciergeModalProps> = ({
  open,
  onClose,
  onOpenShop,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-start p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="خدمة عملاء دار موريلو"
    >
      <div
        className="fixed inset-0 bg-[#1A0807]/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[390px] bg-[#F8F1E7] text-[#2A0F0D] rounded-2xl border border-[#2A0F0D]/15 shadow-2xl overflow-hidden">
        <div className="bg-[#2A0F0D] text-[#F6EADB] px-5 py-4 flex items-center justify-between">
          <div>
            <div className="font-ruqaa text-2xl font-bold leading-snug">خدمة ضيوف دار موريلو</div>
            <div className="text-xs text-[#F6EADB]/75">نرد على استفساراتكم يومياً ١٠ ص – ١١ م</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full hover:bg-[#F6EADB]/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Snowflake className="w-4 h-4 text-[#8E2A2C] mt-1 shrink-0" />
              <div>
                <div className="font-semibold">كيف يصل الطلب في الصيف؟</div>
                <p className="text-xs text-[#2A0F0D]/70 leading-relaxed mt-0.5">
                  تُشحن جميع الطلبات في عبوات حرارية معزولة مع جل تبريد يحفظ الشوكولاتة في درجة
                  مثالية حتى باب منزلك.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#8E2A2C] mt-1 shrink-0" />
              <div>
                <div className="font-semibold">هل شراب الكرز خالٍ من الكحول؟</div>
                <p className="text-xs text-[#2A0F0D]/70 leading-relaxed mt-0.5">
                  نعم ١٠٠٪ — نستخدم عصارة كرز موريلو الطبيعية المركّزة المحضّرة خصيصاً لدار
                  موريلو في مصر بدون أي كحول أو مواد حافظة.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Gift className="w-4 h-4 text-[#8E2A2C] mt-1 shrink-0" />
              <div>
                <div className="font-semibold">طلبات الشركات والمناسبات</div>
                <p className="text-xs text-[#2A0F0D]/70 leading-relaxed mt-0.5">
                  نجهز صناديق إهداء مخصصة للمناسبات والشركات مع طباعة شعارك أو رسالتك الخاصة.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#2A0F0D]/12 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-[#2A0F0D]/80">
              <Phone className="w-4 h-4 text-[#8E2A2C]" />
              <span className="font-semibold tabular-nums" dir="ltr">
                19482 / +20 100 842 9900
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenShop();
              }}
              className="px-4 py-2 rounded-full bg-[#8E2A2C] text-[#F8EDE3] font-semibold cursor-pointer"
            >
              تصفح المتجر
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface OrdersModalProps {
  open: boolean;
  orders: OrderRecord[];
  onClose: () => void;
  onOpenShop: () => void;
}

export const OrdersModal: React.FC<OrdersModalProps> = ({
  open,
  orders,
  onClose,
  onOpenShop,
}) => {
  if (!open) return null;

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="طلباتي السابقة"
    >
      <div
        className="fixed inset-0 bg-[#1A0807]/65 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[680px] max-h-[85vh] overflow-y-auto bg-[#F8F1E7] text-[#2A0F0D] rounded-2xl border border-[#2A0F0D]/15 shadow-2xl">
        <div className="sticky top-0 bg-[#F8F1E7] px-6 py-4 border-b border-[#2A0F0D]/12 flex items-center justify-between">
          <h2 className="font-ruqaa text-2xl sm:text-3xl font-bold leading-snug">طلباتي</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 rounded-full hover:bg-[#2A0F0D]/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {orders.length === 0 ? (
            <div className="py-12 text-center">
              <Package className="w-10 h-10 mx-auto text-[#2A0F0D]/30 mb-3" />
              <p className="font-ruqaa text-2xl">لا توجد طلبات مسجلة بعد</p>
              <p className="text-sm text-[#2A0F0D]/65 mt-1">
                بمجرد إتمام أول طلب ستظهر هنا فاتورتك وحالة الشحن المبرّد.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShop();
                }}
                className="mt-5 h-10 px-6 rounded-full bg-[#8E2A2C] text-[#F8EDE3] text-sm font-semibold cursor-pointer"
              >
                ابدأ التسوق الآن
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="p-5 rounded-2xl bg-[#F2E8DA] border border-[#2A0F0D]/12 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2A0F0D]/10">
                    <div>
                      <span className="font-bold text-sm tabular-nums" dir="ltr">
                        #{order.id}
                      </span>
                      <span className="mx-2 text-[#2A0F0D]/40">·</span>
                      <span className="text-xs text-[#2A0F0D]/70">{order.createdAt}</span>
                    </div>
                    <span className="text-xs font-semibold text-[#8E2A2C]">{order.status}</span>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    {order.items.map((it) => (
                      <div key={it.key} className="flex justify-between gap-2 tabular-nums">
                        <span className="text-[#2A0F0D]/85">
                          {it.name} × {it.quantity} ({it.variantLabel})
                        </span>
                        <span className="font-medium">{formatEgp(it.unitPriceEgp * it.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-[#2A0F0D]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#2A0F0D]/75">
                    <span>
                      {order.governorate} · {order.paymentLabel}
                    </span>
                    <span className="text-sm font-bold text-[#2A0F0D] tabular-nums">
                      الإجمالي: {formatEgp(order.totalEgp)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface BranchesModalProps {
  open: boolean;
  onClose: () => void;
}

const BRANCHES = [
  {
    city: 'الزمالك — القاهرة',
    address: '٢٦ شارع البرازيل، أمام السفارة الأسبانية، الزمالك',
    hours: 'يومياً ١٠:٠٠ صباحاً – ١١:٣٠ مساءً',
  },
  {
    city: 'القاهرة الجديدة — التجمع الخامس',
    address: 'كابيتال بروميناد، شارع التسعين الشمالي',
    hours: 'يومياً ١١:٠٠ صباحاً – ١٢:٠٠ منتصف الليل',
  },
  {
    city: 'الشيخ زايد — أركان بلازا',
    address: 'الممشى الشرقي، بوابة ٣، أركان بلازا',
    hours: 'يومياً ١٠:٠٠ صباحاً – ١٢:٠٠ منتصف الليل',
  },
  {
    city: 'الإسكندرية — كفر عبده',
    address: '١٤ شارع سانت جيني، بجوار ميدان سانت جيني، كفر عبده',
    hours: 'يومياً ١١:٠٠ صباحاً – ١١:٠٠ مساءً',
  },
];

export const BranchesModal: React.FC<BranchesModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="فروع دار موريلو"
    >
      <div
        className="fixed inset-0 bg-[#1A0807]/65 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[640px] max-h-[85vh] overflow-y-auto bg-[#F8F1E7] text-[#2A0F0D] rounded-2xl border border-[#2A0F0D]/15 shadow-2xl">
        <div className="px-6 py-4 border-b border-[#2A0F0D]/12 flex items-center justify-between">
          <div>
            <h2 className="font-ruqaa text-2xl sm:text-3xl font-bold leading-snug">
              فروع دار موريلو في مصر
            </h2>
            <p className="text-xs text-[#2A0F0D]/65">زورونا لتجربة التذوق المباشر والشراء الفوري</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 rounded-full hover:bg-[#2A0F0D]/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {BRANCHES.map((b) => (
            <div
              key={b.city}
              className="p-4 rounded-xl bg-[#F2E8DA] border border-[#2A0F0D]/12 space-y-2"
            >
              <div className="font-ruqaa text-xl font-bold text-[#8E2A2C]">{b.city}</div>
              <div className="flex items-start gap-2 text-xs text-[#2A0F0D]/80 leading-relaxed">
                <MapPin className="w-3.5 h-3.5 text-[#2A0F0D]/60 mt-0.5 shrink-0" />
                <span>{b.address}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#2A0F0D]/65">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{b.hours}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
