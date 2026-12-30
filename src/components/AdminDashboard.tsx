import { useEffect, useState, type FormEvent } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Settings,
  Check,
  Copy,
  Search,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  Database,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteOrderByAdmin,
  deleteProduct,
  fetchAllOrdersForAdmin,
  fetchAllProductsForAdmin,
  saveStoreSettings,
  seedInitialCatalog,
  updateOrderByAdmin,
} from '../services/firestoreService';
import { AdminProductModal } from './AdminProductModal';
import type { Order, OrderStatus, Product, StoreSettings } from '../types';

interface AdminDashboardProps {
  settings: StoreSettings;
  onBackToStore: () => void;
  onCatalogUpdated: () => Promise<void>;
  onSettingsUpdated: () => Promise<void>;
}

type AdminTab = 'overview' | 'orders' | 'products' | 'settings';

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'পেন্ডিং',
  processing: 'প্রসেসিং',
  completed: 'সম্পন্ন',
  cancelled: 'বাতিল',
};

export function AdminDashboard({
  settings,
  onBackToStore,
  onCatalogUpdated,
  onSettingsUpdated,
}: AdminDashboardProps) {
  const { user, isAdmin, logout } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [copiedKey, setCopiedKey] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  // Order Fulfillment Modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [fulfillStatus, setFulfillStatus] = useState<OrderStatus>('completed');
  const [deliveryRef, setDeliveryRef] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [updatingOrder, setUpdatingOrder] = useState(false);

  // Product Modal
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);

  // Settings form state
  const [formSettings, setFormSettings] = useState<Omit<StoreSettings, 'updatedAt'>>({
    shopName: settings.shopName,
    tagline: settings.tagline,
    noticeText: settings.noticeText,
    noticeActive: settings.noticeActive,
    bkashNumber: settings.bkashNumber,
    nagadNumber: settings.nagadNumber,
    rocketNumber: settings.rocketNumber,
    whatsappNumber: settings.whatsappNumber,
    telegramUrl: settings.telegramUrl,
    facebookUrl: settings.facebookUrl,
    supportHours: settings.supportHours,
    deliveryMode: settings.deliveryMode,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setFormSettings({
      shopName: settings.shopName,
      tagline: settings.tagline,
      noticeText: settings.noticeText,
      noticeActive: settings.noticeActive,
      bkashNumber: settings.bkashNumber,
      nagadNumber: settings.nagadNumber,
      rocketNumber: settings.rocketNumber,
      whatsappNumber: settings.whatsappNumber,
      telegramUrl: settings.telegramUrl,
      facebookUrl: settings.facebookUrl,
      supportHours: settings.supportHours,
      deliveryMode: settings.deliveryMode,
    });
  }, [settings]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [ordList, prodList] = await Promise.all([
        fetchAllOrdersForAdmin(),
        fetchAllProductsForAdmin(),
      ]);
      setOrders(ordList);
      setProducts(prodList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ডাটা লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadData();
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <AlertCircle className="w-10 h-10 text-[#E11D48] mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold text-[#0F172A]">এডমিন অনুমতি নেই</h1>
          <p className="text-sm text-slate-600 mt-2 mb-6">
            শুধুমাত্র অনুমোদিত এডমিন অ্যাকাউন্ট দিয়ে সাইন ইন করলে এই প্যানেল দেখা যাবে।
          </p>
          <button
            type="button"
            onClick={onBackToStore}
            className="px-5 py-2.5 bg-[#0F172A] text-white text-sm font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            স্টোরে ফিরে যান
          </button>
        </div>
      </div>
    );
  }

  const handleCopy = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(val);
      setTimeout(() => setCopiedKey(''), 1400);
    } catch {
      // Ignore
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    setError('');
    try {
      await seedInitialCatalog();
      await loadData();
      await onCatalogUpdated();
      await onSettingsUpdated();
      showToast('ডিফল্ট ক্যাটালগ ও সেটিংস ডাটাবেসে সেভ হয়েছে!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ক্যাটালগ সেভ করা যায়নি।');
    } finally {
      setSeeding(false);
    }
  };

  const openOrderModal = (order: Order, nextStatus?: OrderStatus) => {
    setSelectedOrder(order);
    setFulfillStatus(nextStatus ?? (order.status === 'pending' ? 'processing' : 'completed'));
    setDeliveryRef(order.deliveryRef || '');
    setAdminNote(order.adminNote || '');
  };

  const handleOrderUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdatingOrder(true);
    try {
      await updateOrderByAdmin(selectedOrder.id, fulfillStatus, deliveryRef, adminNote);
      setSelectedOrder(null);
      await loadData();
      showToast(`অর্ডার ${selectedOrder.orderCode} → ${STATUS_LABEL[fulfillStatus]} আপডেট হয়েছে।`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অর্ডার আপডেট করা যায়নি।');
    } finally {
      setUpdatingOrder(false);
    }
  };

  const quickAcceptOrder = async (order: Order) => {
    setUpdatingOrder(true);
    try {
      await updateOrderByAdmin(
        order.id,
        'processing',
        order.deliveryRef || '',
        order.adminNote || 'অর্ডার একসেপ্ট করা হয়েছে, আপনার UID তে ডায়মন্ড পাঠানো হচ্ছে।'
      );
      await loadData();
      showToast(`অর্ডার ${order.orderCode} একসেপ্ট করা হয়েছে (প্রসেসিং)।`);
    } finally {
      setUpdatingOrder(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteOrderByAdmin(orderId);
      await loadData();
      showToast('অর্ডার মুছে ফেলা হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অর্ডার মুছে ফেলা যায়নি।');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteProduct(productId);
      await loadData();
      await onCatalogUpdated();
      showToast('প্রোডাক্ট মুছে ফেলা হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'প্রোডাক্ট মুছে ফেলা যায়নি।');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError('');
    try {
      await saveStoreSettings(formSettings);
      await onSettingsUpdated();
      showToast('স্টোর সেটিংস ও পেমেন্ট নম্বর আপডেট হয়েছে!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সেটিংস সেভ করা যায়নি।');
    } finally {
      setSavingSettings(false);
    }
  };

  // KPI calculations
  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const processingCount = orders.filter((o) => o.status === 'processing').length;
  const completedCount = orders.filter((o) => o.status === 'completed').length;
  const totalRevenue = orders
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  const filteredOrders = orders.filter((o) => {
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      o.orderCode.toLowerCase().includes(q) ||
      o.playerUid.toLowerCase().includes(q) ||
      o.trxId.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q) ||
      o.senderNumber.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'ওভারভিউ', icon: LayoutDashboard },
    { id: 'orders', label: `অর্ডার (${pendingCount})`, icon: ShoppingBag },
    { id: 'products', label: 'প্যাকেজসমূহ', icon: Package },
    { id: 'settings', label: 'সেটিংস ও পেমেন্ট', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7FA] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#0F172A] text-slate-200 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-slate-800">
          <p className="font-display text-lg font-bold text-white">{settings.shopName}</p>
          <p className="text-xs text-slate-400 mt-0.5 truncate">{user?.email}</p>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'bg-[#E11D48] text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-3 border-t border-slate-800 hidden lg:block space-y-1.5">
          <button
            type="button"
            onClick={onBackToStore}
            className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            স্টোরফ্রন্টে ফিরুন
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-400 hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            লগআউট
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-500 truncate">
            এডমিন প্যানেল <span className="mx-1">/</span>
            <span className="text-[#0F172A] font-semibold">
              {tab === 'overview' ? 'ওভারভিউ' : tab === 'orders' ? 'অর্ডার ম্যানেজমেন্ট' : tab === 'products' ? 'প্রোডাক্ট ও প্যাকেজ' : 'স্টোর সেটিংস'}
            </span>
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              রিফ্রেশ
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="lg:hidden px-3 py-1.5 text-xs font-semibold text-white bg-[#0F172A] rounded-lg cursor-pointer"
            >
              স্টোর
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-6 flex-1 max-w-6xl w-full">
          {toast && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {toast}
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#E11D48]" />
              {error}
            </div>
          )}

          {/* Seed Banner if Catalog Empty */}
          {!loading && products.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-rose-50 text-[#E11D48] flex items-center justify-center shrink-0">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F172A]">ডাটাবেসে ক্যাটালগ পাবলিশ করুন</h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    গ্রাহকদের অর্ডার চালু করতে ১-ক্লিকে ডিফল্ট Free Fire প্যাকেজ এবং পেমেন্ট সেটিংস Firestore-এ সেভ করুন।
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedCatalog}
                className="px-4 py-2.5 bg-[#E11D48] text-white text-xs font-semibold rounded-lg hover:bg-[#BE123C] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {seeding ? 'সেভ হচ্ছে...' : 'ডিফল্ট ক্যাটালগ সেভ করুন'}
              </button>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 font-medium">মোট অর্ডার</p>
                  <p className="font-mono text-2xl font-bold text-[#0F172A] mt-2 tabular-nums">{orders.length}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 font-medium">পেন্ডিং / প্রসেসিং</p>
                  <p className="font-mono text-2xl font-bold text-amber-700 mt-2 tabular-nums">
                    {pendingCount} / {processingCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 font-medium">সম্পন্ন অর্ডার</p>
                  <p className="font-mono text-2xl font-bold text-emerald-700 mt-2 tabular-nums">{completedCount}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 font-medium">মোট সম্পন্ন বিক্রি</p>
                  <p className="font-mono text-2xl font-bold text-[#0F172A] mt-2 tabular-nums">৳{totalRevenue}</p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">অপেক্ষমাণ অর্ডারসমূহ (Pending)</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-semibold text-[#E11D48] hover:underline cursor-pointer"
                  >
                    সব অর্ডার দেখুন →
                  </button>
                </div>
                {orders.filter((o) => o.status === 'pending' || o.status === 'processing').length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">বর্তমানে কোনো পেন্ডিং অর্ডার নেই।</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 text-xs text-slate-500">
                        <tr>
                          <th className="py-2.5 pr-4 font-medium">অর্ডার</th>
                          <th className="py-2.5 pr-4 font-medium">Player UID</th>
                          <th className="py-2.5 pr-4 font-medium">প্যাকেজ</th>
                          <th className="py-2.5 pr-4 font-medium">পেমেন্ট</th>
                          <th className="py-2.5 pr-4 font-medium text-right">মোট</th>
                          <th className="py-2.5 font-medium text-right">অ্যাকশন</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {orders
                          .filter((o) => o.status === 'pending' || o.status === 'processing')
                          .slice(0, 8)
                          .map((order) => (
                            <tr key={order.id} className="hover:bg-slate-50">
                              <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#0F172A]">
                                {order.orderCode}
                              </td>
                              <td className="py-3 pr-4">
                                <button
                                  type="button"
                                  onClick={() => void handleCopy(order.playerUid)}
                                  className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#0F172A] hover:text-[#E11D48] cursor-pointer"
                                >
                                  {order.playerUid}
                                  {copiedKey === order.playerUid ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3 text-slate-400" />
                                  )}
                                </button>
                              </td>
                              <td className="py-3 pr-4 text-xs text-slate-700">
                                {order.packageLabel} ×{order.quantity}
                              </td>
                              <td className="py-3 pr-4 text-xs text-slate-600 font-mono">
                                {order.paymentMethod} · {order.trxId}
                              </td>
                              <td className="py-3 pr-4 text-right font-mono text-xs font-bold tabular-nums">
                                ৳{order.totalAmount}
                              </td>
                              <td className="py-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => openOrderModal(order, 'completed')}
                                  className="px-3 py-1.5 text-xs font-semibold bg-[#0F172A] text-white rounded-md hover:bg-slate-800 cursor-pointer"
                                >
                                  ম্যানেজ
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="bg-slate-900 text-slate-100 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    ডেলিভারি মোড: {settings.deliveryMode === 'api' ? 'রিসেলার API সংযোগ মোড' : 'ম্যানুয়াল ও রিসেলার ডেলিভারি'}
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                    অর্ডার একসেপ্ট করার পর Player UID কপি করে আপনার Garena / UniPin / রিসেলার প্যানেল থেকে ডায়মন্ড পাঠিয়ে "সম্পন্ন" মার্ক করুন — গ্রাহক সাথে সাথেই তার অর্ডার পেজে আপডেট দেখতে পাবেন।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className="px-4 py-2 text-xs font-semibold bg-white text-[#0F172A] rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  সেটিংস পরিবর্তন
                </button>
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
                  {(['all', 'pending', 'processing', 'completed', 'cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                        statusFilter === st ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {st === 'all' ? 'সব' : STATUS_LABEL[st]}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="UID, TrxID বা Order Code..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">অর্ডার</th>
                        <th className="px-4 py-3 font-semibold">গ্রাহক</th>
                        <th className="px-4 py-3 font-semibold">Player UID</th>
                        <th className="px-4 py-3 font-semibold">প্যাকেজ</th>
                        <th className="px-4 py-3 font-semibold">পেমেন্ট</th>
                        <th className="px-4 py-3 font-semibold text-right">মোট</th>
                        <th className="px-4 py-3 font-semibold">স্ট্যাটাস</th>
                        <th className="px-4 py-3 font-semibold text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                            কোনো অর্ডার পাওয়া যায়নি।
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((order) => (
                          <tr key={order.id} className="hover:bg-slate-50/80">
                            <td className="px-4 py-3 font-mono font-semibold text-[#0F172A] whitespace-nowrap">
                              {order.orderCode}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#0F172A]">{order.customerName}</p>
                              <p className="font-mono text-slate-500">{order.customerPhone}</p>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => void handleCopy(order.playerUid)}
                                className="inline-flex items-center gap-1 font-mono font-bold text-[#0F172A] hover:text-[#E11D48] cursor-pointer"
                              >
                                {order.playerUid}
                                {copiedKey === order.playerUid ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3 text-slate-400" />
                                )}
                              </button>
                              <p className="text-[11px] text-slate-500">{order.server} Server</p>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-800">
                              {order.packageLabel} ×{order.quantity}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <p className="font-semibold text-slate-800">{order.paymentMethod}</p>
                              <p className="font-mono text-slate-500">{order.senderNumber}</p>
                              <p className="font-mono text-slate-600">Trx: {order.trxId}</p>
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-[#0F172A] tabular-nums">
                              ৳{order.totalAmount}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  order.status === 'pending'
                                    ? 'text-amber-700'
                                    : order.status === 'processing'
                                    ? 'text-sky-700'
                                    : order.status === 'completed'
                                    ? 'text-emerald-700'
                                    : 'text-rose-700'
                                }`}
                              >
                                {order.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                                {order.status === 'processing' && <Loader2 className="w-3.5 h-3.5" />}
                                {order.status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                                {order.status === 'cancelled' && <XCircle className="w-3.5 h-3.5" />}
                                {STATUS_LABEL[order.status]}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                              {order.status === 'pending' && (
                                <button
                                  type="button"
                                  disabled={updatingOrder}
                                  onClick={() => void quickAcceptOrder(order)}
                                  className="px-2.5 py-1.5 bg-sky-600 text-white font-semibold rounded hover:bg-sky-700 cursor-pointer"
                                >
                                  একসেপ্ট
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openOrderModal(order)}
                                className="px-2.5 py-1.5 bg-[#0F172A] text-white font-semibold rounded hover:bg-slate-800 cursor-pointer"
                              >
                                আপডেট
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteOrder(order.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer align-middle"
                                title="মুছে ফেলুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS TAB */}
          {tab === 'products' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  সকল প্রোডাক্ট ও ডায়মন্ড প্যাকেজ ({products.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#E11D48] text-white rounded-lg hover:bg-[#BE123C] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  নতুন প্রোডাক্ট
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {products.map((product) => (
                  <div key={product.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500">
                            {product.server} সার্ভার · {product.packages.length} টি প্যাকেজ ·{' '}
                            <span className={product.active ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
                              {product.active ? 'Active' : 'Hidden'}
                            </span>
                          </p>
                          <h3 className="font-display text-base font-bold text-[#0F172A] mt-1">{product.name}</h3>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(product)}
                            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title="এডিট করুন"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteProduct(product.id)}
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="মুছে ফেলুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 mt-2">{product.subtitle}</p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono text-slate-700">
                      {product.packages.slice(0, 4).map((pkg) => (
                        <span key={pkg.id}>
                          {pkg.label}: <strong>৳{pkg.price}</strong>
                        </span>
                      ))}
                      {product.packages.length > 4 && (
                        <span className="text-slate-400">+{product.packages.length - 4} আরও</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS TAB */}
          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 max-w-3xl">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">স্টোর ও পেমেন্ট নম্বর সেটিংস</h2>
                <p className="text-xs text-slate-500 mt-1">
                  এখানে যে নম্বরগুলো দেবেন, গ্রাহকরা চেকআউটে সেই নম্বরে টাকা পাঠাবে।
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">দোকানের নাম</label>
                  <input
                    type="text"
                    required
                    value={formSettings.shopName}
                    onChange={(e) => setFormSettings((s) => ({ ...s, shopName: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">সাপোর্ট সময়</label>
                  <input
                    type="text"
                    required
                    value={formSettings.supportHours}
                    onChange={(e) => setFormSettings((s) => ({ ...s, supportHours: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ট্যাগলাইন</label>
                  <input
                    type="text"
                    value={formSettings.tagline}
                    onChange={(e) => setFormSettings((s) => ({ ...s, tagline: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-[#E2136E] mb-1">bKash নম্বর</label>
                  <input
                    type="tel"
                    required
                    value={formSettings.bkashNumber}
                    onChange={(e) => setFormSettings((s) => ({ ...s, bkashNumber: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#E2136E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#F7941D] mb-1">Nagad নম্বর</label>
                  <input
                    type="tel"
                    required
                    value={formSettings.nagadNumber}
                    onChange={(e) => setFormSettings((s) => ({ ...s, nagadNumber: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#F7941D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#8C3494] mb-1">Rocket নম্বর</label>
                  <input
                    type="tel"
                    required
                    value={formSettings.rocketNumber}
                    onChange={(e) => setFormSettings((s) => ({ ...s, rocketNumber: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#8C3494]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp নম্বর</label>
                  <input
                    type="tel"
                    required
                    value={formSettings.whatsappNumber}
                    onChange={(e) => setFormSettings((s) => ({ ...s, whatsappNumber: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ডেলিভারি মোড</label>
                  <select
                    value={formSettings.deliveryMode}
                    onChange={(e) =>
                      setFormSettings((s) => ({ ...s, deliveryMode: e.target.value as 'manual' | 'api' }))
                    }
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#E11D48]"
                  >
                    <option value="manual">Manual / Reseller Panel (UID Copy)</option>
                    <option value="api">External Reseller API Mode</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Telegram লিংক</label>
                  <input
                    type="text"
                    value={formSettings.telegramUrl}
                    onChange={(e) => setFormSettings((s) => ({ ...s, telegramUrl: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Facebook লিংক</label>
                  <input
                    type="text"
                    value={formSettings.facebookUrl}
                    onChange={(e) => setFormSettings((s) => ({ ...s, facebookUrl: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formSettings.noticeActive}
                    onChange={(e) => setFormSettings((s) => ({ ...s, noticeActive: e.target.checked }))}
                    className="accent-[#E11D48]"
                  />
                  হোম পেজে নোটিশ বার দেখান
                </label>
                <textarea
                  rows={2}
                  value={formSettings.noticeText}
                  onChange={(e) => setFormSettings((s) => ({ ...s, noticeText: e.target.value }))}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-2.5 bg-[#E11D48] text-white text-sm font-semibold rounded-lg hover:bg-[#BE123C] disabled:opacity-60 cursor-pointer"
              >
                {savingSettings ? 'সেভ হচ্ছে...' : 'সেটিংস সেভ করুন'}
              </button>
            </form>
          )}
        </main>
      </div>

      {/* Order Fulfillment Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <form
            onSubmit={handleOrderUpdate}
            className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-2xl p-6 space-y-4"
          >
            <div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                অর্ডার আপডেট — {selectedOrder.orderCode}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {selectedOrder.packageLabel} ×{selectedOrder.quantity} · UID:{' '}
                <strong className="font-mono text-[#0F172A]">{selectedOrder.playerUid}</strong>
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">পেমেন্ট মাধ্যম</span>
                <span className="font-semibold">{selectedOrder.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Sender Number</span>
                <span className="font-mono font-semibold">{selectedOrder.senderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">TrxID</span>
                <span className="font-mono font-semibold">{selectedOrder.trxId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">মোট টাকা</span>
                <span className="font-mono font-bold text-[#E11D48]">৳{selectedOrder.totalAmount}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">নতুন স্ট্যাটাস</label>
              <select
                value={fulfillStatus}
                onChange={(e) => setFulfillStatus(e.target.value as OrderStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#E11D48]"
              >
                <option value="pending">পেন্ডিং (Pending)</option>
                <option value="processing">প্রসেসিং — একসেপ্ট করা হয়েছে</option>
                <option value="completed">সম্পন্ন — ডায়মন্ড ডেলিভারড</option>
                <option value="cancelled">বাতিল (Cancelled)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ডেলিভারি রেফারেন্স / রিসেলার TrxID (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={deliveryRef}
                onChange={(e) => setDeliveryRef(e.target.value)}
                placeholder="যেমন: UPIN-928374"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">গ্রাহকের জন্য নোট (ঐচ্ছিক)</label>
              <textarea
                rows={2}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="যেমন: আপনার আইডিতে ডায়মন্ড পাঠানো হয়েছে।"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                বন্ধ করুন
              </button>
              <button
                type="submit"
                disabled={updatingOrder}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#E11D48] rounded-lg hover:bg-[#BE123C] disabled:opacity-60 cursor-pointer"
              >
                {updatingOrder ? 'আপডেট হচ্ছে...' : 'স্ট্যাটাস সেভ করুন'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Product Create/Edit Modal */}
      {editingProduct !== undefined && (
        <AdminProductModal
          product={editingProduct}
          onClose={() => setEditingProduct(undefined)}
          onSaved={async () => {
            await loadData();
            await onCatalogUpdated();
            showToast('প্রোডাক্ট সফলভাবে সেভ হয়েছে!');
          }}
        />
      )}
    </div>
  );
}
