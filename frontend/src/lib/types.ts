import type { LocalizedText } from './i18n';

export type UserRole = 'customer' | 'seller' | 'admin';

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
};

export type CategoryItem = {
  _id: string;
  parentId?: string | null;
  name: LocalizedText;
  slug: string;
  isActive?: boolean;
};

export type ProductItem = {
  _id: string;
  storeId: { _id: string; name: string; slug: string; status?: string } | string;
  categoryId?: { _id: string; name: LocalizedText; slug: string } | string | null;
  name: LocalizedText;
  description?: LocalizedText;
  sku: string;
  price: number;
  currency: string;
  stockQuantity: number;
  status?: 'draft' | 'active' | 'archived';
  images?: Array<{ url: string; alt?: LocalizedText; sortOrder?: number }>;
};

export type CartItem = {
  productId: string;
  name: LocalizedText;
  price: number;
  currency: string;
  stockQuantity: number;
  image: string | null;
  quantity: number;
  lineTotal: number;
};

export type CartState = {
  items: CartItem[];
  subtotal: number;
  currency: string;
};

export type OrderRecord = {
  _id: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
  createdAt: string;
  addressSnapshot: {
    recipientName: string;
    phone: string;
    region: string;
    city: string;
    addressLine: string;
  };
  items: Array<{
    productNameSnapshot: LocalizedText;
    skuSnapshot: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>;
};
