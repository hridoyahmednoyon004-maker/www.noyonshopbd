import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_PRODUCTS, DEFAULT_STORE_SETTINGS } from '../data/seedCatalog';
import type {
  DeliveryMode,
  GameServer,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  ProductPackage,
  Review,
  StoreSettings,
} from '../types';
import { FIELD_LIMITS, VALIDATION_PATTERNS } from '../types';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function makeOrderCode(): string {
  const num = Math.floor(100000 + Math.random() * 899999);
  return `NSB-${num}`;
}

export function sanitizeSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || `product-${Date.now()}`
  );
}

// =========================================================
// Catalog & Settings
// =========================================================
export async function fetchActiveProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(20));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => d.data() as Product);
    return items.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllProductsForAdmin(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => d.data() as Product);
    return items.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStoreSettings(): Promise<StoreSettings | null> {
  const path = 'settings/store';
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    return snap.exists() ? (snap.data() as StoreSettings) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function seedInitialCatalog(): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const product of DEFAULT_PRODUCTS) {
      const ref = doc(db, 'products', product.id);
      batch.set(ref, {
        id: product.id,
        name: product.name,
        slug: product.slug,
        subtitle: product.subtitle,
        category: product.category,
        server: product.server,
        imageUrl: product.imageUrl,
        badge: product.badge,
        description: product.description,
        instructions: product.instructions,
        featured: product.featured,
        active: product.active,
        sortOrder: product.sortOrder,
        packages: product.packages,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const settingsRef = doc(db, 'settings', 'store');
    batch.set(settingsRef, {
      ...DEFAULT_STORE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface ProductInput {
  id?: string;
  name: string;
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
}

export async function saveProduct(input: ProductInput, isExisting: boolean): Promise<string> {
  const id = input.id && VALIDATION_PATTERNS.ID.test(input.id) ? input.id : makeSafeId('prod');
  const slug = sanitizeSlug(input.name);
  const path = `products/${id}`;

  const cleanPackages = input.packages.slice(0, FIELD_LIMITS.PACKAGES_MAX).map((p, idx) => ({
    id: p.id && VALIDATION_PATTERNS.ID.test(p.id) ? p.id : `pkg-${idx + 1}-${Date.now()}`,
    label: p.label.trim().slice(0, 100),
    amountText: p.amountText.trim().slice(0, 80),
    price: Math.max(1, Number(p.price) || 1),
    bonusText: p.bonusText.trim().slice(0, 40),
    popular: Boolean(p.popular),
  }));

  if (cleanPackages.length === 0) {
    throw new Error('কমপক্ষে ১টি প্যাকেজ যোগ করুন।');
  }

  try {
    const ref = doc(db, 'products', id);
    if (isExisting) {
      await updateDoc(ref, {
        name: input.name.trim().slice(0, FIELD_LIMITS.PRODUCT_NAME_MAX),
        slug,
        subtitle: input.subtitle.trim().slice(0, 160),
        category: input.category,
        server: input.server,
        imageUrl: input.imageUrl.trim().slice(0, 500),
        badge: input.badge.trim().slice(0, 40),
        description: input.description.trim().slice(0, 600),
        instructions: input.instructions.trim().slice(0, 800),
        featured: Boolean(input.featured),
        active: Boolean(input.active),
        sortOrder: Math.max(0, Math.min(9999, Number(input.sortOrder) || 0)),
        packages: cleanPackages,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id,
        name: input.name.trim().slice(0, FIELD_LIMITS.PRODUCT_NAME_MAX),
        slug,
        subtitle: input.subtitle.trim().slice(0, 160),
        category: input.category,
        server: input.server,
        imageUrl: input.imageUrl.trim().slice(0, 500),
        badge: input.badge.trim().slice(0, 40),
        description: input.description.trim().slice(0, 600),
        instructions: input.instructions.trim().slice(0, 800),
        featured: Boolean(input.featured),
        active: Boolean(input.active),
        sortOrder: Math.max(0, Math.min(9999, Number(input.sortOrder) || 0)),
        packages: cleanPackages,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveStoreSettings(settings: Omit<StoreSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/store';
  const payload = {
    shopName: settings.shopName.trim().slice(0, 80),
    tagline: settings.tagline.trim().slice(0, 180),
    noticeText: settings.noticeText.trim().slice(0, 300),
    noticeActive: Boolean(settings.noticeActive),
    bkashNumber: settings.bkashNumber.trim().replace(/[^0-9+-]/g, '').slice(0, 20),
    nagadNumber: settings.nagadNumber.trim().replace(/[^0-9+-]/g, '').slice(0, 20),
    rocketNumber: settings.rocketNumber.trim().replace(/[^0-9+-]/g, '').slice(0, 20),
    whatsappNumber: settings.whatsappNumber.trim().replace(/[^0-9+-]/g, '').slice(0, 20),
    telegramUrl: settings.telegramUrl.trim().slice(0, 200),
    facebookUrl: settings.facebookUrl.trim().slice(0, 200),
    supportHours: settings.supportHours.trim().slice(0, 80),
    deliveryMode: (settings.deliveryMode === 'api' ? 'api' : 'manual') as DeliveryMode,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'settings', 'store'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =========================================================
// Orders
// =========================================================
export interface CreateOrderInput {
  product: Product;
  pkg: ProductPackage;
  quantity: number;
  playerUid: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  senderNumber: string;
  trxId: string;
}

export async function createOrder(input: CreateOrderInput): Promise<{ id: string; orderCode: string }> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('অর্ডার করার জন্য অনুগ্রহ করে প্রথমে সাইন ইন করুন।');
  }
  if (!user.emailVerified) {
    throw new Error('অর্ডার করার আগে আপনার ইমেইল ভেরিফাই করুন অথবা Google Sign-In ব্যবহার করুন।');
  }

  const playerUid = input.playerUid.trim();
  const senderNumber = input.senderNumber.trim();
  const customerPhone = input.customerPhone.trim();
  const trxId = input.trxId.trim();

  if (
    playerUid.length < FIELD_LIMITS.PLAYER_UID_MIN ||
    playerUid.length > FIELD_LIMITS.PLAYER_UID_MAX ||
    !VALIDATION_PATTERNS.PLAYER_UID.test(playerUid)
  ) {
    throw new Error('সঠিক Free Fire Player UID দিন (৫–২৪ অক্ষর)।');
  }
  if (
    senderNumber.length < FIELD_LIMITS.PHONE_MIN ||
    senderNumber.length > FIELD_LIMITS.PHONE_MAX ||
    !VALIDATION_PATTERNS.PHONE.test(senderNumber)
  ) {
    throw new Error('সঠিক পেমেন্ট সেন্ডার নম্বর দিন।');
  }
  if (
    customerPhone.length < FIELD_LIMITS.PHONE_MIN ||
    customerPhone.length > FIELD_LIMITS.PHONE_MAX ||
    !VALIDATION_PATTERNS.CUSTOMER_PHONE.test(customerPhone)
  ) {
    throw new Error('সঠিক যোগাযোগের ফোন নম্বর দিন।');
  }
  if (
    trxId.length < FIELD_LIMITS.TRX_ID_MIN ||
    trxId.length > FIELD_LIMITS.TRX_ID_MAX ||
    !VALIDATION_PATTERNS.TRX_ID.test(trxId)
  ) {
    throw new Error('সঠিক Transaction ID (TrxID) দিন।');
  }

  const id = makeSafeId('ord');
  const orderCode = makeOrderCode();
  const qty = Math.max(1, Math.min(50, Math.floor(input.quantity)));
  const unitPrice = Math.max(1, Number(input.pkg.price));
  const totalAmount = unitPrice * qty;
  const path = `orders/${id}`;

  try {
    await setDoc(doc(db, 'orders', id), {
      id,
      orderCode,
      userId: user.uid,
      userEmail: user.email.slice(0, 160),
      customerName: (input.customerName.trim() || user.displayName || 'Customer').slice(0, FIELD_LIMITS.NAME_MAX),
      customerPhone,
      productId: input.product.id,
      productName: input.product.name.slice(0, FIELD_LIMITS.PRODUCT_NAME_MAX),
      server: input.product.server,
      packageId: input.pkg.id,
      packageLabel: input.pkg.label.slice(0, 120),
      price: unitPrice,
      quantity: qty,
      totalAmount,
      playerUid,
      paymentMethod: input.paymentMethod,
      senderNumber,
      trxId,
      status: 'pending' as OrderStatus,
      deliveryRef: '',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, orderCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => d.data() as Order);
    return items.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersForAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => d.data() as Order);
    return items.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderByAdmin(
  orderId: string,
  status: OrderStatus,
  deliveryRef: string,
  adminNote: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      deliveryRef: deliveryRef.trim().slice(0, FIELD_LIMITS.DELIVERY_REF_MAX),
      adminNote: adminNote.trim().slice(0, FIELD_LIMITS.ADMIN_NOTE_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelOrderByUser(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled' as OrderStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderByAdmin(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================
// Reviews
// =========================================================
export async function fetchReviews(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), where('rating', '>=', 1), limit(12));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => d.data() as Review);
    return items.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createReview(input: {
  productName: string;
  rating: number;
  comment: string;
  authorName: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('রিভিউ দিতে প্রথমে Google দিয়ে সাইন ইন করুন।');
  }
  const id = makeSafeId('rev');
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      id,
      userId: user.uid,
      authorName: (input.authorName.trim() || user.displayName || 'Customer').slice(0, 80),
      productName: input.productName.trim().slice(0, 100),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      comment: input.comment.trim().slice(0, FIELD_LIMITS.REVIEW_COMMENT_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
