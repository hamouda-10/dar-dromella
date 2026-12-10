import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Plus, Search, Snowflake, ShieldCheck, CreditCard, Gift } from 'lucide-react';
import { PRODUCTS, FREE_SHIPPING_THRESHOLD_EGP, formatEgp } from '../data/products';
import { Product, ShopCategory } from '../types/shop';

interface ShopViewProps {
  activeCategory: ShopCategory;
  onCategoryChange: (cat: ShopCategory) => void;
  focusSearchTrigger: number;
  onBackToStory: () => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onOpenBranches: () => void;
  onOpenConcierge: () => void;
}

const CATEGORIES: { id: ShopCategory; label: string }[] = [
  { id: 'all', label: 'كل التشكيلة (١٢)' },
  { id: 'filled-bars', label: 'ألواح محشوة' },
  { id: 'signature', label: 'إصدارات خاصة' },
  { id: 'truffles', label: 'بونبون وترافل' },
  { id: 'gift-boxes', label: 'صناديق الهدايا' },
];

type SortOption = 'featured' | 'price-asc' | 'price-desc';

const ProductImage: React.FC<{ src: string; alt: string; name: string }> = ({
  src,
  alt,
  name,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#EADCC8] via-[#F2E8DA] to-[#DFCEB8] flex flex-col items-center justify-center p-6 text-center">
        <span className="font-ruqaa text-2xl text-[#2A0F0D]">{name}</span>
        <span className="text-xs text-[#2A0F0D]/60 mt-2">دار موريلو</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
    />
  );
};

