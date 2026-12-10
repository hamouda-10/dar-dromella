import React, { useState } from 'react';
import {
  X,
  Check,
  Copy,
  CreditCard,
  Smartphone,
  Banknote,
  Building2,
  CalendarClock,
  ArrowRight,
  CheckCircle2,
  Truck,
} from 'lucide-react';
import {
  COD_FEE_EGP,
  EGYPT_GOVERNORATES,
  FREE_SHIPPING_THRESHOLD_EGP,
  formatEgp,
} from '../data/products';
import { CartItem, OrderRecord, PaymentMethodId } from '../types/shop';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  discountPercent: number;
  onClose: () => void;
  onOrderConfirmed: (order: OrderRecord) => void;
}

const PAYMENT_OPTIONS: {
  id: PaymentMethodId;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'instapay',
    title: 'إنستا باي (InstaPay)',
    subtitle: 'تحويل فوري بالجنيه المصري بدون أي رسوم إضافية',
    icon: Building2,
  },
  {
    id: 'wallet',
    title: 'المحافظ الإلكترونية',
    subtitle: 'فودافون كاش · اتصالات كاش · أورنج كاش · WE Pay',
    icon: Smartphone,
  },
  {
    id: 'card',
    title: 'بطاقة بنكية (ميزة / فيزا / ماستركارد)',
    subtitle: 'دفع إلكتروني آمن ومشفّر ببطاقات البنوك المصرية والعالمية',
    icon: CreditCard,
  },
  {
    id: 'valu',
    title: 'تقسيط فاليو (valU)',
    subtitle: 'قسّط طلبك بالجنيه المصري على ٣ أو ٦ أو ١٢ شهراً',
    icon: CalendarClock,
  },
  {
    id: 'cod',
    title: 'الدفع عند الاستلام',
    subtitle: `ادفع نقداً أو بالبطاقة لدى المندوب (+${formatEgp(COD_FEE_EGP)} رسوم تحصيل)`,
    icon: Banknote,
  },
];

