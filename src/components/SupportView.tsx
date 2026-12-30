import { useState, type FormEvent } from 'react';
import { MessageCircle, Send, Clock, Star, CheckCircle2, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createReview, deleteReview } from '../services/firestoreService';
import type { Product, Review, StoreSettings } from '../types';

interface SupportViewProps {
  settings: StoreSettings;
  products: Product[];
  reviews: Review[];
  onRefreshReviews: () => Promise<void>;
  onOpenAuth: () => void;
}

export function SupportView({
  settings,
  products,
  reviews,
  onRefreshReviews,
  onOpenAuth,
}: SupportViewProps) {
  const { user, isAdmin } = useAuth();
  const [productName, setProductName] = useState(products[0]?.name || 'Free Fire UID Top-Up (BD)');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const cleanWa = settings.whatsappNumber.replace(/[^0-9]/g, '');
  const waHref = cleanWa.startsWith('88') ? `https://wa.me/${cleanWa}` : `https://wa.me/88${cleanWa}`;

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (comment.trim().length < 3) {
      setError('কমপক্ষে ৩ অক্ষরের মন্তব্য লিখুন।');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await createReview({
        productName,
        rating,
        comment: comment.trim(),
        authorName: user.displayName || user.email?.split('@')[0] || 'Player',
      });
      setComment('');
      setRating(5);
      setNotice('ধন্যবাদ! আপনার রিভিউ সফলভাবে যুক্ত হয়েছে।');
      await onRefreshReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'রিভিউ সেভ করা যায়নি।');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await deleteReview(id);
      await onRefreshReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'রিভিউ মুছে ফেলা যায়নি।');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#0F172A]">সাপোর্ট ও যোগাযোগ</h1>
        <p className="text-slate-600 mt-2 max-w-2xl">
          অর্ডার, পেমেন্ট বা ডায়মন্ড ডেলিভারি সংক্রান্ত যেকোনো সহায়তায় সরাসরি আমাদের সাথে যোগাযোগ করুন।
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-white border border-slate-200 rounded-xl p-6 hover:border-emerald-400 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
            <MessageCircle className="w-5 h-5" />
          </div>
          <h3 className="font-display text-base font-semibold text-[#0F172A]">WhatsApp সাপোর্ট</h3>
          <p className="text-sm font-mono text-slate-600 mt-1 tabular-nums">{settings.whatsappNumber}</p>
          <p className="text-xs font-semibold text-emerald-700 mt-4">সরাসরি মেসেজ দিন →</p>
        </a>

        <a
          href={settings.telegramUrl || '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-white border border-slate-200 rounded-xl p-6 hover:border-sky-400 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center mb-4">
            <Send className="w-5 h-5" />
          </div>
          <h3 className="font-display text-base font-semibold text-[#0F172A]">Telegram চ্যানেল</h3>
          <p className="text-sm text-slate-600 mt-1 truncate">{settings.telegramUrl || 'আপডেট ও অফার'}</p>
          <p className="text-xs font-semibold text-sky-700 mt-4">চ্যানেলে যুক্ত হোন →</p>
        </a>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-[#E11D48] flex items-center justify-center mb-4">
            <Clock className="w-5 h-5" />
          </div>
          <h3 className="font-display text-base font-semibold text-[#0F172A]">সাপোর্ট সময়</h3>
          <p className="text-sm text-slate-600 mt-1">{settings.supportHours}</p>
          <p className="text-xs text-slate-500 mt-4">গড় ডেলিভারি সময়: ৫–১৫ মিনিট</p>
        </div>
      </div>

      {/* Customer Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#0F172A]">গ্রাহকদের মতামত</h2>
          {reviews.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
              <p className="text-sm text-slate-600">এখনো কোনো রিভিউ যুক্ত হয়নি। প্রথম রিভিউটি আপনিই দিন!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{rev.authorName}</p>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <span>{rev.productName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          {rev.rating}/5
                        </span>
                      </p>
                    </div>
                    {(isAdmin || user?.uid === rev.userId) && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteReview(rev.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="রিভিউ মুছুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 mt-3 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-lg font-bold text-[#0F172A]">আপনার রিভিউ লিখুন</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">আপনার অভিজ্ঞতা অন্য গেমারদের সাহায্য করবে।</p>

          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">প্যাকেজ / সেবা</label>
              <select
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#E11D48]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">রেটিং</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(num)}
                    className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                      num <= rating
                        ? 'bg-amber-50 border-amber-300 text-amber-600'
                        : 'bg-white border-slate-200 text-slate-300'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${num <= rating ? 'fill-amber-500' : ''}`} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">আপনার মন্তব্য</label>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="ডেলিভারি কত দ্রুত পেয়েছেন লিখুন..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            {error && <p className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-lg">{error}</p>}
            {notice && (
              <p className="text-xs text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 bg-[#0F172A] text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {user ? (busy ? 'জমা হচ্ছে...' : 'রিভিউ জমা দিন') : 'রিভিউ দিতে লগইন করুন'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
