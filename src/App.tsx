/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  ArrowRight,
  Heart,
  Moon,
  Plus,
  Search,
  Star,
  Sun,
} from 'lucide-react';
import { auth, authFetch } from './lib/firebase.ts';
import {
  apiGetRestaurantWithMenu,
  apiListMenuItems,
  apiListProducts,
  apiListRestaurants,
  isStandaloneMode,
} from './lib/api.ts';
import type {
  AppUser,
  CartEntry,
  MenuItem,
  Order,
  Product,
  Restaurant,
  RestaurantWithMenu,
} from './types.ts';
import { discountPercent, formatINR, HERO_IMAGE_URL } from './utils/format.ts';
import { MediaFrame } from './components/MediaFrame.tsx';
import { ProductModal } from './components/ProductModal.tsx';
import { RestaurantMenuView } from './components/RestaurantMenuView.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { OrdersView } from './components/OrdersView.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';
import { SubmissionGuideModal } from './components/SubmissionGuideModal.tsx';

type View = 'storefront' | 'products' | 'restaurants' | 'wishlist' | 'orders' | 'admin';

const CART_STORAGE_KEY = 'koramart_cart_v1';
const WISHLIST_STORAGE_KEY = 'koramart_wishlist_v1';
const THEME_STORAGE_KEY = 'koramart_theme_v1';

