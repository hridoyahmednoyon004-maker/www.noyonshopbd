import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Minus,
  Plus,
  AlertCircle,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createOrder } from '../services/firestoreService';
import { SafeImage } from './SafeImage';
import type { PaymentMethod, Product, ProductPackage, StoreSettings } from '../types';

interface ProductOrderViewProps {
  product: Product;
  settings: StoreSettings;
  isCatalogSeeded: boolean;
  onBack: () => void;
  onOrderSuccess: () => void;
  onOpenAuth: () => void;
}

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; color: string; bgSoft: string }[] = [
  { id: 'bKash', label: 'bKash', color: '#E2136E', bgSoft: 'bg-[#E2136E]/5' },
  { id: 'Nagad', label: 'Nagad', color: '#F7941D', bgSoft: 'bg-[#F7941D]/5' },
  { id: 'Rocket', label: 'Rocket', color: '#8C3494', bgSoft: 'bg-[#8C3494]/5' },
];

export function ProductOrderView({
  product,
  settings,
  isCatalogSeeded,
  onBack,
  onOrderSuccess,
  onOpenAuth,
}: ProductOrderViewProps) {
  const { user } = useAuth();
  const [selectedPkg, setSelectedPkg] = useState<ProductPackage>(product.packages[0]);
  const [quantity, setQuantity] = useState(1);
  const [playerUid, setPlayerUid] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bKash');
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<{
    orderCode: string;
    playerUid: string;
    packageLabel: string;
    totalAmount: number;
    paymentMethod: PaymentMethod;
  } | null>(null);

  const totalAmount = (selectedPkg?.price ?? 0) * quantity;

  const activePaymentNumber =
    paymentMethod === 'bKash'
      ? settings.bkashNumber
      : paymentMethod === 'Nagad'
      ? settings.nagadNumber
      : settings.rocketNumber;

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(activePaymentNumber);
      setCopiedNumber(true);
      setTimeout(() => setCopiedNumber(false), 1800);
    } catch {
      setCopiedNumber(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) {
      onOpenAuth();
      return;
    }

    if (!isCatalogSeeded) {
      setError('এডমিন এখনো ডাটাবেসে ক্যাটালগ পাবলিশ করেননি। অনুগ্রহ করে এডমিন প্যানেল থেকে "ডিফল্ট ক্যাটালগ সেভ করুন" ক্লিক করুন।');
      return;
    }

    setSubmitting(true);
    try {
      const result = await createOrder({
        product,
        pkg: selectedPkg,
        quantity,
        playerUid,
        customerName: customerName || user.displayName || 'Customer',
        customerPhone,
        paymentMethod,
        senderNumber,
        trxId,
      });

      setReceipt({
        orderCode: result.orderCode,
        playerUid: playerUid.trim(),
        packageLabel: selectedPkg.label,
        totalAmount,
        paymentMethod,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অর্ডার জমা দেওয়া যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">অর্ডার সফলভাবে জমা হয়েছে!</h1>
          <p className="text-sm text-slate-600 mt-2">
            এডমিন পেমেন্ট যাচাই করে অর্ডার একসেপ্ট করলেই আপনার প্লেয়ার আইডিতে ডায়মন্ড ডেলিভারি করা হবে।
          </p>

          <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-5 text-left space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">অর্ডার কোড</span>
              <span className="font-mono font-semibold text-[#0F172A]">{receipt.orderCode}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Player UID</span>
              <span className="font-mono font-semibold text-[#0F172A]">{receipt.playerUid}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">প্যাকেজ</span>
              <span className="font-semibold text-[#0F172A]">{receipt.packageLabel} (×{quantity})</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">মোট টাকা</span>
              <span className="font-mono font-bold text-[#E11D48] tabular-nums">৳{receipt.totalAmount}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">পেমেন্ট মাধ্যম</span>
              <span className="font-medium text-[#0F172A]">{receipt.paymentMethod}</span>
            </div>
            <div className="flex justify-between gap-4 pt-2 border-t border-slate-200">
              <span className="text-slate-500">স্ট্যাটাস</span>
              <span className="font-semibold text-amber-700">পেন্ডিং (যাচাই চলছে)</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onOrderSuccess}
              className="flex-1 py-2.5 px-4 bg-[#E11D48] text-white text-sm font-semibold rounded-lg hover:bg-[#BE123C] transition-colors cursor-pointer"
            >
              আমার অর্ডার দেখুন
            </button>
            <button
              type="button"
              onClick={onBack}
              className="flex-1 py-2.5 px-4 bg-white text-[#0F172A] border border-slate-200 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              হোম পেজে ফিরুন
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        সব প্যাকেজে ফিরুন
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Info Column */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="aspect-[4/3] w-full bg-[#0F172A]">
              <SafeImage
                src={product.imageUrl}
                alt={product.name}
                fallbackTitle={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">
                {product.server === 'BD' ? 'বাংলাদেশ সার্ভার (BD)' : product.server === 'ID' ? 'ইন্দোনেশিয়া সার্ভার (ID)' : 'গ্লোবাল সার্ভার'}
              </p>
              <h1 className="font-display text-xl font-bold text-[#0F172A] mt-1">{product.name}</h1>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{product.description}</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] mb-3">
              <Info className="w-4 h-4 text-[#E11D48]" />
              নিয়মাবলী ও নির্দেশনা
            </div>
            <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">{product.instructions}</p>
          </div>
        </div>

        {/* Right Purchase Module */}
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-6">
          {/* Step 1: Player UID */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-7 h-7 rounded-md bg-[#0F172A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">প্লেয়ার আইডি (Player UID) দিন</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Free Fire Player UID ({product.server} Server)
                </label>
                <input
                  type="text"
                  required
                  value={playerUid}
                  onChange={(e) => setPlayerUid(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                  placeholder="যেমন: 1928374650"
                  minLength={5}
                  maxLength={24}
                  className="w-full px-4 py-2.5 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">পরিমাণ (Quantity)</label>
                <div className="flex items-center border border-slate-200 rounded-lg h-[42px]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-full flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="flex-1 text-center text-sm font-mono font-semibold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    className="w-10 h-full flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Step 2: Select Package */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-7 h-7 rounded-md bg-[#0F172A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">প্যাকেজ সিলেক্ট করুন</h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {product.packages.map((pkg) => {
                const active = selectedPkg?.id === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPkg(pkg)}
                    className={`relative text-left p-3.5 rounded-lg border transition-all cursor-pointer ${
                      active
                        ? 'border-[#E11D48] bg-rose-50/50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-sm font-semibold ${active ? 'text-[#E11D48]' : 'text-[#0F172A]'}`}>
                        {pkg.label}
                      </span>
                      {active && <Check className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />}
                    </div>
                    <p className="font-mono text-sm font-bold text-[#0F172A] mt-2 tabular-nums">
                      ৳{pkg.price}
                    </p>
                    {pkg.bonusText && (
                      <p className="text-[11px] text-slate-500 mt-1">{pkg.bonusText}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3: Payment Method */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-7 h-7 rounded-md bg-[#0F172A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">পেমেন্ট মাধ্যম (Send Money)</h2>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-5">
              {PAYMENT_OPTIONS.map((opt) => {
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    style={active ? { borderColor: opt.color } : undefined}
                    className={`py-3 px-4 rounded-lg border-2 text-sm font-bold transition-all cursor-pointer ${
                      active ? `${opt.bgSoft} text-[#0F172A]` : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <span style={{ color: opt.color }}>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-600">
                  নিচের <strong className="text-[#0F172A]">{paymentMethod} Personal</strong> নম্বরে মোট{' '}
                  <strong className="font-mono text-[#E11D48] tabular-nums">৳{totalAmount}</strong> সেন্ড মানি করুন:
                </p>
                <p className="font-mono text-lg font-bold text-[#0F172A] mt-1 tracking-wide tabular-nums">
                  {activePaymentNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyNumber}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedNumber ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedNumber ? 'কপি হয়েছে' : 'নম্বর কপি করুন'}
              </button>
            </div>
          </section>

          {/* Step 4: Transaction Verification */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-md bg-[#0F172A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                4
              </span>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">পেমেন্ট তথ্য ও অর্ডার কনফার্ম</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">আপনার নাম</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="আপনার নাম লিখুন"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">যোগাযোগের মোবাইল নম্বর</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/[^0-9+\-\s]/g, ''))}
                  placeholder="01XXXXXXXXX"
                  minLength={10}
                  maxLength={20}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  যে {paymentMethod} নম্বর থেকে টাকা পাঠিয়েছেন
                </label>
                <input
                  type="tel"
                  required
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value.replace(/[^0-9+\-]/g, ''))}
                  placeholder="01XXXXXXXXX"
                  minLength={10}
                  maxLength={20}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Transaction ID (TrxID)
                </label>
                <input
                  type="text"
                  required
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
                  placeholder="যেমন: BI74K92LMN"
                  minLength={4}
                  maxLength={40}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E11D48]" />
                <span>{error}</span>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {selectedPkg?.label} × {quantity}
                </p>
                <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">৳{totalAmount}</p>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 py-3 px-7 bg-[#E11D48] text-white text-sm font-semibold rounded-lg hover:bg-[#BE123C] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {!user
                  ? 'লগইন করে অর্ডার করুন'
                  : submitting
                  ? 'অর্ডার জমা হচ্ছে...'
                  : 'অর্ডার কনফার্ম করুন'}
              </button>
            </div>
          </section>
        </form>
      </div>
    </div>
  );
}
