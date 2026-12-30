import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types';

interface NavbarProps {
  shopName: string;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenAuth: () => void;
}

export function Navbar({ shopName, activeView, onNavigate, onOpenAuth }: NavbarProps) {
  const { user, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  const scrollToCatalog = () => {
    onNavigate('home');
    setMobileOpen(false);
    setTimeout(() => {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const linkClass = (active: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
      active
        ? 'text-[#0F172A] border-b-2 border-[#E11D48]'
        : 'text-slate-600 hover:text-[#0F172A] border-b-2 border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => go('home')}
          className="font-display text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
        >
          {shopName}
        </button>

        {/* Zone 2: 4–5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary Navigation">
          <button type="button" onClick={() => go('home')} className={linkClass(activeView === 'home')}>
            হোম
          </button>
          <button type="button" onClick={scrollToCatalog} className={linkClass(activeView === 'product')}>
            টপ-আপ
          </button>
          <button type="button" onClick={() => go('orders')} className={linkClass(activeView === 'orders')}>
            আমার অর্ডার
          </button>
          <button type="button" onClick={() => go('support')} className={linkClass(activeView === 'support')}>
            সাপোর্ট
          </button>
          {isAdmin && (
            <button type="button" onClick={() => go('admin')} className={linkClass(activeView === 'admin')}>
              এডমিন প্যানেল
            </button>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => (isAdmin ? go('admin') : void logout())}
              title={isAdmin ? 'এডমিন প্যানেল খুলুন' : 'লগআউট করুন'}
              className="hidden md:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 max-w-[160px] truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
            >
              {isAdmin ? 'এডমিন ড্যাশবোর্ড' : user.displayName?.split(' ')[0] || 'লগআউট'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden md:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#E11D48] rounded-lg hover:bg-[#BE123C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
            >
              লগইন করুন
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <button type="button" onClick={() => go('home')} className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50">
            হোম
          </button>
          <button type="button" onClick={scrollToCatalog} className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50">
            টপ-আপ প্যাকেজ
          </button>
          <button type="button" onClick={() => go('orders')} className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50">
            আমার অর্ডার
          </button>
          <button type="button" onClick={() => go('support')} className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50">
            সাপোর্ট ও রিভিউ
          </button>
          {isAdmin && (
            <button type="button" onClick={() => go('admin')} className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#E11D48] hover:bg-rose-50">
              এডমিন প্যানেল
            </button>
          )}
          <div className="pt-2 border-t border-slate-100">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  void logout();
                  setMobileOpen(false);
                }}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F172A] rounded-lg"
              >
                লগআউট ({user.email?.split('@')[0]})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#E11D48] rounded-lg"
              >
                লগইন / এডমিন অ্যাক্সেস
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
