import { useState, type FormEvent } from 'react';
import { X, Plus, Trash2, AlertCircle } from 'lucide-react';
import { saveProduct } from '../services/firestoreService';
import type { GameServer, Product, ProductCategory, ProductPackage } from '../types';

interface AdminProductModalProps {
  product: Product | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const PRESET_IMAGES = [
  { label: 'FF BD Diamonds', url: '/src/assets/images/product_ff_bd_1798629349579.jpg' },
  { label: 'FF ID Gems', url: '/src/assets/images/product_ff_id_1798629350147.jpg' },
  { label: 'Membership Card', url: '/src/assets/images/product_membership_1798629348970.jpg' },
  { label: 'Level Up Pass', url: '/src/assets/images/product_level_pass_1798629350520.jpg' },
  { label: 'ID Likes Badge', url: '/src/assets/images/product_id_likes_1798629351069.jpg' },
];

export function AdminProductModal({ product, onClose, onSaved }: AdminProductModalProps) {
  const isEditing = Boolean(product);
  const [name, setName] = useState(product?.name || '');
  const [subtitle, setSubtitle] = useState(product?.subtitle || '');
  const [category, setCategory] = useState<ProductCategory>(product?.category || 'topup');
  const [server, setServer] = useState<GameServer>(product?.server || 'BD');
  const [imageUrl, setImageUrl] = useState(product?.imageUrl || PRESET_IMAGES[0].url);
  const [badge, setBadge] = useState(product?.badge || '');
  const [description, setDescription] = useState(product?.description || '');
  const [instructions, setInstructions] = useState(
    product?.instructions || '১. সঠিক Player UID দিন।\n২. পেমেন্ট করে Sender Number ও TrxID দিন।'
  );
  const [sortOrder, setSortOrder] = useState(product?.sortOrder ?? 10);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [active, setActive] = useState(product?.active ?? true);
  const [packages, setPackages] = useState<ProductPackage[]>(
    product?.packages.length
      ? product.packages
      : [{ id: `pkg-${Date.now()}`, label: '115 Diamond', amountText: '115 Diamonds', price: 85, bonusText: '', popular: true }]
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const addPackageRow = () => {
    if (packages.length >= 20) return;
    setPackages((prev) => [
      ...prev,
      { id: `pkg-${Date.now()}-${prev.length}`, label: '', amountText: '', price: 100, bonusText: '', popular: false },
    ]);
  };

  const updatePkg = (idx: number, patch: Partial<ProductPackage>) => {
    setPackages((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const removePkg = (idx: number) => {
    setPackages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const validPackages = packages.filter((p) => p.label.trim() && p.price > 0);
    if (validPackages.length === 0) {
      setError('কমপক্ষে ১টি সঠিক প্যাকেজ ও মূল্য দিন।');
      return;
    }

    setSaving(true);
    try {
      await saveProduct(
        {
          id: product?.id,
          name,
          subtitle,
          category,
          server,
          imageUrl,
          badge,
          description,
          instructions,
          featured,
          active,
          sortOrder,
          packages: validPackages.map((p) => ({
            ...p,
            amountText: p.amountText || p.label,
          })),
        },
        isEditing
      );
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'প্রোডাক্ট সেভ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl shadow-2xl my-8 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            {isEditing ? 'প্রোডাক্ট এডিট করুন' : 'নতুন প্রোডাক্ট যোগ করুন'}
          </h2>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">প্রোডাক্টের নাম *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">সাবটাইটেল</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ক্যাটাগরি</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#E11D48]"
              >
                <option value="topup">UID Top-Up</option>
                <option value="membership">Membership</option>
                <option value="pass">Level Up Pass</option>
                <option value="likes">ID Likes</option>
                <option value="voucher">Voucher</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">সার্ভার</label>
              <select
                value={server}
                onChange={(e) => setServer(e.target.value as GameServer)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#E11D48]"
              >
                <option value="BD">Bangladesh (BD)</option>
                <option value="ID">Indonesia (ID)</option>
                <option value="Global">Global</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ব্যাজ / লেবেল (ঐচ্ছিক)</label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="যেমন: জনপ্রিয়"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">সাজানোর ক্রম (Sort Order)</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ছবি সিলেক্ট করুন বা URL দিন</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {PRESET_IMAGES.map((img) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => setImageUrl(img.url)}
                  className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                    imageUrl === img.url
                      ? 'border-[#E11D48] bg-rose-50 text-[#E11D48] font-semibold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {img.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">বিবরণ</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">নির্দেশনা</label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="accent-[#E11D48]" />
              সাইটে দেখাবে (Active)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#E11D48]" />
              ফিচার্ড (Featured)
            </label>
          </div>

          {/* Packages List */}
          <div className="border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#0F172A]">প্যাকেজ ও মূল্য তালিকা ({packages.length}/20)</h3>
              <button
                type="button"
                onClick={addPackageRow}
                disabled={packages.length >= 20}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                প্যাকেজ যোগ করুন
              </button>
            </div>
            <div className="space-y-2">
              {packages.map((pkg, idx) => (
                <div key={pkg.id} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <input
                    type="text"
                    required
                    placeholder="নাম (e.g. 115 Diamond)"
                    value={pkg.label}
                    onChange={(e) => updatePkg(idx, { label: e.target.value })}
                    className="col-span-5 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded"
                  />
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="৳"
                    value={pkg.price}
                    onChange={(e) => updatePkg(idx, { price: Number(e.target.value) })}
                    className="col-span-2 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded"
                  />
                  <input
                    type="text"
                    placeholder="বোনাস নোট"
                    value={pkg.bonusText}
                    onChange={(e) => updatePkg(idx, { bonusText: e.target.value })}
                    className="col-span-4 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded"
                  />
                  <button
                    type="button"
                    onClick={() => removePkg(idx)}
                    disabled={packages.length <= 1}
                    className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#E11D48]" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#E11D48] rounded-lg hover:bg-[#BE123C] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
