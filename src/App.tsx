import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  Wallet,
  Headphones,
  MessageCircle,
  Send,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { ProductCard } from './components/ProductCard';
import { ProductOrderView } from './components/ProductOrderView';
import { MyOrdersView } from './components/MyOrdersView';
import { SupportView } from './components/SupportView';
import { AdminDashboard } from './components/AdminDashboard';
import { SafeImage } from './components/SafeImage';
import {
  DEFAULT_PRODUCTS,
  DEFAULT_STORE_SETTINGS,
  HERO_BANNER_URL,
} from './data/seedCatalog';
import {
  fetchActiveProducts,
  fetchReviews,
  fetchStoreSettings,
} from './services/firestoreService';
import type { AppView, Product, ProductCategory, Review, StoreSettings } from './types';

function NoyonShopApp() {
  const { isAdmin } = useAuth();
  const [view, setView] = useState<AppView>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [isCatalogSeeded, setIsCatalogSeeded] = useState(false);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const loadCatalog = async () => {
    try {
      const liveProducts = await fetchActiveProducts();
      if (liveProducts.length > 0) {
        setProducts(liveProducts);
        setIsCatalogSeeded(true);
      } else {
        setProducts(DEFAULT_PRODUCTS);
        setIsCatalogSeeded(false);
      }
    } catch {
      setProducts(DEFAULT_PRODUCTS);
      setIsCatalogSeeded(false);
    }
  };

  const loadSettings = async () => {
    try {
      const liveSettings = await fetchStoreSettings();
      if (liveSettings) {
        setSettings(liveSettings);
      }
    } catch {
      setSettings(DEFAULT_STORE_SETTINGS);
    }
  };

  const loadReviews = async () => {
    try {
      const liveReviews = await fetchReviews();
      setReviews(liveReviews);
    } catch {
      setReviews([]);
    }
  };

  useEffect(() => {
    void loadCatalog();
    void loadSettings();
    void loadReviews();
  }, []);

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    setView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (nextView: AppView) => {
    setView(nextView);
    if (nextView !== 'product') {
      setSelectedProduct(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'admin') {
    return (
      <AdminDashboard
        settings={settings}
        onBackToStore={() => handleNavigate('home')}
        onCatalogUpdated={loadCatalog}
        onSettingsUpdated={loadSettings}
      />
    );
  }

  const visibleProducts =
    categoryFilter === 'all'
      ? products
      : products.filter((p) => p.category === categoryFilter);

  const cleanWa = settings.whatsappNumber.replace(/[^0-9]/g, '');
  const waHref = cleanWa.startsWith('88') ? `https://wa.me/${cleanWa}` : `https://wa.me/88${cleanWa}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7FA] text-[#0F172A]">
      {/* Slim Dismissible Top Notice Banner (<= 40px) */}
      {settings.noticeActive && settings.noticeText && !noticeDismissed && (
        <div className="bg-[#0F172A] text-slate-100 h-9 px-4 flex items-center justify-between gap-3 text-xs">
          <p className="truncate mx-auto">{settings.noticeText}</p>
          <button
            type="button"
            onClick={() => setNoticeDismissed(true)}
            className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
            aria-label="Close notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <Navbar
        shopName={settings.shopName}
        activeView={view}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="flex-1">
        {view === 'home' && (
          <>
            {/* Section 1: Storefront Hero */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-8">
              <div className="relative rounded-2xl overflow-hidden bg-[#0F172A] border border-slate-800 grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[340px]">
                <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center relative z-10">
                  <p className="text-xs font-medium text-rose-300 tracking-wide">
                    বাংলাদেশ সার্ভার · UID টপ-আপ · bKash, Nagad, Rocket
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-white leading-[1.15] mt-3 max-w-xl [text-wrap:balance]">
                    নিরাপদ ও দ্রুত ফ্রি ফায়ার ডায়মন্ড টপ-আপ
                  </h1>
                  <p className="text-sm sm:text-base text-slate-300 mt-4 max-w-lg leading-relaxed">
                    কোনো পাসওয়ার্ড ছাড়াই শুধুমাত্র Player UID দিয়ে ডায়মন্ড, উইকলি ও মান্থলি মেম্বারশিপ, লেভেল আপ পাস এবং আইডি লাইক অর্ডার করুন।
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('catalog-section')
                          ?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#E11D48] text-white text-sm font-semibold rounded-lg hover:bg-[#BE123C] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      এখনই টপ-আপ করুন
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate('orders')}
                      className="px-5 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/15 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      অর্ডার ট্র্যাক করুন
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6 relative min-h-[220px] lg:min-h-full">
                  <SafeImage
                    src={HERO_BANNER_URL}
                    alt="Noyon Shop BD Diamond Vault"
                    fallbackTitle={settings.shopName}
                    className="w-full h-full lg:absolute lg:inset-0 object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#0F172A] via-[#0F172A]/40 to-transparent" />
                </div>
              </div>

              {/* 4-column Trust Strip below Hero */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#E11D48] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">দ্রুত ডেলিভারি</p>
                    <p className="text-xs text-slate-500 mt-0.5">একসেপ্টের ৫–১৫ মিনিটে</p>
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#E11D48] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">পাসওয়ার্ড লাগবে না</p>
                    <p className="text-xs text-slate-500 mt-0.5">শুধু Player UID দিয়ে অর্ডার</p>
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3">
                  <Wallet className="w-5 h-5 text-[#E11D48] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">দেশি পেমেন্ট</p>
                    <p className="text-xs text-slate-500 mt-0.5">bKash · Nagad · Rocket</p>
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3">
                  <Headphones className="w-5 h-5 text-[#E11D48] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">সরাসরি সাপোর্ট</p>
                    <p className="text-xs text-slate-500 mt-0.5">{settings.supportHours}</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Featured Top-Up Catalog */}
            <section id="catalog-section" className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
                    ফ্রি ফায়ার টপ-আপ ও প্যাকেজ
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    আপনার পছন্দের ক্যাটাগরি বেছে নিয়ে মুহূর্তেই অর্ডার সম্পন্ন করুন।
                  </p>
                </div>

                {/* Interactive Category Filter Segmented Control */}
                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
                  {([
                    { id: 'all', label: 'সব' },
                    { id: 'topup', label: 'UID টপ-আপ' },
                    { id: 'membership', label: 'মেম্বারশিপ' },
                    { id: 'pass', label: 'লেভেল পাস' },
                    { id: 'likes', label: 'ID লাইক' },
                  ] as const).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                        categoryFilter === cat.id
                          ? 'bg-white text-[#0F172A] shadow-sm'
                          : 'text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onSelect={handleOpenProduct}
                  />
                ))}
              </div>
            </section>

            {/* Section 3: How Top-Up Works */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10">
                <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                  কিভাবে ডায়মন্ড অর্ডার করবেন
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-6 pt-6 border-t border-slate-100">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#E11D48]">01</p>
                    <h3 className="font-display text-base font-bold text-[#0F172A] mt-2">
                      প্যাকেজ ও Player UID দিন
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      পছন্দের Free Fire প্যাক বেছে নিন এবং আপনার গেমের সঠিক Player UID বসান।
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-bold text-[#E11D48]">02</p>
                    <h3 className="font-display text-base font-bold text-[#0F172A] mt-2">
                      bKash / Nagad / Rocket পেমেন্ট
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      দেখানো নম্বরে সেন্ড মানি করে আপনার Sender Number এবং Transaction ID (TrxID) সাবমিট করুন।
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-bold text-[#E11D48]">03</p>
                    <h3 className="font-display text-base font-bold text-[#0F172A] mt-2">
                      এডমিন একসেপ্ট ও ডেলিভারি
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      এডমিন পেমেন্ট যাচাই করে অর্ডার একসেপ্ট করলেই আপনার আইডিতে ডায়মন্ড পৌঁছে যাবে ও স্ট্যাটাস আপডেট হবে।
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {view === 'product' && selectedProduct && (
          <ProductOrderView
            product={selectedProduct}
            settings={settings}
            isCatalogSeeded={isCatalogSeeded}
            onBack={() => handleNavigate('home')}
            onOrderSuccess={() => handleNavigate('orders')}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {view === 'orders' && (
          <MyOrdersView
            onOpenAuth={() => setAuthModalOpen(true)}
            onGoShop={() => handleNavigate('home')}
          />
        )}

        {view === 'support' && (
          <SupportView
            settings={settings}
            products={products}
            reviews={reviews}
            onRefreshReviews={loadReviews}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}
      </main>

      {/* Clean Footer */}
      <footer className="bg-[#0F172A] text-slate-300 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="font-display text-xl font-bold text-white">{settings.shopName}</p>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed max-w-xs">
              {settings.tagline}। শুধুমাত্র থার্ড-পার্টি রিসেলার টপ-আপ সেবা। Garena-এর সাথে সরাসরি সম্পর্কিত নয়।
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <p className="text-xs font-semibold text-white mb-2">প্রয়োজনীয় লিংক</p>
            <button type="button" onClick={() => handleNavigate('home')} className="block text-slate-400 hover:text-white cursor-pointer">
              হোম ও প্যাকেজ
            </button>
            <button type="button" onClick={() => handleNavigate('orders')} className="block text-slate-400 hover:text-white cursor-pointer">
              আমার অর্ডার ট্র্যাক
            </button>
            <button type="button" onClick={() => handleNavigate('support')} className="block text-slate-400 hover:text-white cursor-pointer">
              সাপোর্ট ও রিভিউ
            </button>
            <button
              type="button"
              onClick={() => (isAdmin ? handleNavigate('admin') : setAuthModalOpen(true))}
              className="block text-rose-400 hover:text-rose-300 cursor-pointer"
            >
              এডমিন প্যানেল লগইন
            </button>
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="text-xs font-semibold text-white mb-2">সরাসরি যোগাযোগ</p>
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-300 hover:text-white">
              <MessageCircle className="w-4 h-4 text-emerald-400" />
              <span className="font-mono">{settings.whatsappNumber}</span>
            </a>
            <a href={settings.telegramUrl || '#'} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-300 hover:text-white">
              <Send className="w-4 h-4 text-sky-400" />
              <span>Telegram Support</span>
            </a>
          </div>
        </div>
        <div className="border-t border-slate-800 py-4 px-4 sm:px-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {settings.shopName}. সর্বস্বত্ব সংরক্ষিত।
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <NoyonShopApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