export const ShopView: React.FC<ShopViewProps> = ({
  activeCategory,
  onCategoryChange,
  focusSearchTrigger,
  onBackToStory,
  onSelectProduct,
  onQuickAdd,
  onOpenBranches,
  onOpenConcierge,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSearchTrigger > 0) {
      window.setTimeout(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [focusSearchTrigger]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = PRODUCTS.filter((p) => {
      const catOk = activeCategory === 'all' || p.category === activeCategory;
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.tastingNotes.some((n) => n.toLowerCase().includes(q));
      return catOk && searchOk;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.priceEgp - b.priceEgp);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.priceEgp - a.priceEgp);
    }
    return list;
  }, [activeCategory, searchQuery, sortBy]);

  const handleQuickAddClick = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    onQuickAdd(product);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1100);
  };

  const heroProduct = PRODUCTS[0];

  return (
    <div
      data-lenis-prevent
      className="min-h-screen bg-[#F2E8DA] text-[#2A0F0D]"
      style={{ paddingTop: 'calc(var(--navh, 74px) + 8px)' }}
    >
      {/* Editorial Storefront Hero (compact so catalog peeks above the fold) */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-4 pb-8">
        <div className="mb-4 flex items-center justify-between gap-4 flex-wrap">
          <button
            type="button"
            onClick={onBackToStory}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#2A0F0D]/80 hover:text-[#8E2A2C] transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى القصة التفاعلية</span>
          </button>

          <div className="text-xs sm:text-sm text-[#2A0F0D]/70 tabular-nums">
            شحن مبرد مجاني في مصر للطلبات فوق {formatEgp(FREE_SHIPPING_THRESHOLD_EGP)}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 items-stretch bg-[#F8F1E7] border border-[#2A0F0D]/10 rounded-2xl overflow-hidden">
          <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
            <div>
              <div className="text-xs sm:text-sm font-medium text-[#8E2A2C] mb-2">
                دار موريلو للشوكولاتة الفاخرة · ١٢ صنفاً يدوياً
              </div>
              <h1 className="font-ruqaa text-3xl sm:text-4xl lg:text-[46px] font-bold text-[#2A0F0D] leading-[1.32]">
                تشكيلة ألواح القشرة المجوّفة
              </h1>
              <p className="mt-3.5 text-sm sm:text-[15px] text-[#2A0F0D]/80 leading-[1.75] max-w-[46ch]">
                كل لوح يُصبّ يدوياً من الكاكاو البلجيكي النقي، ويُحشى بحبات الفاكهة الطبيعية أو
                برالين المكسرات المحمصة. مرّر للأسفل لاستكشاف الـ ١٢ منتجاً والطلب بالجنيه
                المصري.
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-[#2A0F0D]/10 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectProduct(heroProduct)}
                className="h-11 px-6 rounded-full bg-[#8E2A2C] hover:bg-[#7A2224] text-[#F8EDE3] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                اطلب لوح موريلو الأصلي — {formatEgp(heroProduct.priceEgp)}
              </button>
              <button
                type="button"
                onClick={() => {
                  onCategoryChange('all');
                  document.getElementById('catalog-grid')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="h-11 px-5 rounded-full border border-[#2A0F0D]/30 hover:border-[#2A0F0D] text-[#2A0F0D] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                تصفح كل المنتجات بالأسفل
              </button>
            </div>
          </div>

          <div
            className="lg:col-span-6 relative h-[240px] sm:h-[280px] lg:h-auto lg:min-h-[340px] cursor-pointer group overflow-hidden bg-[#EADCC8]"
            onClick={() => onSelectProduct(heroProduct)}
          >
            <ProductImage
              src={heroProduct.image}
              alt={heroProduct.name}
              name={heroProduct.name}
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1A0807]/80 via-[#1A0807]/30 to-transparent p-5 text-[#F6EADB]">
              <div className="text-xs opacity-85">المنتج الأيقوني · ٢٢٠ جم</div>
              <div className="font-ruqaa text-2xl mt-0.5">{heroProduct.name}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Collection & Interactive Filters */}
      <section id="catalog-grid" className="max-w-[1280px] mx-auto px-5 sm:px-8 py-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#2A0F0D]/12">
          <div>
            <h2 className="font-ruqaa text-3xl sm:text-4xl font-bold text-[#2A0F0D] leading-snug">
              المتجر الإلكتروني
            </h2>
            <p className="text-sm text-[#2A0F0D]/70 mt-1">
              جميع الأسعار شاملة الضريبة بالجنيه المصري (ج.م)
            </p>
          </div>

          {/* Interactive Filter Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EADCC8]/70 rounded-xl border border-[#2A0F0D]/10"
              role="tablist"
              aria-label="تصنيفات المنتجات"
            >
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onCategoryChange(cat.id)}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#2A0F0D] text-[#F6EADB]'
                        : 'text-[#2A0F0D]/75 hover:text-[#2A0F0D]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Search & Sort Toolbar */}
        <div className="mt-5 mb-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#2A0F0D]/50 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالنكهة أو النوع (كرز، فستق، كراميل، هدايا...)"
              className="w-full h-11 pr-10 pl-4 rounded-xl bg-[#F8F1E7] border border-[#2A0F0D]/15 text-sm text-[#2A0F0D] placeholder:text-[#2A0F0D]/45 focus:outline-none focus:border-[#8E2A2C]"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4">
            <span className="text-xs text-[#2A0F0D]/65 tabular-nums whitespace-nowrap">
              {filteredProducts.length} منتجات
            </span>
            <select
              aria-label="ترتيب المنتجات"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-11 px-3.5 rounded-xl bg-[#F8F1E7] border border-[#2A0F0D]/15 text-sm text-[#2A0F0D] focus:outline-none focus:border-[#8E2A2C] cursor-pointer"
            >
              <option value="featured">الأكثر طلباً</option>
              <option value="price-asc">السعر: من الأقل للأعلى</option>
              <option value="price-desc">السعر: من الأعلى للأقل</option>
            </select>
          </div>
        </div>

        {/* Uniform 3-Column Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-[#F8F1E7] border border-[#2A0F0D]/10 rounded-2xl py-16 px-6 text-center">
            <p className="font-ruqaa text-2xl text-[#2A0F0D]">لم نجد منتجات مطابقة لبحثك</p>
            <p className="text-sm text-[#2A0F0D]/65 mt-2">
              جرّب البحث بكلمة أخرى أو تصفح كل تشكيلة دار موريلو.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onCategoryChange('all');
              }}
              className="mt-5 h-10 px-6 rounded-full bg-[#2A0F0D] text-[#F6EADB] text-sm font-medium cursor-pointer"
            >
              عرض كل المنتجات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredProducts.map((product) => {
              const isAdded = justAddedId === product.id;
              return (
                <article
                  key={product.id}
                  onClick={() => onSelectProduct(product)}
                  className="group bg-[#F8F1E7] border border-[#2A0F0D]/10 rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(42,15,13,0.08)]"
                >
                  {/* 4:3 Uniform Imagery */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EADCC8]">
                    <ProductImage
                      src={product.image}
                      alt={product.name}
                      name={product.name}
                    />
                  </div>

                  {/* Clean Metadata & Price Baseline */}
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#2A0F0D]/60">
                        <span>
                          {product.categoryLabel} · {product.weight}
                        </span>
                        {product.tag && (
                          <span className="text-[#8E2A2C] font-medium">{product.tag}</span>
                        )}
                      </div>

                      <h3 className="font-ruqaa text-2xl font-bold text-[#2A0F0D] mt-2 leading-snug group-hover:text-[#8E2A2C] transition-colors">
                        {product.name}
                      </h3>

                      <p className="text-sm text-[#2A0F0D]/72 mt-2 leading-relaxed line-clamp-2">
                        {product.subtitle}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#2A0F0D]/10 flex items-center justify-between gap-3">
                      <div className="tabular-nums">
                        <span className="text-lg font-bold text-[#2A0F0D]">
                          {formatEgp(product.priceEgp)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleQuickAddClick(e, product)}
                        className={`h-10 px-4 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                          isAdded
                            ? 'bg-[#2A0F0D] text-[#F6EADB]'
                            : 'bg-[#8E2A2C] hover:bg-[#7A2224] text-[#F8EDE3]'
                        }`}
                      >
                        <Plus className="w-4 h-4" />
                        <span>{isAdded ? 'تمت الإضافة' : 'أضف للسلة'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Craftsmanship, Chilled Delivery & Local Egyptian Payment Assurance */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14">
        <div className="bg-[#1A0807] text-[#F6EADB] rounded-2xl p-8 sm:p-10 lg:p-12">
          <div className="max-w-2xl">
            <div className="text-xs text-[#F6EADB]/65 mb-2">
              ضمان الجودة والتوصيل داخل جمهورية مصر العربية
            </div>
            <h2 className="font-ruqaa text-3xl sm:text-4xl font-bold leading-snug">
              من معملنا المبرّد إلى باب بيتك
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-8 border-t border-[#F6EADB]/12">
            <div>
              <Snowflake className="w-5 h-5 text-[#F6EADB]/80 mb-3" />
              <h3 className="font-semibold text-base mb-1.5">شحن مبرد مضمون</h3>
              <p className="text-sm text-[#F6EADB]/70 leading-relaxed">
                عبوات عازلة للحرارة مع عبوات تبريد تحفظ قرمشة القشرة ونعومة الشوكولاتة في أجواء
                مصر.
              </p>
            </div>
            <div>
              <CreditCard className="w-5 h-5 text-[#F6EADB]/80 mb-3" />
              <h3 className="font-semibold text-base mb-1.5">طرق دفع محلية مرنة</h3>
              <p className="text-sm text-[#F6EADB]/70 leading-relaxed">
                ادفع بالعملة المصرية عبر إنستا باي، فودافون كاش، بطاقات ميزة وفيزا، تقسيط فاليو،
                أو نقداً عند الاستلام.
              </p>
            </div>
            <div>
              <ShieldCheck className="w-5 h-5 text-[#F6EADB]/80 mb-3" />
              <h3 className="font-semibold text-base mb-1.5">مكونات طبيعية حلال ١٠٠٪</h3>
              <p className="text-sm text-[#F6EADB]/70 leading-relaxed">
                شوكولاتة بلجيكية نقية بزبدة الكاكاو الطبيعية وشراب كرز موريلو خالٍ تماماً من
                الكحول والمواد الحافظة.
              </p>
            </div>
            <div>
              <Gift className="w-5 h-5 text-[#F6EADB]/80 mb-3" />
              <h3 className="font-semibold text-base mb-1.5">تغليف هدايا فاخر</h3>
              <p className="text-sm text-[#F6EADB]/70 leading-relaxed">
                أضف بطاقة إهداء مخصصة وتغليف مخملي بشريط عنابي لكل طلب في لحظة إتمام الشراء.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#2A0F0D]/12 py-10 px-5 sm:px-8">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#2A0F0D]/70">
          <div className="flex items-center gap-3">
            <span className="font-ruqaa text-2xl font-bold text-[#2A0F0D]">دار موريلو</span>
            <span>·</span>
            <span>شوكولاتة وكرز فاخر — القاهرة، مصر</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onBackToStory}
              className="hover:text-[#2A0F0D] cursor-pointer"
            >
              القصة
            </button>
            <button
              type="button"
              onClick={onOpenBranches}
              className="hover:text-[#2A0F0D] cursor-pointer"
            >
              فروعنا
            </button>
            <button
              type="button"
              onClick={onOpenConcierge}
              className="hover:text-[#2A0F0D] cursor-pointer"
            >
              تواصل معنا
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
