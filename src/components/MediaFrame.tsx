import { useEffect, useState } from 'react';
import {
  Coffee,
  Headphones,
  Home,
  Package,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';
import { resolveImageUrl } from '../lib/assets.ts';

interface MediaFrameProps {
  src?: string;
  alt: string;
  label?: string;
  category?: string;
  subtitle?: string;
  tone?: 'shop' | 'food';
  className?: string;
  imgClassName?: string;
}

function getCategoryIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes('electron') || lower.includes('audio') || lower.includes('tech')) {
    return Headphones;
  }
  if (lower.includes('coffee') || lower.includes('brew') || lower.includes('pantry') || lower.includes('beverage')) {
    return Coffee;
  }
  if (lower.includes('home') || lower.includes('kitchen') || lower.includes('linen')) {
    return Home;
  }
  if (
    lower.includes('restaurant') ||
    lower.includes('biryani') ||
    lower.includes('tiffin') ||
    lower.includes('bakery') ||
    lower.includes('south') ||
    lower.includes('main') ||
    lower.includes('starter') ||
    lower.includes('dessert')
  ) {
    return UtensilsCrossed;
  }
  if (lower.includes('bag') || lower.includes('shop')) {
    return ShoppingBag;
  }
  return Package;
}

export function MediaFrame({
  src,
  alt,
  label,
  category = '',
  subtitle,
  tone = 'shop',
  className = '',
  imgClassName = '',
}: MediaFrameProps) {
  const resolvedSrc = resolveImageUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    const Icon = getCategoryIcon(category || label || alt);
    const isFood = tone === 'food';
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden select-none ${
          isFood
            ? 'bg-gradient-to-br from-[#fff7ed] via-[#ffedd5] to-[#fed7aa]/60 dark:from-[#1f1612] dark:via-[#2c1a10] dark:to-[#1a0f0a]'
            : 'bg-gradient-to-br from-[#eff6ff] via-[#e8f0fe] to-[#dbeafe]/70 dark:from-[#0f172a] dark:via-[#172554]/70 dark:to-[#0b1936]'
        } ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="relative flex flex-col items-center text-center px-6 py-4 max-w-[85%]">
          <div
            className={`w-12 h-12 rounded-xl bg-white dark:bg-[#111827] border flex items-center justify-center mb-3 shadow-sm ${
              isFood
                ? 'border-[#fc8019]/25 text-[#fc8019]'
                : 'border-[#2874f0]/25 text-[#2874f0]'
            }`}
          >
            <Icon className="w-5 h-5" strokeWidth={1.8} />
          </div>
          <span className="text-[11px] font-semibold text-[#64748b] dark:text-[#94a3b8] mb-1">
            {category || (isFood ? 'Fresh Kitchen' : 'Store Selection')}
          </span>
          <span className="font-display text-sm font-bold text-[#172337] dark:text-[#f1f5f9] leading-snug line-clamp-2">
            {label || alt}
          </span>
          {subtitle && (
            <span className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-1 tabular-nums">
              {subtitle}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${imgClassName}`}
    />
  );
}