function loadInitialCart(): CartEntry[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialWishlist(): number[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function loadInitialDark(): boolean {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

export default function App() {
  const [view, setView] = useState<View>('storefront');
  const [products, setProducts] = useState<Product[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [allMenuItems, setAllMenuItems] = useState<MenuItem[]>([]);
  const [activeRestaurant, setActiveRestaurant] = useState<RestaurantWithMenu | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'discount'>('featured');
  const [storefrontTab, setStorefrontTab] = useState<'all' | 'products' | 'restaurants'>('all');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartEntry[]>(loadInitialCart);
  const [wishlistIds, setWishlistIds] = useState<number[]>(loadInitialWishlist);
  const [isDark, setIsDark] = useState<boolean>(loadInitialDark);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [toast, setToast] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
    const meta = document.getElementById('theme-color-meta');
    if (meta) {
      meta.setAttribute('content', isDark ? '#0b1120' : '#0b1936');
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage quota errors
    }
  }, [wishlistIds]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError('');
    try {
      const [loadedProducts, loadedRestaurants, loadedMenuItems] = await Promise.all([
        apiListProducts(),
        apiListRestaurants(),
        apiListMenuItems(),
      ]);
      setProducts(loadedProducts);
      setRestaurants(loadedRestaurants);
      setAllMenuItems(loadedMenuItems);
      setStandalone(isStandaloneMode());
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Unable to connect to catalog.');
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const syncUserProfile = useCallback(async () => {
    if (isStandaloneMode()) {
      setCurrentUser(null);
      setAuthLoading(false);
      return;
    }
    if (!auth.currentUser) {
      setCurrentUser(null);
      setAuthLoading(false);
      return;
    }
    setAuthLoading(true);
    try {
      const res = await authFetch('/api/auth/me');
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        setCurrentUser(data.user as AppUser);
      } else {
        setCurrentUser(null);
      }
    } catch {
      setCurrentUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, () => {
      syncUserProfile();
    });
    return () => unsub();
  }, [syncUserProfile]);

  const openRestaurantMenu = async (restaurantId: number) => {
    setCatalogError('');
    try {
      const restaurant = await apiGetRestaurantWithMenu(restaurantId);
      setStandalone(isStandaloneMode());
      setActiveRestaurant(restaurant);
      setView('restaurants');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Failed to load restaurant menu.');
    }
  };

  const toggleWishlist = (productId: number) => {
    setWishlistIds((prev) => {
      if (prev.includes(productId)) {
        showToast('Removed from wishlist');
        return prev.filter((id) => id !== productId);
      }
      showToast('Saved to wishlist');
      return [...prev, productId];
    });
  };

  const addProductToCart = (product: Product, qty = 1) => {
    const key = `product-${product.id}`;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const next = [...prev];
        const newQty = Math.min(product.stock || next[idx].quantity + qty, next[idx].quantity + qty);
        next[idx] = { ...next[idx], quantity: newQty };
        return next;
      }
      return [
        ...prev,
        {
          key,
          itemType: 'product',
          itemId: product.id,
          name: product.name,
          unitPrice: product.price,
          quantity: qty,
          imageUrl: product.imageUrl,
          subtitle: product.unit,
        },
      ];
    });
    showToast(`Added ${product.name} to bag`);
  };

  const addMenuItemToCart = (item: MenuItem, restaurantName: string) => {
    const key = `menu-${item.id}`;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          key,
          itemType: 'menu',
          itemId: item.id,
          name: item.name,
          unitPrice: item.price,
          quantity: 1,
          imageUrl: item.imageUrl,
          subtitle: restaurantName,
          restaurantName,
        },
      ];
    });
    showToast(`Added ${item.name} to bag`);
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleOrderPlaced = (order: Order) => {
    setCart([]);
    setRecentOrders((prev) => [order, ...prev]);
    loadCatalog();
  };

  const totalBagCount = useMemo(
    () => cart.reduce((sum, i) => sum + i.quantity, 0),
    [cart],
  );

  const productCategories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => set.add(p.category));
    return ['All', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'discount') {
      return [...list].sort((a, b) => {
        const da = discountPercent(a.price, a.compareAtPrice) ?? 0;
        const db = discountPercent(b.price, b.compareAtPrice) ?? 0;
        return db - da;
      });
    }
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds],
  );

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return restaurants;
    return restaurants.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q),
    );
  }, [restaurants, searchQuery]);

  const matchingDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allMenuItems
      .filter(
        (m) =>
          m.isAvailable &&
          (m.name.toLowerCase().includes(q) ||
            m.category.toLowerCase().includes(q) ||
            (m.restaurantName ?? '').toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [allMenuItems, searchQuery]);

  const curatedCombos = useMemo(() => {
    const pairs: Array<{
      id: string;
      title: string;
      subtitle: string;
      product: Product;
      dish: MenuItem;
    }> = [];

    const filterCoffee = products.find((p) => p.slug === 'single-estate-filter-coffee');
    const masalaDosa = allMenuItems.find((m) => m.name.toLowerCase().includes('masala dosa'));
    if (filterCoffee && masalaDosa && filterCoffee.stock > 0 && masalaDosa.isAvailable) {
      pairs.push({
        id: 'morning-pair',
        title: 'South Indian Morning Pairing',
        subtitle: 'Chikmagalur filter coffee + crisp ghee roast dosa delivered together',
        product: filterCoffee,
        dish: masalaDosa,
      });
    }

    const oliveOil = products.find((p) => p.slug === 'cold-pressed-extra-virgin-olive-oil');
    const biryani = allMenuItems.find((m) => m.name.toLowerCase().includes('hyderabadi chicken'));
    if (oliveOil && biryani && oliveOil.stock > 0 && biryani.isAvailable) {
      pairs.push({
        id: 'dinner-pair',
        title: 'Weekend Hosting Pairing',
        subtitle: 'Estate olive oil for the pantry + saffron dum biryani for tonight',
        product: oliveOil,
        dish: biryani,
      });
    }

    return pairs;
  }, [products, allMenuItems]);

  const addComboToCart = (product: Product, dish: MenuItem) => {
    addProductToCart(product, 1);
    addMenuItemToCart(dish, dish.restaurantName || 'Partner Kitchen');
    showToast(`Added ${product.name} + ${dish.name} to bag`);
  };

  const navigate = (next: View) => {
    setView(next);
    if (next !== 'restaurants') setActiveRestaurant(null);
    if (next === 'storefront') setStorefrontTab('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderProductCard = (product: Product) => {
    const outOfStock = product.stock <= 0;
    const saved = wishlistIds.includes(product.id);
    const off = discountPercent(product.price, product.compareAtPrice);

    return (
      <article
        key={product.id}
        className="group relative bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] overflow-hidden flex flex-col shadow-[0_1px_2px_rgba(12,27,58,0.04)] hover:shadow-[0_14px_30px_rgba(12,27,58,0.09)] dark:hover:shadow-[0_14px_30px_rgba(0,0,0,0.4)] transition-all duration-200 hover:-translate-y-0.5"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f1f3f6] dark:bg-[#0b1120]">
          <button
            type="button"
            onClick={() => setSelectedProduct(product)}
            className="w-full h-full text-left cursor-pointer block"
          >
            <MediaFrame
              src={product.imageUrl}
              alt={product.name}
              label={product.name}
              category={product.category}
              subtitle={product.unit}
              tone="shop"
              className="w-full h-full transition-transform duration-300 group-hover:scale-[1.04]"
            />
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`absolute top-3 right-3 w-9 h-9 rounded-full border flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
              saved
                ? 'bg-[#fef2f2] border-[#fecaca] text-[#e23744] dark:bg-[#450a0a] dark:border-[#991b1b]'
                : 'bg-white/95 dark:bg-[#111827]/95 border-[#e3e7ee] dark:border-[#334155] text-[#64748b] dark:text-[#94a3b8] hover:text-[#e23744]'
            }`}
          >
            <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="p-5 flex flex-col flex-1 justify-between gap-4">
          <div>
            <p className="text-xs text-[#64748b] dark:text-[#94a3b8] flex flex-wrap items-center gap-1.5 mb-1.5">
              <span className="font-medium text-[#2874f0] dark:text-[#60a5fa]">
                {product.category}
              </span>
              <span aria-hidden="true">·</span>
              <span className={outOfStock ? 'text-[#e23744] font-medium' : ''}>
                {outOfStock ? 'Out of stock' : product.unit}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setSelectedProduct(product)}
              className="text-left cursor-pointer"
            >
              <h3 className="text-base font-bold text-[#172337] dark:text-[#f1f5f9] leading-snug group-hover:text-[#2874f0] transition-colors">
                {product.name}
              </h3>
            </button>
            <p className="mt-1.5 text-sm text-[#64748b] dark:text-[#94a3b8] line-clamp-2 leading-relaxed">
              {product.description}
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#e3e7ee] dark:border-[#1e293b]">
            <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
              <span className="text-base font-extrabold text-[#172337] dark:text-[#f1f5f9]">
                {formatINR(product.price)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <>
                  <span className="text-xs text-[#64748b] dark:text-[#94a3b8] line-through">
                    {formatINR(product.compareAtPrice)}
                  </span>
                  {off && (
                    <span className="text-[11px] font-bold text-[#16803c] dark:text-[#4ade80]">
                      {off}% off
                    </span>
                  )}
                </>
              )}
            </div>
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addProductToCart(product, 1)}
              className="h-9 px-3.5 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] disabled:bg-[#cbd5e1] dark:disabled:bg-[#334155] text-white text-xs font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" />
              {outOfStock ? 'Sold out' : 'Add'}
            </button>
          </div>
        </div>
      </article>
    );
  };

  const renderRestaurantCard = (restaurant: Restaurant) => (
    <article
      key={restaurant.id}
      className="group bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] overflow-hidden flex flex-col shadow-[0_1px_2px_rgba(12,27,58,0.04)] hover:shadow-[0_14px_30px_rgba(12,27,58,0.09)] dark:hover:shadow-[0_14px_30px_rgba(0,0,0,0.4)] transition-all duration-200 hover:-translate-y-0.5"
    >
      <button
        type="button"
        onClick={() => openRestaurantMenu(restaurant.id)}
        className="aspect-[4/3] w-full overflow-hidden bg-[#fff7ed] dark:bg-[#1f1612] text-left cursor-pointer block"
      >
        <MediaFrame
          src={restaurant.imageUrl}
          alt={restaurant.name}
          label={restaurant.name}
          category={restaurant.cuisine}
          subtitle={`${restaurant.deliveryTime} · ${restaurant.rating} rating`}
          tone="food"
          className="w-full h-full transition-transform duration-300 group-hover:scale-[1.04]"
        />
      </button>
      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          <p className="text-xs text-[#64748b] dark:text-[#94a3b8] flex flex-wrap items-center gap-1.5 mb-1.5">
            <span className="font-semibold text-[#fc8019]">{restaurant.cuisine}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{restaurant.deliveryTime}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#16803c] dark:text-[#4ade80] tabular-nums">
              <Star className="w-3 h-3 fill-current" />
              {restaurant.rating}
            </span>
          </p>
          <h3 className="text-lg font-bold text-[#172337] dark:text-[#f1f5f9] leading-snug group-hover:text-[#fc8019] transition-colors">
            {restaurant.name}
          </h3>
          <p className="mt-1.5 text-sm text-[#64748b] dark:text-[#94a3b8] line-clamp-2 leading-relaxed">
            {restaurant.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#e3e7ee] dark:border-[#1e293b]">
          <span className="text-xs text-[#64748b] dark:text-[#94a3b8] tabular-nums">
            {restaurant.menuCount ?? 0} dishes ·{' '}
            <span
              className={
                restaurant.isOpen
                  ? 'text-[#16803c] dark:text-[#4ade80] font-semibold'
                  : 'text-[#e23744] font-semibold'
              }
            >
              {restaurant.isOpen ? 'Open' : 'Closed'}
            </span>
          </span>
          <button
            type="button"
            onClick={() => openRestaurantMenu(restaurant.id)}
            className="h-9 px-3.5 rounded-lg bg-[#fc8019] hover:bg-[#e86e0c] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            View menu
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f1f3f6] dark:bg-[#0b1120] text-[#172337] dark:text-[#f1f5f9]">
      {/* Strict 3-Zone Top Bar in RoshMart Deep Navy */}
      <header className="sticky top-0 z-40 bg-[#0c1b3a] text-white border-b border-white/10">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('storefront')}
            className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            KoraMart
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#cbd5e1]">
            {(
              [
                ['products', 'Products'],
                ['restaurants', 'Restaurants'],
                ['wishlist', 'Wishlist'],
                ['orders', 'Orders'],
                ['admin', 'Admin'],
              ] as Array<[View, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => navigate(key)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  view === key
                    ? 'text-[#ffe500] border-b-2 border-[#ffe500]'
                    : 'hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="h-10 px-4 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
          >
            Bag ({totalBagCount})
          </button>
        </div>

        <nav className="md:hidden border-t border-white/10 px-6 flex items-center gap-5 overflow-x-auto h-11 text-xs font-medium text-[#cbd5e1]">
          {(
            [
              ['storefront', 'Home'],
              ['products', 'Products'],
              ['restaurants', 'Restaurants'],
              ['wishlist', 'Wishlist'],
              ['orders', 'Orders'],
              ['admin', 'Admin'],
            ] as Array<[View, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => navigate(key)}
              className={`whitespace-nowrap shrink-0 cursor-pointer ${
                view === key ? 'text-[#ffe500] font-bold' : ''
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1">
        {catalogError && (
          <div className="max-w-[1200px] mx-auto px-6 pt-6">
            <div className="p-4 rounded-xl bg-[#fef2f2] dark:bg-[#450a0a] border border-[#fecaca] dark:border-[#991b1b] text-sm text-[#991b1b] dark:text-[#fca5a5]">
              {catalogError}
            </div>
          </div>
        )}

        {view === 'admin' ? (
          <AdminPanel
            currentUser={currentUser}
            authLoading={authLoading}
            standaloneMode={standalone}
            onAuthRefresh={syncUserProfile}
            onCatalogChanged={loadCatalog}
          />
        ) : view === 'orders' ? (
          <OrdersView recentOrders={recentOrders} />
        ) : view === 'wishlist' ? (
          <section className="max-w-[1200px] mx-auto px-6 py-10 sm:py-14">
            <div className="mb-8">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9]">
                Wishlist
              </h1>
              <p className="mt-2 text-sm text-[#64748b] dark:text-[#94a3b8]">
                {wishlistProducts.length} saved{' '}
                {wishlistProducts.length === 1 ? 'item' : 'items'}. Move products straight to
                your bag whenever you are ready.
              </p>
            </div>
            {wishlistProducts.length === 0 ? (
              <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-12 text-center">
                <p className="text-base font-bold text-[#172337] dark:text-[#f1f5f9]">
                  No saved items yet
                </p>
                <p className="mt-1.5 text-sm text-[#64748b] dark:text-[#94a3b8]">
                  Tap the heart icon on any product to save it here.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('products')}
                  className="mt-6 h-10 px-5 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] text-white text-sm font-bold cursor-pointer"
                >
                  Browse products
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {wishlistProducts.map(renderProductCard)}
              </div>
            )}
          </section>
        ) : view === 'restaurants' && activeRestaurant ? (
          <RestaurantMenuView
            restaurant={activeRestaurant}
            cart={cart}
            onBack={() => setActiveRestaurant(null)}
            onAddMenuItem={addMenuItemToCart}
            onUpdateCartQty={updateCartQty}
          />
        ) : view === 'products' ? (
          <section className="max-w-[1200px] mx-auto px-6 py-10 sm:py-14">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9]">
                  Shop Products
                </h1>
                <p className="mt-2 text-sm text-[#64748b] dark:text-[#94a3b8]">
                  Live inventory from our database. Free delivery on orders above ₹499.
                </p>
              </div>
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#e3e7ee] dark:border-[#1e293b] bg-white dark:bg-[#111827] text-sm focus:border-[#2874f0] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#e5e7eb]/80 dark:bg-[#1e293b] rounded-lg w-fit">
                {productCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-white dark:bg-[#0b1120] text-[#2874f0] dark:text-[#60a5fa] shadow-sm'
                        : 'text-[#64748b] dark:text-[#94a3b8] hover:text-[#172337] dark:hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc' | 'discount')
                }
                className="h-10 px-3 rounded-lg border border-[#e3e7ee] dark:border-[#1e293b] bg-white dark:bg-[#111827] text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] focus:border-[#2874f0] focus:outline-none w-fit"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="discount">Biggest Discount</option>
              </select>
            </div>

            {loadingCatalog ? (
              <div className="py-16 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
                Loading products...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-12 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
                No products match your search.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {filteredProducts.map(renderProductCard)}
              </div>
            )}
          </section>
        ) : view === 'restaurants' ? (
          <section className="max-w-[1200px] mx-auto px-6 py-10 sm:py-14">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9]">
                  Restaurants &amp; Menus
                </h1>
                <p className="mt-2 text-sm text-[#64748b] dark:text-[#94a3b8]">
                  Browse full kitchen menus with Veg, Non-Veg, and Vegan filters.
                </p>
              </div>
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search restaurants or cuisine..."
                  className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#e3e7ee] dark:border-[#1e293b] bg-white dark:bg-[#111827] text-sm focus:border-[#fc8019] focus:outline-none"
                />
              </div>
            </div>

            {loadingCatalog ? (
              <div className="py-16 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
                Loading restaurants...
              </div>
            ) : filteredRestaurants.length === 0 ? (
              <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-12 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
                No restaurants match your search.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {filteredRestaurants.map(renderRestaurantCard)}
              </div>
            )}
          </section>
        ) : (
          /* Home Storefront View (Hero -> Dual Catalog -> Footer) */
          <>
            <section className="bg-gradient-to-br from-[#0c1b3a] via-[#102552] to-[#0f2a6b] text-white">
              <div className="max-w-[1200px] mx-auto px-6 py-10 sm:py-14">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                  <div className="lg:col-span-5 flex flex-col justify-center">
                    <p className="text-xs font-semibold text-[#ffe500] mb-3">
                      Products &amp; food ordering in one place
                    </p>
                    <h1 className="font-display text-[clamp(2.25rem,4vw,3.35rem)] font-extrabold tracking-tight leading-[1.08] text-white text-balance">
                      Shop smart and order fresh food
                    </h1>
                    <p className="mt-4 text-[15px] leading-relaxed text-[#cbd5e1] max-w-md">
                      Browse everyday electronics, home goods, and pantry essentials alongside
                      local restaurant menus — pay simply with Cash on Delivery.
                    </p>

                    <div className="relative mt-6">
                      <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            document
                              .getElementById('catalog')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }
                        }}
                        placeholder="Search products, restaurants, or dishes..."
                        className="w-full h-11 pl-10 pr-4 rounded-lg bg-white text-[#172337] placeholder:text-[#64748b] text-sm focus:outline-none"
                      />
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => navigate('products')}
                        className="h-10 px-5 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Shop Products
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('restaurants')}
                        className="h-10 px-5 rounded-lg bg-[#fc8019] hover:bg-[#e86e0c] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Order Food
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsDark((d) => !d)}
                        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                        className="h-10 px-3.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                        {isDark ? 'Light' : 'Dark'}
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[380px] rounded-2xl overflow-hidden border border-white/15 bg-[#0b1936] shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
                    <MediaFrame
                      src={HERO_IMAGE_URL}
                      alt="Curated pantry groceries, tableware, and freshly plated meals"
                      label="KoraMart"
                      category="Shop & Dine"
                      tone="shop"
                      className="w-full h-full"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="max-w-[1200px] mx-auto px-6 -mt-6 relative z-10">
              <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] shadow-sm p-5 sm:p-6 grid grid-cols-2 md:grid-cols-4 gap-5 text-sm">
                <div>
                  <p className="font-bold text-[#172337] dark:text-[#f1f5f9]">Cash on Delivery</p>
                  <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
                    Zero online payment needed
                  </p>
                </div>
                <div>
                  <p className="font-bold text-[#172337] dark:text-[#f1f5f9]">Free over ₹499</p>
                  <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
                    ₹40 flat rate below threshold
                  </p>
                </div>
                <div>
                  <p className="font-bold text-[#172337] dark:text-[#f1f5f9]">One Combined Bag</p>
                  <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
                    Mix retail goods &amp; hot meals
                  </p>
                </div>
                <div>
                  <p className="font-bold text-[#172337] dark:text-[#f1f5f9]">Wishlist &amp; Track</p>
                  <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
                    Save items &amp; monitor status
                  </p>
                </div>
              </div>
            </section>

            <section id="catalog" className="max-w-[1200px] mx-auto px-6 py-10 sm:py-12">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e3e7ee] dark:border-[#1e293b] mb-8">
                <div className="flex items-center gap-1 p-1 bg-[#e5e7eb]/80 dark:bg-[#1e293b] rounded-lg w-fit">
                  {(
                    [
                      ['all', 'All Catalog'],
                      ['products', 'Products'],
                      ['restaurants', 'Restaurants'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStorefrontTab(key)}
                      className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        storefrontTab === key
                          ? 'bg-white dark:bg-[#0b1120] text-[#172337] dark:text-[#f1f5f9] shadow-sm'
                          : 'text-[#64748b] dark:text-[#94a3b8] hover:text-[#172337] dark:hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {storefrontTab !== 'restaurants' && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {productCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          selectedCategory === cat
                            ? 'bg-[#2874f0] text-white'
                            : 'text-[#64748b] dark:text-[#94a3b8] hover:text-[#172337] dark:hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {loadingCatalog ? (
                <div className="py-16 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
                  Loading catalog...
                </div>
              ) : (
                <div className="space-y-14">
                  {storefrontTab !== 'restaurants' && (
                    <div>
                      <div className="flex items-baseline justify-between mb-6">
                        <h2 className="text-2xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9]">
                          Top Deals &amp; Products
                        </h2>
                        <button
                          type="button"
                          onClick={() => navigate('products')}
                          className="text-xs font-bold text-[#2874f0] dark:text-[#60a5fa] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          View all products
                        </button>
                      </div>
                      {filteredProducts.length === 0 ? (
                        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-10 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
                          No products match your filter.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                          {(storefrontTab === 'all' && !searchQuery && selectedCategory === 'All'
                            ? filteredProducts.slice(0, 8)
                            : filteredProducts
                          ).map(renderProductCard)}
                        </div>
                      )}
                    </div>
                  )}

                  {storefrontTab !== 'products' && (
                    <div>
                      <div className="flex items-baseline justify-between mb-6">
                        <h2 className="text-2xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9]">
                          Order from Local Restaurants
                        </h2>
                        <button
                          type="button"
                          onClick={() => navigate('restaurants')}
                          className="text-xs font-bold text-[#fc8019] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Browse all menus
                        </button>
                      </div>
                      {filteredRestaurants.length === 0 ? (
                        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-10 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
                          No restaurants match your search.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          {filteredRestaurants.map(renderRestaurantCard)}
                        </div>
                      )}
                    </div>
                  )}

                  {searchQuery.trim() && matchingDishes.length > 0 && (
                    <div>
                      <h2 className="text-xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9] mb-5">
                        Matching Dishes ({matchingDishes.length})
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {matchingDishes.map((dish) => (
                          <div
                            key={dish.id}
                            className="bg-white dark:bg-[#111827] rounded-xl border border-[#e3e7ee] dark:border-[#1e293b] p-4 flex items-center justify-between gap-4"
                          >
                            <div className="min-w-0">
                              <p className="text-xs text-[#fc8019] font-semibold truncate">
                                {dish.restaurantName} · {dish.category}
                              </p>
                              <p className="text-sm font-bold text-[#172337] dark:text-[#f1f5f9] truncate mt-0.5">
                                {dish.name}
                              </p>
                              <p className="text-sm font-extrabold text-[#172337] dark:text-[#f1f5f9] tabular-nums mt-1">
                                {formatINR(dish.price)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                addMenuItemToCart(dish, dish.restaurantName || 'Partner Kitchen')
                              }
                              className="h-9 px-3.5 rounded-lg bg-[#fc8019] hover:bg-[#e86e0c] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Add Dish
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {!searchQuery.trim() && storefrontTab === 'all' && curatedCombos.length > 0 && (
                    <div>
                      <div className="mb-6">
                        <h2 className="text-2xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9]">
                          Market + Meal Pairings
                        </h2>
                        <p className="text-sm text-[#64748b] dark:text-[#94a3b8] mt-1">
                          Add store essentials and hot restaurant dishes together in one tap.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {curatedCombos.map((combo) => {
                          const total = combo.product.price + combo.dish.price;
                          return (
                            <article
                              key={combo.id}
                              className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-5 sm:p-6 flex flex-col sm:flex-row items-stretch justify-between gap-5 shadow-[0_1px_2px_rgba(12,27,58,0.04)]"
                            >
                              <div className="flex items-center gap-3 shrink-0">
                                <div className="w-24 h-24 rounded-xl overflow-hidden bg-[#f1f3f6] dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#1e293b]">
                                  <MediaFrame
                                    src={combo.product.imageUrl}
                                    alt={combo.product.name}
                                    label={combo.product.name}
                                    category={combo.product.category}
                                    tone="shop"
                                    className="w-full h-full"
                                  />
                                </div>
                                <span className="text-sm font-bold text-[#64748b]">+</span>
                                <div className="w-24 h-24 rounded-xl overflow-hidden bg-[#fff7ed] dark:bg-[#1f1612] border border-[#e3e7ee] dark:border-[#1e293b]">
                                  <MediaFrame
                                    src={combo.dish.imageUrl}
                                    alt={combo.dish.name}
                                    label={combo.dish.name}
                                    category={combo.dish.category}
                                    tone="food"
                                    className="w-full h-full"
                                  />
                                </div>
                              </div>

                              <div className="flex-1 flex flex-col justify-between gap-3 min-w-0">
                                <div>
                                  <h3 className="text-base font-extrabold text-[#172337] dark:text-[#f1f5f9]">
                                    {combo.title}
                                  </h3>
                                  <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-1 leading-relaxed">
                                    {combo.subtitle}
                                  </p>
                                </div>
                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#e3e7ee] dark:border-[#1e293b]">
                                  <span className="text-base font-extrabold text-[#172337] dark:text-[#f1f5f9] tabular-nums">
                                    {formatINR(total)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => addComboToCart(combo.product, combo.dish)}
                                    className="h-9 px-4 rounded-lg bg-[#0c1b3a] hover:bg-[#183063] dark:bg-[#2874f0] dark:hover:bg-[#1857c2] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Add both to bag
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="mt-16 border-t border-[#e3e7ee] dark:border-[#1e293b] bg-white dark:bg-[#0c1b3a]">
        <div className="max-w-[1200px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748b] dark:text-[#cbd5e1]">
          <p>
            © {new Date().getFullYear()} KoraMart. Shop Smart &amp; Order Food with Cash on
            Delivery.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('products')}
              className="hover:text-[#172337] dark:hover:text-white cursor-pointer"
            >
              Products
            </button>
            <button
              type="button"
              onClick={() => navigate('restaurants')}
              className="hover:text-[#172337] dark:hover:text-white cursor-pointer"
            >
              Restaurants
            </button>
            <button
              type="button"
              onClick={() => navigate('wishlist')}
              className="hover:text-[#172337] dark:hover:text-white cursor-pointer"
            >
              Wishlist ({wishlistIds.length})
            </button>
            <button
              type="button"
              onClick={() => navigate('orders')}
              className="hover:text-[#172337] dark:hover:text-white cursor-pointer"
            >
              Orders
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="hover:text-[#172337] dark:hover:text-white cursor-pointer"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="hover:text-[#172337] dark:hover:text-white cursor-pointer"
            >
              {isDark ? 'Light mode' : 'Dark mode'}
            </button>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="text-[#2874f0] dark:text-[#60a5fa] font-semibold hover:underline cursor-pointer"
            >
              Source &amp; Vercel guide
            </button>
          </div>
        </div>
      </footer>

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#0c1b3a] text-white text-xs font-semibold shadow-lg border border-white/10 whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      <ProductModal
        product={selectedProduct}
        wishlisted={selectedProduct ? wishlistIds.includes(selectedProduct.id) : false}
        onToggleWishlist={toggleWishlist}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={addProductToCart}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemove={removeCartItem}
        onOrderPlaced={handleOrderPlaced}
        onViewOrders={() => navigate('orders')}
      />

      <SubmissionGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
