import { useState, type FormEvent } from 'react';
import { X, LogIn, Mail, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
}

export function AuthModal({ open, onClose, title, subtitle }: AuthModalProps) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail } = useAuth();
  const [mode, setMode] = useState<'google' | 'email-login' | 'email-signup'>('google');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const formatAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('popup-closed-by-user')) {
      return 'সাইন-ইন উইন্ডোটি বন্ধ করা হয়েছে। আবার চেষ্টা করুন।';
    }
    if (msg.includes('operation-not-allowed')) {
      return 'ইমেইল/পাসওয়ার্ড লগইন Firebase Console-এ চালু করা হয়নি। এখনই দ্রুত লগইন করতে "Google দিয়ে সাইন ইন" ব্যবহার করুন।';
    }
    if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
      return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।';
    }
    if (msg.includes('email-already-in-use')) {
      return 'এই ইমেইল দিয়ে ইতিমধ্যেই অ্যাকাউন্ট খোলা আছে।';
    }
    if (msg.includes('weak-password')) {
      return 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।';
    }
    return 'সাইন ইন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
  };

  const handleGoogle = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'email-login') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password, displayName);
      }
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              {title || 'Noyon Shop BD অ্যাকাউন্ট'}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {subtitle || 'অর্ডার ট্র্যাক করতে অথবা এডমিন প্যানেল খুলতে সাইন ইন করুন।'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Segmented Auth Mode */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => { setMode('google'); setError(''); }}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'google' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Google লগইন
            </button>
            <button
              type="button"
              onClick={() => { setMode('email-login'); setError(''); }}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'email-login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ইমেইল লগইন
            </button>
            <button
              type="button"
              onClick={() => { setMode('email-signup'); setError(''); }}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'email-signup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              নতুন অ্যাকাউন্ট
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E11D48]" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'google' ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleGoogle}
                disabled={busy}
                className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-[#0F172A] text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                {busy ? 'সাইন ইন হচ্ছে...' : 'Google দিয়ে সাইন ইন করুন'}
              </button>
              <p className="text-xs text-slate-500 text-center leading-relaxed">
                শপের অনুমোদিত এডমিন Google ইমেইল দিয়ে লগইন করলে স্বয়ংক্রিয়ভাবে এডমিন প্যানেল আনলক হবে।
              </p>
            </div>
          ) : (
            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {mode === 'email-signup' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">আপনার নাম</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="যেমন: নয়ন আহমেদ"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ইমেইল অ্যাড্রেস</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">পাসওয়ার্ড</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="কমপক্ষে ৬ অক্ষর"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E11D48]"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#E11D48] text-white text-sm font-semibold rounded-lg hover:bg-[#BE123C] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                {busy
                  ? 'অপেক্ষা করুন...'
                  : mode === 'email-login'
                  ? 'ইমেইল দিয়ে লগইন করুন'
                  : 'অ্যাকাউন্ট তৈরি করুন'}
              </button>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={busy}
                className="w-full py-2 text-xs font-semibold text-slate-700 hover:text-[#0F172A] cursor-pointer"
              >
                অথবা Google দিয়ে দ্রুত লগইন করুন
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
