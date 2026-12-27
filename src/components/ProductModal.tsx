import { useEffect, useState } from 'react';
import { Heart, Minus, Plus, X } from 'lucide-react';
import type { Product } from '../types.ts';
import { discountPercent, formatINR } from '../utils/format.ts';
import { MediaFrame } from './MediaFrame.tsx';

interface ProductModalProps {
  product: Product | null;
  wishlisted: boolean;
  onToggleWishlist: (productId: number) => void;
  onClose: () => void;
  onAddToCart: (product: Product, qty: number) => void;
}

export function ProductModal({
  product,
  wishlisted,
  onToggleWishlist,
  onClose,
  onAddToCart,
}: ProductModalProps) {
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;
  const off = discountPercent(product.price, product.compareAtPrice);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="relative w-full max-w-3xl bg-white dark:bg-[#111827] rounded-2xl overflow-hidden shadow-2xl border border-[#e3e7ee] dark:border-[#1e293b] grid grid-cols-1 md:grid-cols-2 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/90 dark:bg-[#0b1120]/90 hover:bg-white dark:hover:bg-[#1e293b] border border-[#e3e7ee] dark:border-[#334155] flex items-center justify-center text-[#172337] dark:text-[#f1f5f9] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-[4/3] md:aspect-auto md:min-h-[380px] bg-[#f1f3f6] dark:bg-[#0b1120]">
          <MediaFrame
            src={product.imageUrl}
            alt={product.name}
            label={product.name}
            category={product.category}
            subtitle={product.unit}
            tone="shop"
            className="w-full h-full"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs text-[#64748b] dark:text-[#94a3b8] flex flex-wrap items-center gap-2 mb-3">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.unit}</span>
              <span aria-hidden="true">·</span>
              <span className={outOfStock ? 'text-[#e23744] font-medium' : 'text-[#16803c] dark:text-[#4ade80] font-medium'}>
                {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
              </span>
            </p>

            <h2 className="text-2xl font-bold tracking-tight text-[#172337] dark:text-[#f1f5f9] leading-tight">
              {product.name}
            </h2>

            <div className="mt-4 flex flex-wrap items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-extrabold text-[#172337] dark:text-[#f1f5f9]">
                {formatINR(product.price)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <>
                  <span className="text-sm text-[#64748b] dark:text-[#94a3b8] line-through">
                    {formatINR(product.compareAtPrice)}
                  </span>
                  {off && (
                    <span className="text-xs font-bold text-[#16803c] dark:text-[#4ade80]">
                      {off}% off
                    </span>
                  )}
                </>
              )}
            </div>

            <p className="mt-5 text-sm sm:text-[15px] leading-relaxed text-[#475569] dark:text-[#cbd5e1]">
              {product.description}
            </p>

            <div className="mt-6 pt-5 border-t border-[#e3e7ee] dark:border-[#1e293b] space-y-2 text-xs text-[#64748b] dark:text-[#94a3b8]">
              <p>Payment: Cash on Delivery (no online payment required)</p>
              <p>Delivery: Free above ₹499, or ₹40 standard delivery</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className={`w-11 h-11 rounded-lg border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                wishlisted
                  ? 'bg-[#fef2f2] border-[#fecaca] text-[#e23744] dark:bg-[#450a0a] dark:border-[#991b1b]'
                  : 'bg-white dark:bg-[#0b1120] border-[#e3e7ee] dark:border-[#334155] text-[#64748b] dark:text-[#94a3b8] hover:text-[#e23744]'
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
            </button>

            <div className="flex items-center border border-[#e3e7ee] dark:border-[#334155] rounded-lg bg-[#f1f3f6] dark:bg-[#0b1120] shrink-0">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={outOfStock || qty <= 1}
                aria-label="Decrease quantity"
                className="w-9 h-11 flex items-center justify-center text-[#172337] dark:text-[#f1f5f9] disabled:opacity-35 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-7 text-center text-sm font-semibold tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                disabled={outOfStock || qty >= product.stock}
                aria-label="Increase quantity"
                className="w-9 h-11 flex items-center justify-center text-[#172337] dark:text-[#f1f5f9] disabled:opacity-35 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onAddToCart(product, qty);
                onClose();
              }}
              className="flex-1 h-11 px-4 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] disabled:bg-[#cbd5e1] dark:disabled:bg-[#334155] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              {outOfStock ? 'Unavailable' : `Add · ${formatINR(product.price * qty)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
