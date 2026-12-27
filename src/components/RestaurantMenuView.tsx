import { useMemo, useState } from 'react';
import { ArrowLeft, Minus, Plus, Star } from 'lucide-react';
import type { CartEntry, MenuItem, RestaurantWithMenu } from '../types.ts';
import { dietaryLabel, formatINR } from '../utils/format.ts';
import { MediaFrame } from './MediaFrame.tsx';

interface RestaurantMenuViewProps {
  restaurant: RestaurantWithMenu;
  cart: CartEntry[];
  onBack: () => void;
  onAddMenuItem: (item: MenuItem, restaurantName: string) => void;
  onUpdateCartQty: (key: string, delta: number) => void;
}

export function RestaurantMenuView({
  restaurant,
  cart,
  onBack,
  onAddMenuItem,
  onUpdateCartQty,
}: RestaurantMenuViewProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'non-veg' | 'vegan'>('all');

  const categories = useMemo(() => {
    const set = new Set<string>();
    restaurant.menuItems.forEach((m) => set.add(m.category));
    return ['All', ...Array.from(set)];
  }, [restaurant.menuItems]);

  const filteredItems = useMemo(() => {
    return restaurant.menuItems.filter((m) => {
      if (selectedCategory !== 'All' && m.category !== selectedCategory) return false;
      if (dietFilter !== 'all' && m.dietary !== dietFilter) return false;
      return true;
    });
  }, [restaurant.menuItems, selectedCategory, dietFilter]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cart) {
      map.set(c.key, c.quantity);
    }
    return map;
  }, [cart]);

  return (
    <section className="max-w-[1200px] mx-auto px-6 py-8 sm:py-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#64748b] dark:text-[#94a3b8] hover:text-[#fc8019] transition-colors mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to restaurants
      </button>

      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch mb-8">
        <div className="md:col-span-5 aspect-[4/3] md:aspect-auto bg-[#fff7ed] dark:bg-[#1f1612]">
          <MediaFrame
            src={restaurant.imageUrl}
            alt={restaurant.name}
            label={restaurant.name}
            category={restaurant.cuisine}
            subtitle={restaurant.deliveryTime}
            tone="food"
            className="w-full h-full"
          />
        </div>
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <p className="text-xs text-[#64748b] dark:text-[#94a3b8] flex flex-wrap items-center gap-2 mb-3">
            <span className="font-medium text-[#fc8019]">{restaurant.cuisine}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{restaurant.deliveryTime}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#16803c] dark:text-[#4ade80] tabular-nums">
              <Star className="w-3.5 h-3.5 fill-current" />
              {restaurant.rating}
            </span>
            <span aria-hidden="true">·</span>
            <span className={restaurant.isOpen ? 'text-[#16803c] dark:text-[#4ade80] font-medium' : 'text-[#e23744] font-medium'}>
              {restaurant.isOpen ? 'Open now' : 'Closed'}
            </span>
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9] text-balance">
            {restaurant.name}
          </h1>
          <p className="mt-3 text-[15px] text-[#475569] dark:text-[#cbd5e1] leading-relaxed max-w-xl">
            {restaurant.description}
          </p>
          <p className="mt-5 pt-4 border-t border-[#e3e7ee] dark:border-[#1e293b] text-xs text-[#64748b] dark:text-[#94a3b8]">
            {restaurant.address} · Open {restaurant.openingHours}
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e3e7ee] dark:border-[#1e293b] mb-6">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#e5e7eb]/80 dark:bg-[#1e293b] rounded-lg w-fit">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-white dark:bg-[#0b1120] text-[#172337] dark:text-[#f1f5f9] shadow-sm'
                  : 'text-[#64748b] dark:text-[#94a3b8] hover:text-[#172337] dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#e5e7eb]/80 dark:bg-[#1e293b] rounded-lg w-fit">
          {(['all', 'veg', 'non-veg', 'vegan'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDietFilter(d)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                dietFilter === d
                  ? 'bg-white dark:bg-[#0b1120] text-[#172337] dark:text-[#f1f5f9] shadow-sm'
                  : 'text-[#64748b] dark:text-[#94a3b8] hover:text-[#172337] dark:hover:text-white'
              }`}
            >
              {d === 'all' ? 'All' : dietaryLabel(d)}
            </button>
          ))}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-12 text-center">
          <p className="text-sm text-[#64748b] dark:text-[#94a3b8]">
            No menu dishes match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setDietFilter('all');
            }}
            className="mt-4 px-4 py-2 text-xs font-semibold text-[#fc8019] hover:underline cursor-pointer"
          >
            Show all dishes
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#e3e7ee] dark:divide-[#1e293b] bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] overflow-hidden">
          {filteredItems.map((item) => {
            const key = `menu-${item.id}`;
            const inCartQty = cartQtyMap.get(key) ?? 0;
            const disabled = !item.isAvailable || !restaurant.isOpen;

            return (
              <div
                key={item.id}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
              >
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  {item.imageUrl ? (
                    <div className="w-24 h-20 rounded-xl overflow-hidden bg-[#fff7ed] dark:bg-[#1f1612] shrink-0 border border-[#e3e7ee] dark:border-[#1e293b]">
                      <MediaFrame
                        src={item.imageUrl}
                        alt={item.name}
                        label={item.name}
                        category={item.category}
                        tone="food"
                        className="w-full h-full"
                      />
                    </div>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[#64748b] dark:text-[#94a3b8] flex flex-wrap items-center gap-2 mb-1">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.dietary === 'non-veg'
                            ? 'text-[#e23744] font-semibold'
                            : 'text-[#16803c] dark:text-[#4ade80] font-semibold'
                        }
                      >
                        {dietaryLabel(item.dietary)}
                      </span>
                      {item.isPopular && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#fc8019] font-semibold">Bestseller</span>
                        </>
                      )}
                      {!item.isAvailable && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#e23744] font-medium">Sold out</span>
                        </>
                      )}
                    </p>
                    <h3 className="text-base font-bold text-[#172337] dark:text-[#f1f5f9]">
                      {item.name}
                    </h3>
                    <p className="mt-1 text-sm text-[#64748b] dark:text-[#94a3b8] leading-relaxed max-w-2xl">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                  <span className="text-base font-bold text-[#172337] dark:text-[#f1f5f9] tabular-nums">
                    {formatINR(item.price)}
                  </span>

                  {inCartQty > 0 ? (
                    <div className="flex items-center border border-[#fc8019]/50 rounded-lg bg-[#fff7ed] dark:bg-[#431407]">
                      <button
                        type="button"
                        onClick={() => onUpdateCartQty(key, -1)}
                        aria-label={`Remove one ${item.name}`}
                        className="w-9 h-9 flex items-center justify-center text-[#ea580c] dark:text-[#fdba74] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold text-[#ea580c] dark:text-[#fdba74] tabular-nums">
                        {inCartQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateCartQty(key, 1)}
                        aria-label={`Add one more ${item.name}`}
                        className="w-9 h-9 flex items-center justify-center text-[#ea580c] dark:text-[#fdba74] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onAddMenuItem(item, restaurant.name)}
                      className="h-9 px-4 rounded-lg bg-[#fc8019] hover:bg-[#e86e0c] disabled:bg-[#cbd5e1] dark:disabled:bg-[#334155] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {disabled ? 'Unavailable' : 'Add Dish'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
