import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { LogOut, Pencil, Plus, Trash2, X } from 'lucide-react';
import { authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import {
  ORDER_STATUSES,
  type AdminStats,
  type AppUser,
  type MenuItem,
  type Order,
  type Product,
  type Restaurant,
} from '../types.ts';
import {
  CURATED_IMAGE_OPTIONS,
  dietaryLabel,
  formatDateTime,
  formatINR,
  statusBadgeClasses,
} from '../utils/format.ts';

interface AdminPanelProps {
  currentUser: AppUser | null;
  authLoading: boolean;
  onAuthRefresh: () => void;
  onCatalogChanged: () => void;
}

type AdminTab = 'products' | 'restaurants' | 'menu' | 'orders';

const EMPTY_PRODUCT = {
  name: '',
  category: 'Home & Kitchen',
  description: '',
  price: 499,
  compareAtPrice: '',
  stock: 20,
  unit: '1 pc',
  imageUrl: '',
  isFeatured: false,
  isActive: true,
};

const EMPTY_RESTAURANT = {
  name: '',
  cuisine: 'South Indian',
  description: '',
  address: '',
  deliveryTime: '25-35 min',
  openingHours: '11:00 AM - 10:30 PM',
  rating: '4.6',
  imageUrl: '',
  isOpen: true,
};

const EMPTY_MENU_ITEM = {
  restaurantId: 0,
  name: '',
  category: 'Mains',
  description: '',
  price: 180,
  dietary: 'veg' as 'veg' | 'non-veg' | 'vegan',
  imageUrl: '',
  isAvailable: true,
  isPopular: false,
};

const INPUT_CLASS =
  'w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#334155] text-sm text-[#172337] dark:text-[#f1f5f9] focus:border-[#2874f0] focus:outline-none';

export function AdminPanel({
  currentUser,
  authLoading,
  onAuthRefresh,
  onCatalogChanged,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('products');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuRestaurantFilter, setMenuRestaurantFilter] = useState<string>('all');

  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    type: AdminTab;
    id: number;
    label: string;
  } | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);

  const [restaurantModalOpen, setRestaurantModalOpen] = useState(false);
  const [editingRestaurantId, setEditingRestaurantId] = useState<number | null>(null);
  const [restaurantForm, setRestaurantForm] = useState(EMPTY_RESTAURANT);

  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingMenuId, setEditingMenuId] = useState<number | null>(null);
  const [menuForm, setMenuForm] = useState(EMPTY_MENU_ITEM);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const loadAdminData = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'admin') return;
    setLoadingData(true);
    setError('');
    try {
      const [statsRes, prodRes, restRes, menuRes, ordRes] = await Promise.all([
        authFetch('/api/admin/stats'),
        authFetch('/api/admin/products'),
        fetch('/api/restaurants'),
        fetch('/api/menu-items'),
        authFetch('/api/admin/orders'),
      ]);

      const [statsData, prodData, restData, menuData, ordData] = await Promise.all([
        statsRes.json(),
        prodRes.json(),
        restRes.json(),
        menuRes.json(),
        ordRes.json(),
      ]);

      if (!statsRes.ok) throw new Error(statsData.error || 'Failed to load stats.');
      if (!prodRes.ok) throw new Error(prodData.error || 'Failed to load products.');
      if (!ordRes.ok) throw new Error(ordData.error || 'Failed to load orders.');

      setStats(statsData.stats);
      setProducts(prodData.products ?? []);
      setRestaurants(restData.restaurants ?? []);
      setMenuItems(menuData.menuItems ?? []);
      setOrders(ordData.orders ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin dashboard.');
    } finally {
      setLoadingData(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setError('');
    try {
      await signInWithGoogle();
      onAuthRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in was cancelled or failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    onAuthRefresh();
  };

  const openAddProduct = () => {
    setEditingProductId(null);
    setProductForm(EMPTY_PRODUCT);
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProductForm({
      name: p.name,
      category: p.category,
      description: p.description,
      price: p.price,
      compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
      stock: p.stock,
      unit: p.unit,
      imageUrl: p.imageUrl,
      isFeatured: p.isFeatured,
      isActive: p.isActive,
    });
    setProductModalOpen(true);
  };

  const saveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const payload = {
      name: productForm.name,
      category: productForm.category,
      description: productForm.description,
      price: Number(productForm.price),
      compareAtPrice: productForm.compareAtPrice.trim()
        ? Number(productForm.compareAtPrice)
        : null,
      stock: Number(productForm.stock),
      unit: productForm.unit,
      imageUrl: productForm.imageUrl,
      isFeatured: productForm.isFeatured,
      isActive: productForm.isActive,
    };

    try {
      const res = await authFetch(
        editingProductId ? `/api/admin/products/${editingProductId}` : '/api/admin/products',
        {
          method: editingProductId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save product.');
      setProductModalOpen(false);
      await loadAdminData();
      onCatalogChanged();
      showNotice(editingProductId ? 'Product updated.' : 'Product added.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    }
  };

  const openAddRestaurant = () => {
    setEditingRestaurantId(null);
    setRestaurantForm(EMPTY_RESTAURANT);
    setRestaurantModalOpen(true);
  };

  const openEditRestaurant = (r: Restaurant) => {
    setEditingRestaurantId(r.id);
    setRestaurantForm({
      name: r.name,
      cuisine: r.cuisine,
      description: r.description,
      address: r.address,
      deliveryTime: r.deliveryTime,
      openingHours: r.openingHours,
      rating: r.rating,
      imageUrl: r.imageUrl,
      isOpen: r.isOpen,
    });
    setRestaurantModalOpen(true);
  };

  const saveRestaurant = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await authFetch(
        editingRestaurantId
          ? `/api/admin/restaurants/${editingRestaurantId}`
          : '/api/admin/restaurants',
        {
          method: editingRestaurantId ? 'PUT' : 'POST',
          body: JSON.stringify(restaurantForm),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save restaurant.');
      setRestaurantModalOpen(false);
      await loadAdminData();
      onCatalogChanged();
      showNotice(editingRestaurantId ? 'Restaurant updated.' : 'Restaurant added.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save restaurant.');
    }
  };

  const openAddMenuItem = () => {
    setEditingMenuId(null);
    setMenuForm({
      ...EMPTY_MENU_ITEM,
      restaurantId: restaurants[0]?.id ?? 0,
    });
    setMenuModalOpen(true);
  };

  const openEditMenuItem = (m: MenuItem) => {
    setEditingMenuId(m.id);
    setMenuForm({
      restaurantId: m.restaurantId,
      name: m.name,
      category: m.category,
      description: m.description,
      price: m.price,
      dietary: m.dietary === 'non-veg' || m.dietary === 'vegan' ? m.dietary : 'veg',
      imageUrl: m.imageUrl,
      isAvailable: m.isAvailable,
      isPopular: m.isPopular,
    });
    setMenuModalOpen(true);
  };

  const saveMenuItem = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await authFetch(
        editingMenuId ? `/api/admin/menu-items/${editingMenuId}` : '/api/admin/menu-items',
        {
          method: editingMenuId ? 'PUT' : 'POST',
          body: JSON.stringify({
            ...menuForm,
            restaurantId: Number(menuForm.restaurantId),
            price: Number(menuForm.price),
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save menu item.');
      setMenuModalOpen(false);
      await loadAdminData();
      onCatalogChanged();
      showNotice(editingMenuId ? 'Dish updated.' : 'Dish added.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save dish.');
    }
  };

  const changeOrderStatus = async (orderId: number, status: string) => {
    setError('');
    try {
      const res = await authFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update status.');
      await loadAdminData();
      showNotice(`Order updated to ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update order.');
    }
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    setError('');
    const endpointMap: Record<AdminTab, string> = {
      products: `/api/admin/products/${confirmDelete.id}`,
      restaurants: `/api/admin/restaurants/${confirmDelete.id}`,
      menu: `/api/admin/menu-items/${confirmDelete.id}`,
      orders: `/api/admin/orders/${confirmDelete.id}`,
    };
    try {
      const res = await authFetch(endpointMap[confirmDelete.type], {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed.');
      setConfirmDelete(null);
      await loadAdminData();
      onCatalogChanged();
      showNotice('Item deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete item.');
    }
  };

  if (authLoading) {
    return (
      <section className="max-w-[1200px] mx-auto px-6 py-20 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
        Checking session...
      </section>
    );
  }

  if (!currentUser) {
    return (
      <section className="max-w-md mx-auto px-6 py-20">
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-8 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9]">
            Store Admin
          </h1>
          <p className="mt-2.5 text-sm text-[#64748b] dark:text-[#94a3b8] leading-relaxed">
            Sign in with Google to add, edit, and delete products, restaurants, menu items, and
            manage Cash on Delivery orders.
          </p>
          {error && (
            <div className="mt-4 p-3 rounded-lg bg-[#fef2f2] dark:bg-[#450a0a] border border-[#fecaca] dark:border-[#991b1b] text-xs text-[#991b1b] dark:text-[#fca5a5]">
              {error}
            </div>
          )}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="mt-6 w-full h-11 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
          >
            {signingIn ? 'Signing in...' : 'Sign in with Google'}
          </button>
        </div>
      </section>
    );
  }

  if (currentUser.role !== 'admin') {
    return (
      <section className="max-w-md mx-auto px-6 py-20">
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-8 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9]">
            Admin access required
          </h1>
          <p className="mt-2.5 text-sm text-[#64748b] dark:text-[#94a3b8] leading-relaxed">
            You are signed in as{' '}
            <strong className="text-[#172337] dark:text-[#f1f5f9]">{currentUser.email}</strong>,
            which is registered as a customer account.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-6 h-10 px-5 rounded-lg border border-[#e3e7ee] dark:border-[#334155] text-sm font-semibold text-[#172337] dark:text-[#f1f5f9] hover:bg-[#f1f3f6] dark:hover:bg-[#1e293b] inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </section>
    );
  }

  const filteredMenuItems =
    menuRestaurantFilter === 'all'
      ? menuItems
      : menuItems.filter((m) => String(m.restaurantId) === menuRestaurantFilter);

  return (
    <section className="max-w-[1200px] mx-auto px-6 py-10 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#e3e7ee] dark:border-[#1e293b]">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9]">
            Admin Panel
          </h1>
          <p className="mt-1.5 text-sm text-[#64748b] dark:text-[#94a3b8]">
            Signed in as {currentUser.email} · Manage database catalog and customer orders
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="h-10 px-4 rounded-lg border border-[#e3e7ee] dark:border-[#334155] bg-white dark:bg-[#111827] text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] hover:bg-[#f8fafc] dark:hover:bg-[#1e293b] inline-flex items-center gap-2 w-fit cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 my-8">
          <div className="bg-white dark:bg-[#111827] rounded-xl border border-[#e3e7ee] dark:border-[#1e293b] p-5">
            <p className="text-xs font-medium text-[#64748b] dark:text-[#94a3b8]">Products</p>
            <p className="text-2xl font-extrabold text-[#2874f0] mt-1 tabular-nums">
              {stats.productCount}
            </p>
          </div>
          <div className="bg-white dark:bg-[#111827] rounded-xl border border-[#e3e7ee] dark:border-[#1e293b] p-5">
            <p className="text-xs font-medium text-[#64748b] dark:text-[#94a3b8]">
              Restaurants · Dishes
            </p>
            <p className="text-2xl font-extrabold text-[#fc8019] mt-1 tabular-nums">
              {stats.restaurantCount} · {stats.menuItemCount}
            </p>
          </div>
          <div className="bg-white dark:bg-[#111827] rounded-xl border border-[#e3e7ee] dark:border-[#1e293b] p-5">
            <p className="text-xs font-medium text-[#64748b] dark:text-[#94a3b8]">
              Active Orders
            </p>
            <p className="text-2xl font-extrabold text-[#172337] dark:text-[#f1f5f9] mt-1 tabular-nums">
              {stats.pendingOrders} / {stats.orderCount}
            </p>
          </div>
          <div className="bg-white dark:bg-[#111827] rounded-xl border border-[#e3e7ee] dark:border-[#1e293b] p-5">
            <p className="text-xs font-medium text-[#64748b] dark:text-[#94a3b8]">
              COD Order Value
            </p>
            <p className="text-2xl font-extrabold text-[#16803c] dark:text-[#4ade80] mt-1 tabular-nums">
              {formatINR(stats.codRevenue)}
            </p>
          </div>
        </div>
      )}

      {!loadingData && (orders.length > 0 || products.some((p) => p.stock < 20)) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
          <div className="bg-white dark:bg-[#111827] rounded-xl border border-[#e3e7ee] dark:border-[#1e293b] p-5">
            <h2 className="text-xs font-bold text-[#172337] dark:text-[#f1f5f9] mb-4">
              Order Status Breakdown ({orders.length} total)
            </h2>
            {orders.length === 0 ? (
              <p className="text-xs text-[#64748b] dark:text-[#94a3b8]">
                No orders placed yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {ORDER_STATUSES.map((st) => {
                  const count = orders.filter((o) => o.status === st).length;
                  if (count === 0) return null;
                  const pct = Math.round((count / orders.length) * 100);
                  const barColor =
                    st === 'Delivered'
                      ? 'bg-[#16803c]'
                      : st === 'Cancelled'
                        ? 'bg-[#e23744]'
                        : st === 'Pending'
                          ? 'bg-[#fc8019]'
                          : 'bg-[#2874f0]';
                  return (
                    <div key={st} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#475569] dark:text-[#cbd5e1]">{st}</span>
                        <span className="tabular-nums font-semibold text-[#172337] dark:text-[#f1f5f9]">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#f1f3f6] dark:bg-[#0b1120] overflow-hidden">
                        <div
                          className={`h-full ${barColor} rounded-full`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-[#111827] rounded-xl border border-[#e3e7ee] dark:border-[#1e293b] p-5">
            <h2 className="text-xs font-bold text-[#172337] dark:text-[#f1f5f9] mb-4">
              Low Stock Watch (Under 20 Units)
            </h2>
            {products.filter((p) => p.stock < 20).length === 0 ? (
              <p className="text-xs text-[#16803c] dark:text-[#4ade80]">
                All products are well stocked.
              </p>
            ) : (
              <div className="divide-y divide-[#e3e7ee] dark:divide-[#1e293b]">
                {products
                  .filter((p) => p.stock < 20)
                  .sort((a, b) => a.stock - b.stock)
                  .slice(0, 4)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-[#172337] dark:text-[#f1f5f9] font-medium truncate">
                        {p.name}
                      </span>
                      <span
                        className={`tabular-nums font-bold shrink-0 ${
                          p.stock === 0 ? 'text-[#e23744]' : 'text-[#ea580c]'
                        }`}
                      >
                        {p.stock === 0 ? 'Out of stock' : `${p.stock} left`}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {feedback && (
        <div className="mb-6 p-3.5 rounded-xl bg-[#f0fdf4] dark:bg-[#052e16] border border-[#bbf7d0] dark:border-[#166534] text-sm font-medium text-[#166534] dark:text-[#86efac]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mb-6 p-3.5 rounded-xl bg-[#fef2f2] dark:bg-[#450a0a] border border-[#fecaca] dark:border-[#991b1b] text-sm font-medium text-[#991b1b] dark:text-[#fca5a5]">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#e5e7eb]/80 dark:bg-[#1e293b] rounded-lg w-fit">
          {(
            [
              ['products', 'Products'],
              ['restaurants', 'Restaurants'],
              ['menu', 'Menu Items'],
              ['orders', 'Orders'],
            ] as Array<[AdminTab, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === key
                  ? 'bg-white dark:bg-[#0b1120] text-[#172337] dark:text-[#f1f5f9] shadow-sm'
                  : 'text-[#64748b] dark:text-[#94a3b8] hover:text-[#172337] dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {tab === 'menu' && (
            <select
              value={menuRestaurantFilter}
              onChange={(e) => setMenuRestaurantFilter(e.target.value)}
              className="h-10 px-3 rounded-lg border border-[#e3e7ee] dark:border-[#334155] bg-white dark:bg-[#111827] text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] focus:border-[#2874f0] focus:outline-none"
            >
              <option value="all">All restaurants</option>
              {restaurants.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
          {tab === 'products' && (
            <button
              type="button"
              onClick={openAddProduct}
              className="h-10 px-4 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add product
            </button>
          )}
          {tab === 'restaurants' && (
            <button
              type="button"
              onClick={openAddRestaurant}
              className="h-10 px-4 rounded-lg bg-[#fc8019] hover:bg-[#e86e0c] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add restaurant
            </button>
          )}
          {tab === 'menu' && (
            <button
              type="button"
              onClick={openAddMenuItem}
              disabled={restaurants.length === 0}
              className="h-10 px-4 rounded-lg bg-[#fc8019] hover:bg-[#e86e0c] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add menu item
            </button>
          )}
        </div>
      </div>

      {loadingData ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-12 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
          Loading database records...
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] overflow-x-auto">
          {tab === 'products' && (
            <table className="w-full text-left text-sm border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-[#e3e7ee] dark:border-[#1e293b] text-xs font-semibold text-[#64748b] dark:text-[#94a3b8]">
                  <th className="py-3.5 px-5">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-right">Price</th>
                  <th className="py-3.5 px-4 text-right">Stock</th>
                  <th className="py-3.5 px-4">Visibility</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3e7ee] dark:divide-[#1e293b]">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748b] dark:text-[#94a3b8]">
                      No products found. Add your first product to get started.
                    </td>
                  </tr>
                ) : (
                  products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#f8fafc] dark:hover:bg-[#1e293b]/40">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#172337] dark:text-[#f1f5f9]">{p.name}</p>
                        <p className="text-xs text-[#64748b] dark:text-[#94a3b8]">{p.unit}</p>
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] dark:text-[#cbd5e1]">{p.category}</td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-[#172337] dark:text-[#f1f5f9] font-semibold">
                        {formatINR(p.price)}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-[#475569] dark:text-[#cbd5e1]">
                        {p.stock}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569] dark:text-[#cbd5e1]">
                        {p.isActive ? (p.isFeatured ? 'Featured' : 'Active') : 'Hidden'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            className="h-8 px-2.5 rounded-md border border-[#e3e7ee] dark:border-[#334155] text-xs font-medium text-[#172337] dark:text-[#f1f5f9] hover:bg-[#f1f3f6] dark:hover:bg-[#1e293b] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({ type: 'products', id: p.id, label: p.name })
                            }
                            className="h-8 px-2.5 rounded-md border border-[#fecaca] dark:border-[#991b1b] text-xs font-medium text-[#e23744] dark:text-[#fca5a5] hover:bg-[#fef2f2] dark:hover:bg-[#450a0a] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {tab === 'restaurants' && (
            <table className="w-full text-left text-sm border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-[#e3e7ee] dark:border-[#1e293b] text-xs font-semibold text-[#64748b] dark:text-[#94a3b8]">
                  <th className="py-3.5 px-5">Restaurant</th>
                  <th className="py-3.5 px-4">Cuisine</th>
                  <th className="py-3.5 px-4">Delivery</th>
                  <th className="py-3.5 px-4 text-right">Dishes</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3e7ee] dark:divide-[#1e293b]">
                {restaurants.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748b] dark:text-[#94a3b8]">
                      No restaurants added yet.
                    </td>
                  </tr>
                ) : (
                  restaurants.map((r) => (
                    <tr key={r.id} className="hover:bg-[#f8fafc] dark:hover:bg-[#1e293b]/40">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#172337] dark:text-[#f1f5f9]">{r.name}</p>
                        <p className="text-xs text-[#64748b] dark:text-[#94a3b8] truncate max-w-xs">
                          {r.address}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] dark:text-[#cbd5e1]">{r.cuisine}</td>
                      <td className="py-3.5 px-4 text-[#475569] dark:text-[#cbd5e1] tabular-nums">
                        {r.deliveryTime}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-[#475569] dark:text-[#cbd5e1]">
                        {r.menuCount ?? 0}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569] dark:text-[#cbd5e1]">
                        {r.isOpen ? 'Open' : 'Closed'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditRestaurant(r)}
                            className="h-8 px-2.5 rounded-md border border-[#e3e7ee] dark:border-[#334155] text-xs font-medium text-[#172337] dark:text-[#f1f5f9] hover:bg-[#f1f3f6] dark:hover:bg-[#1e293b] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({ type: 'restaurants', id: r.id, label: r.name })
                            }
                            className="h-8 px-2.5 rounded-md border border-[#fecaca] dark:border-[#991b1b] text-xs font-medium text-[#e23744] dark:text-[#fca5a5] hover:bg-[#fef2f2] dark:hover:bg-[#450a0a] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {tab === 'menu' && (
            <table className="w-full text-left text-sm border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#e3e7ee] dark:border-[#1e293b] text-xs font-semibold text-[#64748b] dark:text-[#94a3b8]">
                  <th className="py-3.5 px-5">Dish</th>
                  <th className="py-3.5 px-4">Restaurant</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Dietary</th>
                  <th className="py-3.5 px-4 text-right">Price</th>
                  <th className="py-3.5 px-4">Availability</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3e7ee] dark:divide-[#1e293b]">
                {filteredMenuItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#64748b] dark:text-[#94a3b8]">
                      No menu items match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredMenuItems.map((m) => (
                    <tr key={m.id} className="hover:bg-[#f8fafc] dark:hover:bg-[#1e293b]/40">
                      <td className="py-3.5 px-5 font-semibold text-[#172337] dark:text-[#f1f5f9]">
                        {m.name}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] dark:text-[#cbd5e1]">
                        {m.restaurantName}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] dark:text-[#cbd5e1]">
                        {m.category}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569] dark:text-[#cbd5e1]">
                        {dietaryLabel(m.dietary)}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-[#172337] dark:text-[#f1f5f9]">
                        {formatINR(m.price)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569] dark:text-[#cbd5e1]">
                        {m.isAvailable ? 'Available' : 'Sold out'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditMenuItem(m)}
                            className="h-8 px-2.5 rounded-md border border-[#e3e7ee] dark:border-[#334155] text-xs font-medium text-[#172337] dark:text-[#f1f5f9] hover:bg-[#f1f3f6] dark:hover:bg-[#1e293b] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({ type: 'menu', id: m.id, label: m.name })
                            }
                            className="h-8 px-2.5 rounded-md border border-[#fecaca] dark:border-[#991b1b] text-xs font-medium text-[#e23744] dark:text-[#fca5a5] hover:bg-[#fef2f2] dark:hover:bg-[#450a0a] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {tab === 'orders' && (
            <div className="divide-y divide-[#e3e7ee] dark:divide-[#1e293b]">
              {orders.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
                  No orders have been placed yet.
                </div>
              ) : (
                orders.map((o) => (
                  <div
                    key={o.id}
                    className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-3 mb-1">
                        <span className="font-mono text-sm font-semibold text-[#172337] dark:text-[#f1f5f9] tabular-nums">
                          {o.orderNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-xs font-semibold rounded-md border ${statusBadgeClasses(
                            o.status,
                          )}`}
                        >
                          {o.status}
                        </span>
                        <span className="text-xs text-[#64748b] dark:text-[#94a3b8] tabular-nums">
                          {formatDateTime(o.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#172337] dark:text-[#f1f5f9]">
                        {o.customerName} · <span className="tabular-nums">{o.customerPhone}</span>
                      </p>
                      <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
                        {o.shippingAddress}, {o.city} — {o.postalCode}
                      </p>
                      <div className="mt-3 text-xs text-[#475569] dark:text-[#cbd5e1] space-y-1">
                        {o.items.map((it) => (
                          <p key={it.id}>
                            <span className="tabular-nums font-bold">{it.quantity}×</span>{' '}
                            {it.name}
                            {it.restaurantName ? ` (${it.restaurantName})` : ''} —{' '}
                            <span className="tabular-nums">{formatINR(it.lineTotal)}</span>
                          </p>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0">
                      <p className="text-lg font-extrabold text-[#172337] dark:text-[#f1f5f9] tabular-nums">
                        {formatINR(o.totalAmount)}
                      </p>
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Update status for ${o.orderNumber}`}
                          value={o.status}
                          onChange={(e) => changeOrderStatus(o.id, e.target.value)}
                          className="h-9 px-2.5 rounded-lg border border-[#e3e7ee] dark:border-[#334155] bg-white dark:bg-[#0b1120] text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] focus:border-[#2874f0] focus:outline-none"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({ type: 'orders', id: o.id, label: o.orderNumber })
                          }
                          aria-label={`Delete order ${o.orderNumber}`}
                          className="h-9 px-2.5 rounded-lg border border-[#fecaca] dark:border-[#991b1b] text-[#e23744] dark:text-[#fca5a5] hover:bg-[#fef2f2] dark:hover:bg-[#450a0a] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[#172337] dark:text-[#f1f5f9]">
              Confirm delete
            </h3>
            <p className="mt-2 text-sm text-[#64748b] dark:text-[#94a3b8] leading-relaxed">
              Delete <strong className="text-[#172337] dark:text-[#f1f5f9]">{confirmDelete.label}</strong>{' '}
              permanently from the database?
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="h-9 px-4 rounded-lg border border-[#e3e7ee] dark:border-[#334155] text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDelete}
                className="h-9 px-4 rounded-lg bg-[#e23744] hover:bg-[#c81e2d] text-white text-xs font-bold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          onClick={() => setProductModalOpen(false)}
        >
          <form
            onSubmit={saveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] shadow-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#172337] dark:text-[#f1f5f9]">
                {editingProductId ? 'Edit Product' : 'Add Product'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#f1f3f6] dark:hover:bg-[#1e293b] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Product name</label>
                <input
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <input
                  required
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Unit / Pack size</label>
                <input
                  required
                  value={productForm.unit}
                  onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Price (INR)</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={productForm.price}
                  onChange={(e) =>
                    setProductForm({ ...productForm, price: Number(e.target.value) })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Compare-at price (optional)</label>
                <input
                  type="number"
                  min={1}
                  value={productForm.compareAtPrice}
                  onChange={(e) =>
                    setProductForm({ ...productForm, compareAtPrice: e.target.value })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock quantity</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={productForm.stock}
                  onChange={(e) =>
                    setProductForm({ ...productForm, stock: Number(e.target.value) })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Image preset</label>
                <select
                  value={
                    CURATED_IMAGE_OPTIONS.some((o) => o.url === productForm.imageUrl)
                      ? productForm.imageUrl
                      : 'custom'
                  }
                  onChange={(e) => {
                    if (e.target.value !== 'custom') {
                      setProductForm({ ...productForm, imageUrl: e.target.value });
                    }
                  }}
                  className={INPUT_CLASS}
                >
                  {CURATED_IMAGE_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.url}>
                      {opt.label}
                    </option>
                  ))}
                  {!CURATED_IMAGE_OPTIONS.some((o) => o.url === productForm.imageUrl) && (
                    <option value="custom">Custom URL</option>
                  )}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Image URL (optional)</label>
                <input
                  value={productForm.imageUrl}
                  onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                  placeholder="Leave blank for clean styled plate"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({ ...productForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#334155] text-sm focus:border-[#2874f0] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.isFeatured}
                  onChange={(e) =>
                    setProductForm({ ...productForm, isFeatured: e.target.checked })
                  }
                />
                Featured on storefront
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.isActive}
                  onChange={(e) =>
                    setProductForm({ ...productForm, isActive: e.target.checked })
                  }
                />
                Visible to customers
              </label>
            </div>

            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="h-10 px-4 rounded-lg border border-[#e3e7ee] dark:border-[#334155] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] text-white text-xs font-bold cursor-pointer"
              >
                Save product
              </button>
            </div>
          </form>
        </div>
      )}

      {restaurantModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          onClick={() => setRestaurantModalOpen(false)}
        >
          <form
            onSubmit={saveRestaurant}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] shadow-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#172337] dark:text-[#f1f5f9]">
                {editingRestaurantId ? 'Edit Restaurant' : 'Add Restaurant'}
              </h3>
              <button
                type="button"
                onClick={() => setRestaurantModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#f1f3f6] dark:hover:bg-[#1e293b] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Restaurant name</label>
                <input
                  required
                  value={restaurantForm.name}
                  onChange={(e) => setRestaurantForm({ ...restaurantForm, name: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Cuisine</label>
                <input
                  required
                  value={restaurantForm.cuisine}
                  onChange={(e) =>
                    setRestaurantForm({ ...restaurantForm, cuisine: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Delivery time</label>
                <input
                  required
                  value={restaurantForm.deliveryTime}
                  onChange={(e) =>
                    setRestaurantForm({ ...restaurantForm, deliveryTime: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Opening hours</label>
                <input
                  required
                  value={restaurantForm.openingHours}
                  onChange={(e) =>
                    setRestaurantForm({ ...restaurantForm, openingHours: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Rating</label>
                <input
                  required
                  value={restaurantForm.rating}
                  onChange={(e) =>
                    setRestaurantForm({ ...restaurantForm, rating: e.target.value })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Address</label>
                <input
                  required
                  value={restaurantForm.address}
                  onChange={(e) =>
                    setRestaurantForm({ ...restaurantForm, address: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Cover image preset</label>
                <select
                  value={
                    CURATED_IMAGE_OPTIONS.some((o) => o.url === restaurantForm.imageUrl)
                      ? restaurantForm.imageUrl
                      : 'custom'
                  }
                  onChange={(e) => {
                    if (e.target.value !== 'custom') {
                      setRestaurantForm({ ...restaurantForm, imageUrl: e.target.value });
                    }
                  }}
                  className={INPUT_CLASS}
                >
                  {CURATED_IMAGE_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.url}>
                      {opt.label}
                    </option>
                  ))}
                  {!CURATED_IMAGE_OPTIONS.some((o) => o.url === restaurantForm.imageUrl) && (
                    <option value="custom">Custom URL</option>
                  )}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  value={restaurantForm.description}
                  onChange={(e) =>
                    setRestaurantForm({ ...restaurantForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#334155] text-sm focus:border-[#2874f0] focus:outline-none"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={restaurantForm.isOpen}
                onChange={(e) =>
                  setRestaurantForm({ ...restaurantForm, isOpen: e.target.checked })
                }
              />
              Accepting orders (Open)
            </label>

            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRestaurantModalOpen(false)}
                className="h-10 px-4 rounded-lg border border-[#e3e7ee] dark:border-[#334155] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#fc8019] hover:bg-[#e86e0c] text-white text-xs font-bold cursor-pointer"
              >
                Save restaurant
              </button>
            </div>
          </form>
        </div>
      )}

      {menuModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          onClick={() => setMenuModalOpen(false)}
        >
          <form
            onSubmit={saveMenuItem}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] shadow-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#172337] dark:text-[#f1f5f9]">
                {editingMenuId ? 'Edit Menu Item' : 'Add Menu Item'}
              </h3>
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#f1f3f6] dark:hover:bg-[#1e293b] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Restaurant</label>
                <select
                  required
                  value={menuForm.restaurantId}
                  onChange={(e) =>
                    setMenuForm({ ...menuForm, restaurantId: Number(e.target.value) })
                  }
                  className={INPUT_CLASS}
                >
                  {restaurants.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Dish name</label>
                <input
                  required
                  value={menuForm.name}
                  onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <input
                  required
                  value={menuForm.category}
                  onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value })}
                  placeholder="Starters, Mains, Beverages"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Price (INR)</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={menuForm.price}
                  onChange={(e) => setMenuForm({ ...menuForm, price: Number(e.target.value) })}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Dietary</label>
                <select
                  value={menuForm.dietary}
                  onChange={(e) =>
                    setMenuForm({
                      ...menuForm,
                      dietary: e.target.value as 'veg' | 'non-veg' | 'vegan',
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="veg">Vegetarian</option>
                  <option value="non-veg">Non-Veg</option>
                  <option value="vegan">Vegan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Dish photo (optional)</label>
                <select
                  value={
                    CURATED_IMAGE_OPTIONS.some((o) => o.url === menuForm.imageUrl)
                      ? menuForm.imageUrl
                      : ''
                  }
                  onChange={(e) => setMenuForm({ ...menuForm, imageUrl: e.target.value })}
                  className={INPUT_CLASS}
                >
                  {CURATED_IMAGE_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.url}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  value={menuForm.description}
                  onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#334155] text-sm focus:border-[#2874f0] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={menuForm.isAvailable}
                  onChange={(e) => setMenuForm({ ...menuForm, isAvailable: e.target.checked })}
                />
                Available for order
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={menuForm.isPopular}
                  onChange={(e) => setMenuForm({ ...menuForm, isPopular: e.target.checked })}
                />
                Mark as bestseller
              </label>
            </div>

            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className="h-10 px-4 rounded-lg border border-[#e3e7ee] dark:border-[#334155] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#fc8019] hover:bg-[#e86e0c] text-white text-xs font-bold cursor-pointer"
              >
                Save dish
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
