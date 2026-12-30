import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Check,
  XCircle,
  Loader2,
  PackageOpen,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cancelOrderByUser, fetchUserOrders } from '../services/firestoreService';
import type { Order, OrderStatus } from '../types';

interface MyOrdersViewProps {
  onOpenAuth: () => void;
  onGoShop: () => void;
}

const STATUS_META: Record<OrderStatus, { label: string; colorClass: string }> = {
  pending: { label: 'পেন্ডিং', colorClass: 'text-amber-700' },
  processing: { label: 'প্রসেসিং (ডেলিভারি চলছে)', colorClass: 'text-sky-700' },
  completed: { label: 'সম্পন্ন (ডেলিভারড)', colorClass: 'text-emerald-700' },
  cancelled: { label: 'বাতিল', colorClass: 'text-rose-700' },
};

export function MyOrdersView({ onOpenAuth, onGoShop }: MyOrdersViewProps) {
  const { user, authReady } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [copiedId, setCopiedId] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadOrders = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await fetchUserOrders(user.uid);
      setOrders(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && user) {
      void loadOrders();
    } else if (authReady && !user) {
      setOrders([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(text);
      setTimeout(() => setCopiedId(''), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCancel = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await cancelOrderByUser(orderId);
      await loadOrders();
    } finally {
      setBusyId('');
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        লোড হচ্ছে...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <PackageOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">আমার অর্ডার দেখুন</h1>
          <p className="text-sm text-slate-600 mt-2 mb-6">
            আপনার অর্ডারের বর্তমান অবস্থা এবং ডেলিভারি স্ট্যাটাস দেখতে অনুগ্রহ করে সাইন ইন করুন।
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-6 py-2.5 bg-[#E11D48] text-white text-sm font-semibold rounded-lg hover:bg-[#BE123C] transition-colors cursor-pointer"
          >
            লগইন করুন
          </button>
        </div>
      </div>
    );
  }

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0F172A]">আমার অর্ডারসমূহ</h1>
          <p className="text-sm text-slate-600 mt-1">
            এডমিন অর্ডার একসেপ্ট করলেই এখানে স্ট্যাটাস আপডেট হবে।
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOrders()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          রিফ্রেশ করুন
        </button>
      </div>

      {/* Filter Segmented Control */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-fit">
        {([
          { id: 'all', label: 'সব অর্ডার' },
          { id: 'pending', label: 'পেন্ডিং' },
          { id: 'processing', label: 'প্রসেসিং' },
          { id: 'completed', label: 'সম্পন্ন' },
          { id: 'cancelled', label: 'বাতিল' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              filter === tab.id ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <PackageOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700">কোনো অর্ডার পাওয়া যায়নি।</p>
          <button
            type="button"
            onClick={onGoShop}
            className="mt-4 px-5 py-2 bg-[#0F172A] text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            নতুন টপ-আপ অর্ডার করুন
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const meta = STATUS_META[order.status];
            return (
              <div key={order.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                    <span className="font-mono font-semibold text-[#0F172A]">{order.orderCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {order.createdAt?.toDate
                        ? order.createdAt.toDate().toLocaleString('bn-BD')
                        : 'এইমাত্র'}
                    </span>
                  </div>
                  <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.colorClass}`}>
                    {order.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                    {order.status === 'processing' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {order.status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {order.status === 'cancelled' && <XCircle className="w-3.5 h-3.5" />}
                    <span>{meta.label}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-slate-500">প্যাকেজ</p>
                    <p className="font-semibold text-[#0F172A] mt-0.5">
                      {order.packageLabel} ×{order.quantity}
                    </p>
                    <p className="text-xs text-slate-500">{order.server} Server</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Player UID</p>
                    <button
                      type="button"
                      onClick={() => void handleCopy(order.playerUid)}
                      className="inline-flex items-center gap-1 font-mono font-semibold text-[#0F172A] mt-0.5 hover:text-[#E11D48] cursor-pointer"
                    >
                      {order.playerUid}
                      {copiedId === order.playerUid ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3 text-slate-400" />
                      )}
                    </button>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">পেমেন্ট ({order.paymentMethod})</p>
                    <p className="font-mono text-xs text-slate-700 mt-1">Trx: {order.trxId}</p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-xs text-slate-500">মোট টাকা</p>
                    <p className="font-mono text-base font-bold text-[#0F172A] mt-0.5 tabular-nums">
                      ৳{order.totalAmount}
                    </p>
                  </div>
                </div>

                {(order.deliveryRef || order.adminNote) && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 space-y-1">
                    {order.deliveryRef && (
                      <p>
                        <strong className="text-[#0F172A]">ডেলিভারি রেফারেন্স:</strong>{' '}
                        <span className="font-mono">{order.deliveryRef}</span>
                      </p>
                    )}
                    {order.adminNote && (
                      <p>
                        <strong className="text-[#0F172A]">এডমিন নোট:</strong> {order.adminNote}
                      </p>
                    )}
                  </div>
                )}

                {order.status === 'pending' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => void handleCancel(order.id)}
                      className="text-xs font-semibold text-rose-700 hover:text-rose-900 cursor-pointer disabled:opacity-50"
                    >
                      {busyId === order.id ? 'বাতিল হচ্ছে...' : 'অর্ডার বাতিল করুন'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
