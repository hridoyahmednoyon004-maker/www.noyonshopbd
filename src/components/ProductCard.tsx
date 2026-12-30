import { ArrowRight } from 'lucide-react';
import { SafeImage } from './SafeImage';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const minPrice = product.packages.reduce(
    (min, pkg) => (pkg.price < min ? pkg.price : min),
    product.packages[0]?.price ?? 0
  );

  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      className="group text-left bg-white rounded-xl border border-slate-200 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-slate-300 flex flex-col h-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
    >
      <div className="relative aspect-[4/3] w-full bg-[#0F172A] overflow-hidden">
        <SafeImage
          src={product.imageUrl}
          alt={product.name}
          fallbackTitle={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
        {product.badge && (
          <span className="absolute bottom-3 left-3 text-xs font-medium text-white/95 tracking-wide">
            {product.badge}
          </span>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <span>{product.server === 'BD' ? 'BD সার্ভার' : product.server === 'ID' ? 'ID সার্ভার' : 'গ্লোবাল'}</span>
            <span aria-hidden="true">·</span>
            <span>{product.packages.length} টি প্যাক</span>
          </p>
          <h3 className="font-display text-base font-semibold text-[#0F172A] mt-1 leading-snug group-hover:text-[#E11D48] transition-colors">
            {product.name}
          </h3>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#0F172A] font-mono tabular-nums">
            ৳{minPrice} থেকে
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E11D48]">
            টপ-আপ
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </button>
  );
}