const WALLET_PROVIDERS = ['فودافون كاش', 'اتصالات كاش', 'أورنج كاش', 'WE Pay'];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  items,
  discountPercent,
  onClose,
  onOrderConfirmed,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Egypt Shipping info
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState(EGYPT_GOVERNORATES[0].name);
  const [address, setAddress] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [formError, setFormError] = useState('');

  // Step 2: Payment details
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('instapay');
  const [instaRef, setInstaRef] = useState('');
  const [copiedIpa, setCopiedIpa] = useState(false);

  const [walletProvider, setWalletProvider] = useState(WALLET_PROVIDERS[0]);
  const [walletNumber, setWalletNumber] = useState('');

  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [valuPhone, setValuPhone] = useState('');
  const [valuMonths, setValuMonths] = useState<3 | 6 | 12>(6);

  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  if (!open) return null;

  const govInfo =
    EGYPT_GOVERNORATES.find((g) => g.name === governorate) || EGYPT_GOVERNORATES[0];

  const subtotal = items.reduce((s, i) => s + i.unitPriceEgp * i.quantity, 0);
  const discountEgp = Math.round((subtotal * discountPercent) / 100);
  const afterDiscount = Math.max(0, subtotal - discountEgp);
  const shippingEgp = afterDiscount >= FREE_SHIPPING_THRESHOLD_EGP ? 0 : govInfo.feeEgp;
  const codFeeEgp = paymentMethod === 'cod' ? COD_FEE_EGP : 0;
  const totalEgp = afterDiscount + shippingEgp + codFeeEgp;

  const validateEgyptPhone = (val: string) => /^01[0125][0-9]{8}$/.test(val.replace(/\s|-/g, ''));

  const handleNextToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (customerName.trim().length < 3) {
      setFormError('يرجى كتابة الاسم الثلاثي أو الكامل للمستلم.');
      return;
    }
    if (!validateEgyptPhone(phone)) {
      setFormError('يرجى إدخال رقم موبايل مصري صحيح مكوّن من ١١ رقماً (يبدأ بـ 010 أو 011 أو 012 أو 015).');
      return;
    }
    if (address.trim().length < 8) {
      setFormError('يرجى إدخال العنوان بالتفصيل (المنطقة، الشارع، رقم العمارة).');
      return;
    }
    setFormError('');
    setStep(2);
  };

  const handleCopyIpa = () => {
    navigator.clipboard?.writeText('morellohouse@instapay').catch(() => {});
    setCopiedIpa(true);
    window.setTimeout(() => setCopiedIpa(false), 1800);
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    let paymentMeta = '';

    if (paymentMethod === 'instapay') {
      if (instaRef.trim().length < 4) {
        setFormError('يرجى إدخال رقم العملية أو اسم حساب إنستا باي المُحوّل منه.');
        return;
      }
      paymentMeta = `مرجع إنستا باي: ${instaRef.trim()}`;
    } else if (paymentMethod === 'wallet') {
      if (!validateEgyptPhone(walletNumber)) {
        setFormError('يرجى إدخال رقم محفظة إلكترونية مصري صحيح (١١ رقماً).');
        return;
      }
      paymentMeta = `${walletProvider} (${walletNumber.trim()})`;
    } else if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 16) {
        setFormError('يرجى إدخال رقم بطاقة ميزة أو فيزا/ماستركارد مكوّن من ١٦ رقماً.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim()) || cardCvv.trim().length < 3) {
        setFormError('يرجى التحقق من تاريخ الانتهاء (MM/YY) ورمز الأمان CVV.');
        return;
      }
      paymentMeta = `بطاقة تنتهي بـ ${digits.slice(-4)}`;
    } else if (paymentMethod === 'valu') {
      if (!validateEgyptPhone(valuPhone)) {
        setFormError('يرجى إدخال رقم الهاتف المسجل في حساب فاليو (valU).');
        return;
      }
      const monthly = Math.ceil(totalEgp / valuMonths);
      paymentMeta = `تقسيط فاليو لمدة ${valuMonths} شهور (${formatEgp(monthly)} / شهر)`;
    } else {
      paymentMeta = 'تحصيل نقدي أو بالبطاقة عند باب المنزل';
    }

    setFormError('');
    const chosen = PAYMENT_OPTIONS.find((p) => p.id === paymentMethod)!;
    const orderId = `MH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const order: OrderRecord = {
      id: orderId,
      createdAt: new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      customerName: customerName.trim(),
      phone: phone.trim(),
      governorate,
      address: address.trim(),
      giftMessage: giftMessage.trim() || undefined,
      paymentMethod,
      paymentLabel: chosen.title,
      paymentMeta,
      items: [...items],
      subtotalEgp: subtotal,
      discountEgp,
      shippingEgp,
      codFeeEgp,
      totalEgp,
      estimatedDelivery: govInfo.eta,
      status: 'تم تأكيد الطلب — جارٍ التجهيز المبرّد',
    };

    setConfirmedOrder(order);
    onOrderConfirmed(order);
    setStep(3);
  };

  const handleCloseAll = () => {
    setStep(1);
    setFormError('');
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="إتمام الطلب"
    >
      <div
        className="fixed inset-0 bg-[#1A0807]/70 backdrop-blur-[2px]"
        onClick={handleCloseAll}
      />

      <div className="relative z-10 w-full max-w-[820px] max-h-[92vh] overflow-y-auto bg-[#F8F1E7] text-[#2A0F0D] rounded-2xl border border-[#2A0F0D]/15 shadow-2xl">
        {/* Top Bar */}
        <div className="sticky top-0 z-10 bg-[#F8F1E7] px-6 py-4 border-b border-[#2A0F0D]/12 flex items-center justify-between">
          <div>
            <h2 className="font-ruqaa text-2xl sm:text-3xl font-bold leading-snug">
              {step === 3 ? 'تأكيد الطلب' : 'إتمام الطلب والشحن المبرّد'}
            </h2>
            {step < 3 && (
              <div className="flex items-center gap-2 text-xs text-[#2A0F0D]/65 mt-0.5">
                <span className={step === 1 ? 'text-[#8E2A2C] font-semibold' : ''}>
                  ١. بيانات التوصيل في مصر
                </span>
                <span>/</span>
                <span className={step === 2 ? 'text-[#8E2A2C] font-semibold' : ''}>
                  ٢. وسيلة الدفع بالجنيه المصري
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleCloseAll}
            aria-label="إغلاق"
            className="w-10 h-10 rounded-full hover:bg-[#2A0F0D]/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {/* STEP 1: Shipping Details */}
          {step === 1 && (
            <form onSubmit={handleNextToPayment} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">الاسم الكامل للمستلم *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثال: أحمد محمود المنشاوي"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F2E8DA]/70 border border-[#2A0F0D]/15 text-sm focus:outline-none focus:border-[#8E2A2C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">رقم الموبايل (مصر) *</label>
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F2E8DA]/70 border border-[#2A0F0D]/15 text-sm text-right tabular-nums focus:outline-none focus:border-[#8E2A2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">المحافظة *</label>
                  <select
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F2E8DA]/70 border border-[#2A0F0D]/15 text-sm focus:outline-none focus:border-[#8E2A2C] cursor-pointer"
                  >
                    {EGYPT_GOVERNORATES.map((g) => (
                      <option key={g.name} value={g.name}>
                        {g.name} ({afterDiscount >= FREE_SHIPPING_THRESHOLD_EGP ? 'شحن مجاني' : formatEgp(g.feeEgp)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end">
                  <div className="w-full h-11 px-3.5 rounded-xl bg-[#F2E8DA] border border-[#2A0F0D]/10 flex items-center gap-2 text-xs text-[#2A0F0D]/80">
                    <Truck className="w-4 h-4 text-[#8E2A2C] shrink-0" />
                    <span>{govInfo.eta}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">العنوان التفصيلي *</label>
                <textarea
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="الحي / المنطقة، اسم الشارع، رقم العمارة والشقة، أقرب علامة مميزة..."
                  className="w-full p-3.5 rounded-xl bg-[#F2E8DA]/70 border border-[#2A0F0D]/15 text-sm focus:outline-none focus:border-[#8E2A2C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  رسالة بطاقة الإهداء (اختياري)
                </label>
                <input
                  type="text"
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="اكتب عبارة قصيرة نطبعها بخط أنيق داخل الطلب..."
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F2E8DA]/70 border border-[#2A0F0D]/15 text-sm focus:outline-none focus:border-[#8E2A2C]"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-[#8E2A2C]/10 border border-[#8E2A2C]/30 text-xs font-medium text-[#8E2A2C]">
                  {formError}
                </div>
              )}

              {/* Order Mini Summary */}
              <div className="p-4 rounded-xl bg-[#F2E8DA] border border-[#2A0F0D]/10 flex flex-wrap items-center justify-between gap-3 text-sm tabular-nums">
                <div>
                  <span className="text-[#2A0F0D]/70">المنتجات ({items.reduce((s, i) => s + i.quantity, 0)}) + الشحن المبرّد: </span>
                  <strong className="text-base text-[#2A0F0D] mr-1">
                    {formatEgp(afterDiscount + shippingEgp)}
                  </strong>
                </div>
                <button
                  type="submit"
                  className="h-11 px-7 rounded-full bg-[#8E2A2C] hover:bg-[#7A2224] text-[#F8EDE3] font-semibold text-sm transition-colors cursor-pointer"
                >
                  المتابعة لاختيار الدفع
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: Egyptian Payment Options */}
          {step === 2 && (
            <form onSubmit={handleConfirmOrder} className="space-y-6">
              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  setStep(1);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2A0F0D]/70 hover:text-[#2A0F0D] cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>تعديل بيانات التوصيل ({governorate})</span>
              </button>

              <div className="space-y-2.5">
                {PAYMENT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <div
                      key={opt.id}
                      className={`rounded-xl border transition-colors ${
                        active
                          ? 'border-[#8E2A2C] bg-[#F2E8DA]'
                          : 'border-[#2A0F0D]/14 bg-[#F8F1E7] hover:border-[#2A0F0D]/30'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod(opt.id);
                          setFormError('');
                        }}
                        className="w-full p-4 flex items-center justify-between gap-3 text-right cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[#8E2A2C] text-[#F8EDE3]'
                                : 'bg-[#2A0F0D]/8 text-[#2A0F0D]'
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-[#2A0F0D]">{opt.title}</div>
                            <div className="text-xs text-[#2A0F0D]/65 mt-0.5">{opt.subtitle}</div>
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            active ? 'border-[#8E2A2C] bg-[#8E2A2C] text-[#F8EDE3]' : 'border-[#2A0F0D]/30'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                        </div>
                      </button>

                      {/* Method-specific Egyptian Payment Fields */}
                      {active && (
                        <div className="px-4 pb-4 pt-2 border-t border-[#2A0F0D]/10">
                          {opt.id === 'instapay' && (
                            <div className="space-y-3 text-xs">
                              <div className="p-3 rounded-lg bg-[#F8F1E7] border border-[#2A0F0D]/12 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <div className="text-[#2A0F0D]/65">حساب دار موريلو على إنستا باي (IPA):</div>
                                  <div className="font-bold text-sm text-[#2A0F0D] mt-0.5" dir="ltr">
                                    morellohouse@instapay
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={handleCopyIpa}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2A0F0D] text-[#F6EADB] text-xs font-medium cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>{copiedIpa ? 'تم النسخ' : 'نسخ العنوان'}</span>
                                </button>
                              </div>
                              <div>
                                <label className="block font-semibold mb-1.5">
                                  رقم مرجع التحويل أو حسابك على إنستا باي *
                                </label>
                                <input
                                  type="text"
                                  value={instaRef}
                                  onChange={(e) => setInstaRef(e.target.value)}
                                  placeholder="مثال: ahmed@instapay أو رقم العملية المرجعي"
                                  className="w-full h-10 px-3 rounded-lg bg-[#F8F1E7] border border-[#2A0F0D]/15 text-sm focus:outline-none focus:border-[#8E2A2C]"
                                />
                              </div>
                            </div>
                          )}

                          {opt.id === 'wallet' && (
                            <div className="space-y-3 text-xs">
                              <div className="flex flex-wrap gap-2">
                                {WALLET_PROVIDERS.map((prov) => (
                                  <button
                                    key={prov}
                                    type="button"
                                    onClick={() => setWalletProvider(prov)}
                                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                                      walletProvider === prov
                                        ? 'bg-[#2A0F0D] text-[#F6EADB] border-[#2A0F0D]'
                                        : 'bg-[#F8F1E7] text-[#2A0F0D] border-[#2A0F0D]/15'
                                    }`}
                                  >
                                    {prov}
                                  </button>
                                ))}
                              </div>
                              <div>
                                <label className="block font-semibold mb-1.5">
                                  رقم محفظة {walletProvider} *
                                </label>
                                <input
                                  type="tel"
                                  dir="ltr"
                                  value={walletNumber}
                                  onChange={(e) => setWalletNumber(e.target.value)}
                                  placeholder="010xxxxxxxx"
                                  className="w-full h-10 px-3 rounded-lg bg-[#F8F1E7] border border-[#2A0F0D]/15 text-sm text-right tabular-nums focus:outline-none focus:border-[#8E2A2C]"
                                />
                              </div>
                            </div>
                          )}

                          {opt.id === 'card' && (
                            <div className="space-y-3 text-xs">
                              <div>
                                <label className="block font-semibold mb-1.5">
                                  رقم البطاقة (ميزة / فيزا / ماستركارد) *
                                </label>
                                <input
                                  type="text"
                                  dir="ltr"
                                  maxLength={19}
                                  value={cardNumber}
                                  onChange={(e) => {
                                    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
                                    setCardNumber(raw.replace(/(\d{4})(?=\d)/g, '$1 '));
                                  }}
                                  placeholder="5078 0300 1234 5678"
                                  className="w-full h-10 px-3 rounded-lg bg-[#F8F1E7] border border-[#2A0F0D]/15 text-sm text-right tabular-nums focus:outline-none focus:border-[#8E2A2C]"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block font-semibold mb-1.5">تاريخ الانتهاء *</label>
                                  <input
                                    type="text"
                                    dir="ltr"
                                    maxLength={5}
                                    value={cardExpiry}
                                    onChange={(e) => {
                                      const v = e.target.value.replace(/\D/g, '').slice(0, 4);
                                      setCardExpiry(v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v);
                                    }}
                                    placeholder="08/28"
                                    className="w-full h-10 px-3 rounded-lg bg-[#F8F1E7] border border-[#2A0F0D]/15 text-sm text-right tabular-nums focus:outline-none focus:border-[#8E2A2C]"
                                  />
                                </div>
                                <div>
                                  <label className="block font-semibold mb-1.5">رمز الأمان CVV *</label>
                                  <input
                                    type="password"
                                    dir="ltr"
                                    maxLength={4}
                                    value={cardCvv}
                                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                    placeholder="123"
                                    className="w-full h-10 px-3 rounded-lg bg-[#F8F1E7] border border-[#2A0F0D]/15 text-sm text-right tabular-nums focus:outline-none focus:border-[#8E2A2C]"
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {opt.id === 'valu' && (
                            <div className="space-y-3 text-xs">
                              <div className="grid grid-cols-3 gap-2 tabular-nums">
                                {([3, 6, 12] as const).map((m) => (
                                  <button
                                    key={m}
                                    type="button"
                                    onClick={() => setValuMonths(m)}
                                    className={`p-2.5 rounded-lg border text-center cursor-pointer ${
                                      valuMonths === m
                                        ? 'bg-[#2A0F0D] text-[#F6EADB] border-[#2A0F0D]'
                                        : 'bg-[#F8F1E7] text-[#2A0F0D] border-[#2A0F0D]/15'
                                    }`}
                                  >
                                    <div className="font-bold">{m} شهور</div>
                                    <div className="opacity-80 mt-0.5">
                                      {formatEgp(Math.ceil(totalEgp / m))}/شهر
                                    </div>
                                  </button>
                                ))}
                              </div>
                              <div>
                                <label className="block font-semibold mb-1.5">
                                  رقم الموبايل المسجل في فاليو (valU) *
                                </label>
                                <input
                                  type="tel"
                                  dir="ltr"
                                  value={valuPhone}
                                  onChange={(e) => setValuPhone(e.target.value)}
                                  placeholder="01xxxxxxxxx"
                                  className="w-full h-10 px-3 rounded-lg bg-[#F8F1E7] border border-[#2A0F0D]/15 text-sm text-right tabular-nums focus:outline-none focus:border-[#8E2A2C]"
                                />
                              </div>
                            </div>
                          )}

                          {opt.id === 'cod' && (
                            <div className="text-xs text-[#2A0F0D]/80 leading-relaxed">
                              سيتواصل معك مندوب الشحن المبرّد قبل الوصول بنصف ساعة. يمكنك السداد
                              نقداً بالجنيه المصري أو عبر ماكينة الفيزا المحمولة لدى المندوب.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-[#8E2A2C]/10 border border-[#8E2A2C]/30 text-xs font-medium text-[#8E2A2C]">
                  {formError}
                </div>
              )}

              {/* Final EGP Breakdown */}
              <div className="p-5 rounded-xl bg-[#1A0807] text-[#F6EADB] space-y-2 text-sm tabular-nums">
                <div className="flex justify-between text-[#F6EADB]/75">
                  <span>المجموع الفرعي</span>
                  <span>{formatEgp(subtotal)}</span>
                </div>
                {discountEgp > 0 && (
                  <div className="flex justify-between text-[#F6EADB]/90">
                    <span>الخصم ({discountPercent}%)</span>
                    <span>−{formatEgp(discountEgp)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#F6EADB]/75">
                  <span>الشحن المبرّد ({governorate})</span>
                  <span>{shippingEgp === 0 ? 'مجاني' : formatEgp(shippingEgp)}</span>
                </div>
                {codFeeEgp > 0 && (
                  <div className="flex justify-between text-[#F6EADB]/75">
                    <span>رسوم الدفع عند الاستلام</span>
                    <span>{formatEgp(codFeeEgp)}</span>
                  </div>
                )}
                <div className="pt-3 mt-2 border-t border-[#F6EADB]/15 flex items-center justify-between text-lg font-bold">
                  <span>الإجمالي المستحق</span>
                  <span>{formatEgp(totalEgp)}</span>
                </div>
                <button
                  type="submit"
                  className="mt-4 w-full h-12 rounded-full bg-[#8E2A2C] hover:bg-[#9E3133] text-[#F8EDE3] font-semibold text-sm transition-colors cursor-pointer"
                >
                  تأكيد الطلب الآن — {formatEgp(totalEgp)}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: Order Confirmed Receipt */}
          {step === 3 && confirmedOrder && (
            <div className="text-center py-4 space-y-6">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#8E2A2C]/12 text-[#8E2A2C] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h3 className="font-ruqaa text-3xl sm:text-4xl font-bold text-[#2A0F0D]">
                  شكراً لطلبك من دار موريلو
                </h3>
                <p className="text-sm text-[#2A0F0D]/75 mt-2">
                  رقم الطلب{' '}
                  <strong className="text-[#8E2A2C] tabular-nums" dir="ltr">
                    #{confirmedOrder.id}
                  </strong>{' '}
                  — {confirmedOrder.status}
                </p>
              </div>

              <div className="text-right bg-[#F2E8DA] border border-[#2A0F0D]/12 rounded-2xl p-5 space-y-3 text-sm">
                <div className="flex justify-between gap-2 pb-2 border-b border-[#2A0F0D]/10">
                  <span className="text-[#2A0F0D]/65">المستلم:</span>
                  <span className="font-semibold">{confirmedOrder.customerName}</span>
                </div>
                <div className="flex justify-between gap-2 pb-2 border-b border-[#2A0F0D]/10">
                  <span className="text-[#2A0F0D]/65">العنوان:</span>
                  <span className="font-medium text-left">
                    {confirmedOrder.governorate} — {confirmedOrder.address}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pb-2 border-b border-[#2A0F0D]/10">
                  <span className="text-[#2A0F0D]/65">موعد التوصيل المتوقع:</span>
                  <span className="font-medium">{confirmedOrder.estimatedDelivery}</span>
                </div>
                <div className="flex justify-between gap-2 pb-2 border-b border-[#2A0F0D]/10">
                  <span className="text-[#2A0F0D]/65">وسيلة الدفع:</span>
                  <span className="font-semibold">
                    {confirmedOrder.paymentLabel}
                    {confirmedOrder.paymentMeta ? ` (${confirmedOrder.paymentMeta})` : ''}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-1 text-base font-bold tabular-nums">
                  <span>الإجمالي المدفوع / المستحق:</span>
                  <span className="text-[#8E2A2C]">{formatEgp(confirmedOrder.totalEgp)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleCloseAll}
                  className="h-11 px-8 rounded-full bg-[#2A0F0D] text-[#F6EADB] font-semibold text-sm cursor-pointer"
                >
                  العودة إلى المتجر
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
