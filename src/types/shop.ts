export type ShopCategory = 'all' | 'filled-bars' | 'signature' | 'truffles' | 'gift-boxes';

export type NavTheme = 'cream' | 'cream2' | 'dark';

export type ViewMode = 'story' | 'shop';

export interface ProductVariant {
  id: string;
  label: string;
  weight: string;
  priceEgp: number;
}

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<ShopCategory, 'all'>;
  categoryLabel: string;
  priceEgp: number;
  weight: string;
  cocoaPercent: string;
  image: string;
  tag?: string;
  description: string;
  tastingNotes: string[];
  ingredients: string;
  variants: ProductVariant[];
  featured?: boolean;
}

export interface CartItem {
  key: string;
  productId: string;
  variantId: string;
  variantLabel: string;
  name: string;
  image: string;
  unitPriceEgp: number;
  quantity: number;
  giftWrap: boolean;
}

export type PaymentMethodId =
  | 'instapay'
  | 'wallet'
  | 'card'
  | 'valu'
  | 'cod';

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  phone: string;
  governorate: string;
  address: string;
  giftMessage?: string;
  paymentMethod: PaymentMethodId;
  paymentLabel: string;
  paymentMeta?: string;
  items: CartItem[];
  subtotalEgp: number;
  discountEgp: number;
  shippingEgp: number;
  codFeeEgp: number;
  totalEgp: number;
  estimatedDelivery: string;
  status: string;
}
