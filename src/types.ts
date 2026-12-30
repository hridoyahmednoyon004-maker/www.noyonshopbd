import type { Timestamp } from 'firebase/firestore';

export type ProductCategory = 'topup' | 'membership' | 'pass' | 'likes' | 'voucher';
export type GameServer = 'BD' | 'ID' | 'Global';
export type PaymentMethod = 'bKash' | 'Nagad' | 'Rocket';
export type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled';
export type UserRole = 'customer' | 'admin';
export type DeliveryMode = 'manual' | 'api';

export interface ProductPackage {
  id: string;
  label: string;
  amountText: string;
  price: number;
  bonusText: string;
  popular: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  subtitle: string;
  category: ProductCategory;
  server: GameServer;
  imageUrl: string;
  badge: string;
  description: string;
  instructions: string;
  featured: boolean;
  active: boolean;
  sortOrder: number;
  packages: ProductPackage[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Order {
  id: string;
  orderCode: string;
  userId: string;
  userEmail: string;
  customerName: string;
  customerPhone: string;
  productId: string;
  productName: string;
  server: GameServer;
  packageId: string;
  packageLabel: string;
  price: number;
  quantity: number;
  totalAmount: number;
  playerUid: string;
  paymentMethod: PaymentMethod;
  senderNumber: string;
  trxId: string;
  status: OrderStatus;
  deliveryRef: string;
  adminNote: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StoreSettings {
  shopName: string;
  tagline: string;
  noticeText: string;
  noticeActive: boolean;
  bkashNumber: string;
  nagadNumber: string;
  rocketNumber: string;
  whatsappNumber: string;
  telegramUrl: string;
  facebookUrl: string;
  supportHours: string;
  deliveryMode: DeliveryMode;
  updatedAt?: Timestamp | null;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Review {
  id: string;
  userId: string;
  authorName: string;
  productName: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp | null;
}

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BOOTSTRAPPED_ADMIN_EMAIL = 'hridoyahmednoyon004@gmail.com';

export const VALIDATION_PATTERNS = {
  ID: /^[a-zA-Z0-9_-]+$/,
  PLAYER_UID: /^[a-zA-Z0-9_]+$/,
  PHONE: /^[0-9+\-]+$/,
  CUSTOMER_PHONE: /^[0-9+\-\s]+$/,
  TRX_ID: /^[a-zA-Z0-9_-]+$/,
  ORDER_CODE: /^[A-Z0-9-]+$/,
} as const;

export const FIELD_LIMITS = {
  PLAYER_UID_MIN: 5,
  PLAYER_UID_MAX: 24,
  PHONE_MIN: 10,
  PHONE_MAX: 20,
  TRX_ID_MIN: 4,
  TRX_ID_MAX: 40,
  NAME_MAX: 100,
  PRODUCT_NAME_MAX: 120,
  PACKAGES_MAX: 20,
  ADMIN_NOTE_MAX: 300,
  DELIVERY_REF_MAX: 120,
  REVIEW_COMMENT_MAX: 400,
} as const;

export type AppView = 'home' | 'product' | 'orders' | 'support' | 'admin';
