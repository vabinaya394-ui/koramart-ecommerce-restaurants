import { BUNDLED_HERO_IMAGE } from '../lib/assets.ts';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function discountPercent(price: number, compareAtPrice: number | null): number | null {
  if (!compareAtPrice || compareAtPrice <= price) return null;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

export const CURATED_IMAGE_OPTIONS = [
  {
    label: 'Editorial Plate (No Photo)',
    url: '',
  },
  {
    label: 'Wireless Headphones',
    url: '/src/assets/images/product_electronics_headphones_1798350515516.jpg',
  },
  {
    label: 'Ceramic Pour-Over Set',
    url: '/src/assets/images/product_artisan_coffee_1798350515012.jpg',
  },
  {
    label: 'Olive Oil & Kitchen Linen',
    url: '/src/assets/images/product_home_essentials_1798350513779.jpg',
  },
  {
    label: 'South Indian Filter Coffee',
    url: '/src/assets/images/product_filter_coffee_1798351782570.jpg',
  },
  {
    label: 'Cotton Table Runner',
    url: '/src/assets/images/product_table_runner_1798351783162.jpg',
  },
  {
    label: 'Braided USB-C Cable',
    url: '/src/assets/images/product_usbc_cable_1798351783105.jpg',
  },
  {
    label: 'Wildflower Forest Honey',
    url: '/src/assets/images/product_forest_honey_1798351783700.jpg',
  },
  {
    label: 'Cast Iron Tadka Pan',
    url: '/src/assets/images/product_tadka_pan_1798351782948.jpg',
  },
  {
    label: 'Saffron Dum Biryani',
    url: '/src/assets/images/restaurant_biryani_feast_1798350513340.jpg',
  },
  {
    label: 'Golden Masala Dosa',
    url: '/src/assets/images/restaurant_south_indian_dosa_1798350515275.jpg',
  },
  {
    label: 'Artisan Cafe Spread',
    url: '/src/assets/images/restaurant_kora_bakehouse_1798351784601.jpg',
  },
];

export const HERO_IMAGE_URL = BUNDLED_HERO_IMAGE;

export function dietaryLabel(dietary: string): string {
  if (dietary === 'vegan') return 'Vegan';
  if (dietary === 'non-veg') return 'Non-Veg';
  return 'Veg';
}

export function statusBadgeClasses(status: string): string {
  switch (status) {
    case 'Delivered':
      return 'text-[#166534] bg-[#f0fdf4] border-[#bbf7d0] dark:text-[#86efac] dark:bg-[#052e16] dark:border-[#166534]';
    case 'Out for Delivery':
    case 'Preparing':
    case 'Confirmed':
      return 'text-[#1d4ed8] bg-[#eff6ff] border-[#bfdbfe] dark:text-[#93c5fd] dark:bg-[#172554] dark:border-[#1d4ed8]';
    case 'Cancelled':
      return 'text-[#991b1b] bg-[#fef2f2] border-[#fecaca] dark:text-[#fca5a5] dark:bg-[#450a0a] dark:border-[#991b1b]';
    default:
      return 'text-[#9a3412] bg-[#fff7ed] border-[#fed7aa] dark:text-[#fdba74] dark:bg-[#431407] dark:border-[#9a3412]';
  }
}
