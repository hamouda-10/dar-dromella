import React, { useEffect, useState } from 'react';
import { X, Minus, Plus, Gift, Check } from 'lucide-react';
import { GIFT_WRAP_FEE_EGP, formatEgp } from '../data/products';
import { Product } from '../types/shop';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (opts: {
    product: Product;
    variantId: string;
    quantity: number;
    giftWrap: boolean;
  }) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onAddToCart,
}) => {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [giftWrap, setGiftWrap] = useState(false);

  useEffect(() => {
    setSelectedVariantId(product?.variants[0]?.id || '');
    setQuantity(1);
    setGiftWrap(false);
  }, [product?.id]);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const unitPrice = activeVariant.priceEgp + (giftWrap ? GIFT_WRAP_FEE_EGP : 0);
  const totalPrice = unitPrice * quantity;

  const handleAdd = () => {
    onAddToCart({
      product,
      variantId: activeVariant.id,
      quantity,
      giftWrap,
    });
    setQuantity(1);
    setGiftWrap(false);
    setSelectedVariantId('');
    onClose();
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="fixed inset-0 bg-[#1A0807]/65 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[960px] max-h-[90vh] overflow-y-auto bg-[#F8F1E7] text-[#2A0F0D] rounded-2xl border border-[#2A0F0D]/15 shadow-2xl grid grid-cols-1 md:grid-cols-12">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 z-20 w-10 h-10 rounded-full bg-[#F8F1E7]/90 hover:bg-[#2A0F0D] hover:text-[#F6EADB] text-[#2A0F0D] flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left/Top Product Photography */}
        <div className="md:col-span-6 bg-[#EADCC8] min-h-[260px] md:min-h-full">
          <img
            src={product.image}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Contiguous Purchase Module */}
        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <div className="text-xs text-[#2A0F0D]/60">
              {product.categoryLabel} · {product.cocoaPercent}
            </div>
            <h2 className="font-ruqaa text-3xl sm:text-4xl font-bold text-[#2A0F0D] mt-2 leading-snug">
              {product.name}
            </h2>
            <div className="mt-3 text-2xl font-bold text-[#8E2A2C] tabular-nums">
              {formatEgp(activeVariant.priceEgp)}
            </div>

            <p className="mt-4 text-sm text-[#2A0F0D]/80 leading-[1.8]">
              {product.description}
            </p>

            {/* Tasting notes as clean typographic text */}
            <div className="mt-4 pt-4 border-t border-[#2A0F0D]/10 text-xs text-[#2A0F0D]/75">
              <span className="font-semibold text-[#2A0F0D]">إيحاءات المذاق: </span>
              {product.tastingNotes.join(' · ')}
            </div>

            {/* Variant Selector */}
            <div className="mt-5">
              <div className="text-xs font-semibold text-[#2A0F0D]/75 mb-2.5">
                اختر الحجم / العبوة
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {product.variants.map((v) => {
                  const selected = v.id === activeVariant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`p-3 rounded-xl border text-right transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#8E2A2C] bg-[#8E2A2C]/8 text-[#2A0F0D]'
                          : 'border-[#2A0F0D]/15 hover:border-[#2A0F0D]/40 bg-[#F2E8DA]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{v.label}</span>
                        {selected && <Check className="w-4 h-4 text-[#8E2A2C] shrink-0" />}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs text-[#2A0F0D]/70 tabular-nums">
                        <span>{v.weight}</span>
                        <span className="font-semibold text-[#2A0F0D]">
                          {formatEgp(v.priceEgp)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Gift Wrap */}
            <label className="mt-4 flex items-center justify-between gap-3 p-3 rounded-xl border border-[#2A0F0D]/12 bg-[#F2E8DA]/50 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={giftWrap}
                  onChange={(e) => setGiftWrap(e.target.checked)}
                  className="w-4 h-4 accent-[#8E2A2C] cursor-pointer"
                />
                <Gift className="w-4 h-4 text-[#8E2A2C]" />
                <span className="text-sm font-medium">تغليف إهداء مخملي مع بطاقة</span>
              </div>
              <span className="text-xs font-semibold text-[#2A0F0D]/75 tabular-nums">
                +{formatEgp(GIFT_WRAP_FEE_EGP)}
              </span>
            </label>

            {/* Ingredients */}
            <details className="mt-4 text-xs text-[#2A0F0D]/70">
              <summary className="cursor-pointer font-semibold text-[#2A0F0D] py-1">
                المكونات ومعلومات الحساسية
              </summary>
              <p className="mt-1.5 leading-relaxed">{product.ingredients}</p>
            </details>
          </div>

          {/* Quantity + Primary Add CTA */}
          <div className="pt-4 border-t border-[#2A0F0D]/12 flex items-center gap-3">
            <div className="inline-flex items-center h-12 rounded-full border border-[#2A0F0D]/20 bg-[#F2E8DA] px-2">
              <button
                type="button"
                aria-label="زيادة الكمية"
                onClick={() => setQuantity((q) => q + 1)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#2A0F0D]/10 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center text-sm font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                aria-label="إنقاص الكمية"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#2A0F0D]/10 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 h-12 px-6 rounded-full bg-[#8E2A2C] hover:bg-[#7A2224] text-[#F8EDE3] font-semibold text-sm transition-colors cursor-pointer tabular-nums"
            >
              أضف إلى السلة — {formatEgp(totalPrice)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
