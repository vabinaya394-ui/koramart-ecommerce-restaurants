import { auth, authFetch } from './firebase.ts';
import { ASSET_URLS } from './assets.ts';
import type {
  AdminStats,
  MenuItem,
  Order,
  Product,
  Restaurant,
  RestaurantWithMenu,
} from '../types.ts';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '';

const LOCAL_DB_KEY = 'koramart_standalone_db_v1';

interface LocalDatabase {
  products: Product[];
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  orders: Order[];
  nextId: number;
}

const SEED_DATA: LocalDatabase = {
  nextId: 100,
  products: [
    {
      id: 1,
      name: 'Studio Wireless Headphones',
      slug: 'studio-wireless-headphones',
      category: 'Electronics',
      description:
        'Balanced acoustic tuning with active noise isolation, memory-foam ear cushions, and 38 hours of battery playback.',
      price: 4499,
      compareAtPrice: 5999,
      stock: 18,
      unit: '1 pc',
      imageUrl: ASSET_URLS.headphones,
      isFeatured: true,
      isActive: true,
    },
    {
      id: 2,
      name: 'Ceramic Pour-Over Coffee Set',
      slug: 'ceramic-pour-over-coffee-set',
      category: 'Coffee & Pantry',
      description:
        'Matte forest stoneware dripper paired with a precision matte-black gooseneck kettle and 250g whole bean roast.',
      price: 1650,
      compareAtPrice: 2100,
      stock: 24,
      unit: '3-piece set',
      imageUrl: ASSET_URLS.pourOver,
      isFeatured: true,
      isActive: true,
    },
    {
      id: 3,
      name: 'Cold-Pressed Extra Virgin Olive Oil',
      slug: 'cold-pressed-extra-virgin-olive-oil',
      category: 'Home & Kitchen',
      description:
        'First-harvest estate oil bottled in UV-safe amber glass, paired with warm peppery finish for salads and finishing.',
      price: 890,
      compareAtPrice: 1050,
      stock: 42,
      unit: '500 ml bottle',
      imageUrl: ASSET_URLS.oliveOil,
      isFeatured: true,
      isActive: true,
    },
    {
      id: 4,
      name: 'Single-Estate Chikmagalur Filter Coffee',
      slug: 'single-estate-filter-coffee',
      category: 'Coffee & Pantry',
      description:
        'Slow-roasted 80:20 Arabica and chicory blend ground fresh for traditional South Indian brass decoction.',
      price: 420,
      compareAtPrice: null,
      stock: 60,
      unit: '250 g pouch',
      imageUrl: ASSET_URLS.filterCoffee,
      isFeatured: false,
      isActive: true,
    },
    {
      id: 5,
      name: 'Handwoven Cotton Table Runner',
      slug: 'handwoven-cotton-table-runner',
      category: 'Home & Kitchen',
      description:
        'Unbleached organic cotton woven on pit looms in Karur with soft tasseled edges and generous 2-meter drape.',
      price: 740,
      compareAtPrice: 890,
      stock: 15,
      unit: '200 x 35 cm',
      imageUrl: ASSET_URLS.tableRunner,
      isFeatured: false,
      isActive: true,
    },
    {
      id: 6,
      name: 'USB-C Braided Fast Charge Cable',
      slug: 'usb-c-braided-fast-charge-cable',
      category: 'Electronics',
      description:
        'Durable nylon-braided 100W PD charging cable with reinforced aluminum housings and 2-meter reach.',
      price: 599,
      compareAtPrice: 799,
      stock: 54,
      unit: '2 m cable',
      imageUrl: ASSET_URLS.usbcCable,
      isFeatured: false,
      isActive: true,
    },
    {
      id: 7,
      name: 'Wildflower Forest Honey',
      slug: 'wildflower-forest-honey',
      category: 'Coffee & Pantry',
      description:
        'Raw unfiltered Nilgiris multiflora honey collected seasonally with rich floral aroma and zero added syrups.',
      price: 560,
      compareAtPrice: null,
      stock: 30,
      unit: '400 g jar',
      imageUrl: ASSET_URLS.forestHoney,
      isFeatured: false,
      isActive: true,
    },
    {
      id: 8,
      name: 'Cast Iron Tadka Pan',
      slug: 'cast-iron-tadka-pan',
      category: 'Home & Kitchen',
      description:
        'Pre-seasoned heavy-gauge cast iron spice tempering ladle built for high-heat garlic and mustard seed blooms.',
      price: 950,
      compareAtPrice: 1200,
      stock: 19,
      unit: '12 cm pan',
      imageUrl: ASSET_URLS.tadkaPan,
      isFeatured: false,
      isActive: true,
    },
  ],
  restaurants: [
    {
      id: 1,
      name: 'Spice Courtyard',
      slug: 'spice-courtyard',
      cuisine: 'Hyderabadi & Chettinad',
      description:
        'Slow-cooked saffron dum biryanis, black-pepper regional roasts, and crisp starters sealed fresh for delivery.',
      address: '14 Cathedral Road, Gopalapuram, Chennai',
      deliveryTime: '25-35 min',
      openingHours: '11:30 AM - 11:00 PM',
      rating: '4.8',
      imageUrl: ASSET_URLS.biryani,
      isOpen: true,
    },
    {
      id: 2,
      name: 'Madras Hearth',
      slug: 'madras-hearth',
      cuisine: 'South Indian Tiffin',
      description:
        'Naturally fermented rice batters, clarified ghee roasts, drumstick sambar, and brass-brewed degree filter coffee.',
      address: '28 Luz Church Road, Mylapore, Chennai',
      deliveryTime: '20-25 min',
      openingHours: '7:00 AM - 10:00 PM',
      rating: '4.7',
      imageUrl: ASSET_URLS.dosa,
      isOpen: true,
    },
    {
      id: 3,
      name: 'Kora Bakehouse',
      slug: 'kora-bakehouse',
      cuisine: 'Artisan Bakery & Bowls',
      description:
        'Naturally leavened sourdough melts, warm roasted grain bowls, cold-brew tonics, and dark chocolate tarts.',
      address: '9 Khader Nawaz Khan Road, Nungambakkam, Chennai',
      deliveryTime: '30-40 min',
      openingHours: '8:30 AM - 9:30 PM',
      rating: '4.6',
      imageUrl: ASSET_URLS.bakehouse,
      isOpen: true,
    },
  ],
  menuItems: [
    {
      id: 1,
      restaurantId: 1,
      restaurantName: 'Spice Courtyard',
      name: 'Hyderabadi Chicken Dum Biryani',
      category: 'Mains',
      description:
        'Aged basmati layered with saffron, tender spiced chicken, caramelized onions, and served with cucumber raita.',
      price: 320,
      dietary: 'non-veg',
      imageUrl: ASSET_URLS.biryani,
      isAvailable: true,
      isPopular: true,
    },
    {
      id: 2,
      restaurantId: 1,
      restaurantName: 'Spice Courtyard',
      name: 'Subz Zafrani Dum Biryani',
      category: 'Mains',
      description:
        'Seasonal vegetables and paneer slow-steamed with rose water, mint, whole cardamom, and toasted cashews.',
      price: 260,
      dietary: 'veg',
      imageUrl: ASSET_URLS.biryani,
      isAvailable: true,
      isPopular: true,
    },
    {
      id: 3,
      restaurantId: 1,
      restaurantName: 'Spice Courtyard',
      name: 'Mutton Pepper Sukka',
      category: 'Starters',
      description:
        'Tender bone-in mutton tossed in freshly cracked Tellicherry black pepper, shallots, and curry leaves.',
      price: 380,
      dietary: 'non-veg',
      imageUrl: '',
      isAvailable: true,
      isPopular: false,
    },
    {
      id: 4,
      restaurantId: 1,
      restaurantName: 'Spice Courtyard',
      name: 'Crispy Gobi 65',
      category: 'Starters',
      description:
        'Lightly battered cauliflower florets finished with toasted garlic, green chillies, and yogurt glaze.',
      price: 190,
      dietary: 'veg',
      imageUrl: '',
      isAvailable: true,
      isPopular: false,
    },
    {
      id: 5,
      restaurantId: 1,
      restaurantName: 'Spice Courtyard',
      name: 'Butter Garlic Naan',
      category: 'Rice & Breads',
      description:
        'Tandoor-blistered leavened flatbread brushed with roasted garlic butter and chopped coriander.',
      price: 75,
      dietary: 'veg',
      imageUrl: '',
      isAvailable: true,
      isPopular: false,
    },
    {
      id: 6,
      restaurantId: 1,
      restaurantName: 'Spice Courtyard',
      name: 'Rose Falooda',
      category: 'Beverages',
      description:
        'Chilled milk layered with basil seeds, vermicelli, house rose syrup, and crushed pistachios.',
      price: 140,
      dietary: 'veg',
      imageUrl: '',
      isAvailable: true,
      isPopular: false,
    },
    {
      id: 7,
      restaurantId: 2,
      restaurantName: 'Madras Hearth',
      name: 'Crisp Ghee Roast Masala Dosa',
      category: 'Mains',
      description:
        'Golden paper-crisp fermented dosa brushed with farm ghee, filled with spiced potato masala and three chutneys.',
      price: 160,
      dietary: 'veg',
      imageUrl: ASSET_URLS.dosa,
      isAvailable: true,
      isPopular: true,
    },
    {
      id: 8,
      restaurantId: 2,
      restaurantName: 'Madras Hearth',
      name: 'Podi Idli Toss',
      category: 'Starters',
      description:
        'Steamed button idlis coated in roasted lentil gunpowder spice and warm cold-pressed sesame oil.',
      price: 130,
      dietary: 'vegan',
      imageUrl: '',
      isAvailable: true,
      isPopular: true,
    },
    {
      id: 9,
      restaurantId: 2,
      restaurantName: 'Madras Hearth',
      name: 'Mysore Rava Onion Dosa',
      category: 'Mains',
      description:
        'Lacy semolina crepe studded with caramelized shallots, ginger, and cracked cumin.',
      price: 185,
      dietary: 'veg',
      imageUrl: ASSET_URLS.dosa,
      isAvailable: true,
      isPopular: false,
    },
    {
      id: 10,
      restaurantId: 2,
      restaurantName: 'Madras Hearth',
      name: 'Mini Tiffin Combo',
      category: 'Mains',
      description:
        'Two soft idlis, crisp medu vada, mini masala dosa, rava kesari, sambar, and fresh coconut chutney.',
      price: 220,
      dietary: 'veg',
      imageUrl: '',
      isAvailable: true,
      isPopular: false,
    },
    {
      id: 11,
      restaurantId: 2,
      restaurantName: 'Madras Hearth',
      name: 'Degree Filter Coffee',
      category: 'Beverages',
      description:
        'Fresh first-press decoction frothed high with farm-fresh milk and served hot in a spill-safe flask.',
      price: 65,
      dietary: 'veg',
      imageUrl: ASSET_URLS.filterCoffee,
      isAvailable: true,
      isPopular: true,
    },
    {
      id: 12,
      restaurantId: 2,
      restaurantName: 'Madras Hearth',
      name: 'Elaneer Payasam',
      category: 'Desserts',
      description:
        'Silky chilled tender coconut dessert gently sweetened with palm jaggery and toasted cardamom.',
      price: 125,
      dietary: 'veg',
      imageUrl: '',
      isAvailable: true,
      isPopular: false,
    },
    {
      id: 13,
      restaurantId: 3,
      restaurantName: 'Kora Bakehouse',
      name: 'Roasted Mushroom Sourdough Melt',
      category: 'Mains',
      description:
        'Garlic-thyme oyster mushrooms, aged cheddar, and caramelized onions pressed on house country sourdough.',
      price: 280,
      dietary: 'veg',
      imageUrl: ASSET_URLS.bakehouse,
      isAvailable: true,
      isPopular: true,
    },
    {
      id: 14,
      restaurantId: 3,
      restaurantName: 'Kora Bakehouse',
      name: 'Herb Chicken Grain Bowl',
      category: 'Mains',
      description:
        'Grilled rosemary chicken over warm quinoa, charred broccoli, roasted carrots, and tahini dressing.',
      price: 310,
      dietary: 'non-veg',
      imageUrl: '',
      isAvailable: true,
      isPopular: false,
    },
    {
      id: 15,
      restaurantId: 3,
      restaurantName: 'Kora Bakehouse',
      name: 'Sea Salt Rosemary Focaccia',
      category: 'Starters',
      description:
        'Overnight-fermented olive oil flatbread dimpled with flaky sea salt and fresh garden rosemary.',
      price: 165,
      dietary: 'vegan',
      imageUrl: '',
      isAvailable: true,
      isPopular: false,
    },
    {
      id: 16,
      restaurantId: 3,
      restaurantName: 'Kora Bakehouse',
      name: 'Cold Brew Tonic',
      category: 'Beverages',
      description:
        '18-hour single-origin cold brew poured over crisp botanical tonic water and fresh orange peel.',
      price: 150,
      dietary: 'vegan',
      imageUrl: '',
      isAvailable: true,
      isPopular: false,
    },
    {
      id: 17,
      restaurantId: 3,
      restaurantName: 'Kora Bakehouse',
      name: 'Dark Chocolate Ganache Tart',
      category: 'Desserts',
      description:
        '70% Idukki dark chocolate set inside a crisp cocoa butter pastry shell with a hint of sea salt.',
      price: 210,
      dietary: 'veg',
      imageUrl: '',
      isAvailable: true,
      isPopular: true,
    },
  ],
  orders: [],
};

let standaloneMode = false;

export function isStandaloneMode(): boolean {
  return standaloneMode;
}

function readLocalDb(): LocalDatabase {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(SEED_DATA));
      return structuredClone(SEED_DATA);
    }
    const parsed = JSON.parse(raw) as LocalDatabase;
    if (!parsed.products || !parsed.restaurants || !parsed.menuItems) {
      localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(SEED_DATA));
      return structuredClone(SEED_DATA);
    }
    return parsed;
  } catch {
    return structuredClone(SEED_DATA);
  }
}

function writeLocalDb(db: LocalDatabase): void {
  try {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch {
    // ignore storage limits
  }
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
  );
}

async function safeJsonFetch(
  path: string,
  init: RequestInit = {},
  useAuth = false,
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null; isHtmlOrMissing: boolean }> {
  const url = `${API_BASE}${path}`;
  try {
    const res = useAuth ? await authFetch(url, init) : await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, status: res.status, data: null, isHtmlOrMissing: true };
    }
    const data = (await res.json()) as Record<string, unknown>;
    return { ok: res.ok, status: res.status, data, isHtmlOrMissing: false };
  } catch {
    return { ok: false, status: 0, data: null, isHtmlOrMissing: true };
  }
}

// ---------- Public Catalog API ----------

export async function apiListProducts(): Promise<Product[]> {
  if (!standaloneMode) {
    const res = await safeJsonFetch('/api/products');
    if (res.ok && res.data) return (res.data['products'] as Product[]) ?? [];
    if (!res.isHtmlOrMissing) {
      throw new Error((res.data?.['error'] as string) || 'Could not load products.');
    }
    standaloneMode = true;
  }
  const db = readLocalDb();
  return db.products.filter((p) => p.isActive);
}

export async function apiListRestaurants(): Promise<Restaurant[]> {
  if (!standaloneMode) {
    const res = await safeJsonFetch('/api/restaurants');
    if (res.ok && res.data) return (res.data['restaurants'] as Restaurant[]) ?? [];
    if (!res.isHtmlOrMissing) {
      throw new Error((res.data?.['error'] as string) || 'Could not load restaurants.');
    }
    standaloneMode = true;
  }
  const db = readLocalDb();
  return db.restaurants.map((r) => ({
    ...r,
    menuCount: db.menuItems.filter((m) => m.restaurantId === r.id).length,
  }));
}

export async function apiGetRestaurantWithMenu(id: number): Promise<RestaurantWithMenu> {
  if (!standaloneMode) {
    const res = await safeJsonFetch(`/api/restaurants/${id}`);
    if (res.ok && res.data) return res.data['restaurant'] as RestaurantWithMenu;
    if (!res.isHtmlOrMissing) {
      throw new Error((res.data?.['error'] as string) || 'Could not load restaurant menu.');
    }
    standaloneMode = true;
  }
  const db = readLocalDb();
  const rest = db.restaurants.find((r) => r.id === id);
  if (!rest) throw new Error('Restaurant not found.');
  return {
    ...rest,
    menuItems: db.menuItems.filter((m) => m.restaurantId === id),
  };
}

export async function apiListMenuItems(): Promise<MenuItem[]> {
  if (!standaloneMode) {
    const res = await safeJsonFetch('/api/menu-items');
    if (res.ok && res.data) return (res.data['menuItems'] as MenuItem[]) ?? [];
    if (!res.isHtmlOrMissing) {
      throw new Error((res.data?.['error'] as string) || 'Could not load menu items.');
    }
    standaloneMode = true;
  }
  const db = readLocalDb();
  const restMap = new Map(db.restaurants.map((r) => [r.id, r.name]));
  return db.menuItems.map((m) => ({
    ...m,
    restaurantName: m.restaurantName || restMap.get(m.restaurantId) || '',
  }));
}

export async function apiPlaceOrder(payload: {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  notes: string;
  items: Array<{ itemType: 'product' | 'menu'; itemId: number; quantity: number }>;
}): Promise<Order> {
  if (!standaloneMode) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (auth.currentUser) {
      try {
        headers['Authorization'] = `Bearer ${await auth.currentUser.getIdToken()}`;
      } catch {
        // guest checkout
      }
    }
    const res = await safeJsonFetch('/api/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if (res.ok && res.data) return res.data['order'] as Order;
    if (!res.isHtmlOrMissing) {
      throw new Error((res.data?.['error'] as string) || 'Could not place your order.');
    }
    standaloneMode = true;
  }

  const db = readLocalDb();
  let subtotal = 0;
  const orderId = db.nextId++;
  const items = [];
  for (const reqItem of payload.items) {
    if (reqItem.itemType === 'product') {
      const p = db.products.find((x) => x.id === reqItem.itemId);
      if (!p || !p.isActive) throw new Error('One or more products are unavailable.');
      if (p.stock < reqItem.quantity) {
        throw new Error(`Insufficient stock for "${p.name}". Only ${p.stock} left.`);
      }
      p.stock -= reqItem.quantity;
      const lineTotal = p.price * reqItem.quantity;
      subtotal += lineTotal;
      items.push({
        id: db.nextId++,
        orderId,
        itemType: 'product',
        itemId: p.id,
        restaurantName: '',
        name: p.name,
        unitPrice: p.price,
        quantity: reqItem.quantity,
        lineTotal,
      });
    } else {
      const m = db.menuItems.find((x) => x.id === reqItem.itemId);
      if (!m || !m.isAvailable) throw new Error('One or more menu dishes are unavailable.');
      const rest = db.restaurants.find((r) => r.id === m.restaurantId);
      const lineTotal = m.price * reqItem.quantity;
      subtotal += lineTotal;
      items.push({
        id: db.nextId++,
        orderId,
        itemType: 'menu',
        itemId: m.id,
        restaurantName: rest?.name || m.restaurantName || '',
        name: m.name,
        unitPrice: m.price,
        quantity: reqItem.quantity,
        lineTotal,
      });
    }
  }
  const deliveryFee = subtotal >= 499 ? 0 : 40;
  const order: Order = {
    id: orderId,
    orderNumber: `KM-${1041 + db.orders.length}-${Math.floor(10 + Math.random() * 89)}`,
    userUid: null,
    customerName: payload.customerName,
    customerPhone: payload.customerPhone,
    customerEmail: payload.customerEmail,
    shippingAddress: payload.shippingAddress,
    city: payload.city,
    postalCode: payload.postalCode,
    notes: payload.notes,
    paymentMethod: 'COD',
    status: 'Pending',
    subtotal,
    deliveryFee,
    totalAmount: subtotal + deliveryFee,
    createdAt: new Date().toISOString(),
    items,
  };
  db.orders.unshift(order);
  writeLocalDb(db);
  return order;
}

export async function apiLookupOrders(query?: string): Promise<Order[]> {
  if (!standaloneMode) {
    const params = new URLSearchParams();
    if (query && query.trim()) {
      const val = query.trim();
      if (/^km-/i.test(val)) params.set('orderNumber', val);
      else params.set('phone', val);
    }
    const headers: Record<string, string> = {};
    if (auth.currentUser) {
      try {
        headers['Authorization'] = `Bearer ${await auth.currentUser.getIdToken()}`;
      } catch {
        // guest lookup
      }
    }
    const res = await safeJsonFetch(`/api/orders/lookup?${params.toString()}`, { headers });
    if (res.ok && res.data) return (res.data['orders'] as Order[]) ?? [];
    if (!res.isHtmlOrMissing) {
      throw new Error((res.data?.['error'] as string) || 'Could not load orders.');
    }
    standaloneMode = true;
  }

  const db = readLocalDb();
  if (!query || !query.trim()) return db.orders;
  const q = query.trim().toLowerCase();
  return db.orders.filter(
    (o) =>
      o.orderNumber.toLowerCase() === q ||
      o.customerPhone.toLowerCase().includes(q),
  );
}

// ---------- Admin CRUD API ----------

export async function apiAdminLoadAll(): Promise<{
  stats: AdminStats;
  products: Product[];
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  orders: Order[];
}> {
  if (!standaloneMode) {
    const [statsRes, prodRes, restRes, menuRes, ordRes] = await Promise.all([
      safeJsonFetch('/api/admin/stats', {}, true),
      safeJsonFetch('/api/admin/products', {}, true),
      safeJsonFetch('/api/restaurants'),
      safeJsonFetch('/api/menu-items'),
      safeJsonFetch('/api/admin/orders', {}, true),
    ]);
    if (statsRes.ok && prodRes.ok && ordRes.ok) {
      return {
        stats: statsRes.data?.['stats'] as AdminStats,
        products: (prodRes.data?.['products'] as Product[]) ?? [],
        restaurants: (restRes.data?.['restaurants'] as Restaurant[]) ?? [],
        menuItems: (menuRes.data?.['menuItems'] as MenuItem[]) ?? [],
        orders: (ordRes.data?.['orders'] as Order[]) ?? [],
      };
    }
    if (!statsRes.isHtmlOrMissing) {
      throw new Error((statsRes.data?.['error'] as string) || 'Failed to load admin data.');
    }
    standaloneMode = true;
  }

  const db = readLocalDb();
  const pendingOrders = db.orders.filter((o) =>
    ['Pending', 'Confirmed', 'Preparing'].includes(o.status),
  ).length;
  const codRevenue = db.orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const restMap = new Map(db.restaurants.map((r) => [r.id, r.name]));

  return {
    stats: {
      productCount: db.products.length,
      restaurantCount: db.restaurants.length,
      menuItemCount: db.menuItems.length,
      orderCount: db.orders.length,
      pendingOrders,
      codRevenue,
    },
    products: db.products,
    restaurants: db.restaurants.map((r) => ({
      ...r,
      menuCount: db.menuItems.filter((m) => m.restaurantId === r.id).length,
    })),
    menuItems: db.menuItems.map((m) => ({
      ...m,
      restaurantName: restMap.get(m.restaurantId) || m.restaurantName || '',
    })),
    orders: db.orders,
  };
}

export async function apiAdminSaveProduct(
  id: number | null,
  payload: Omit<Product, 'id' | 'slug'>,
): Promise<Product> {
  if (!standaloneMode) {
    const res = await safeJsonFetch(
      id ? `/api/admin/products/${id}` : '/api/admin/products',
      { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) },
      true,
    );
    if (res.ok && res.data) return res.data['product'] as Product;
    if (!res.isHtmlOrMissing) throw new Error((res.data?.['error'] as string) || 'Save failed.');
    standaloneMode = true;
  }

  const db = readLocalDb();
  if (id) {
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx < 0) throw new Error('Product not found.');
    db.products[idx] = { ...db.products[idx], ...payload, slug: slugify(payload.name) };
    writeLocalDb(db);
    return db.products[idx];
  }
  const created: Product = { ...payload, id: db.nextId++, slug: slugify(payload.name) };
  db.products.unshift(created);
  writeLocalDb(db);
  return created;
}

export async function apiAdminSaveRestaurant(
  id: number | null,
  payload: Omit<Restaurant, 'id' | 'slug' | 'menuCount'>,
): Promise<Restaurant> {
  if (!standaloneMode) {
    const res = await safeJsonFetch(
      id ? `/api/admin/restaurants/${id}` : '/api/admin/restaurants',
      { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) },
      true,
    );
    if (res.ok && res.data) return res.data['restaurant'] as Restaurant;
    if (!res.isHtmlOrMissing) throw new Error((res.data?.['error'] as string) || 'Save failed.');
    standaloneMode = true;
  }

  const db = readLocalDb();
  if (id) {
    const idx = db.restaurants.findIndex((r) => r.id === id);
    if (idx < 0) throw new Error('Restaurant not found.');
    db.restaurants[idx] = { ...db.restaurants[idx], ...payload, slug: slugify(payload.name) };
    writeLocalDb(db);
    return db.restaurants[idx];
  }
  const created: Restaurant = { ...payload, id: db.nextId++, slug: slugify(payload.name) };
  db.restaurants.push(created);
  writeLocalDb(db);
  return created;
}

export async function apiAdminSaveMenuItem(
  id: number | null,
  payload: Omit<MenuItem, 'id' | 'restaurantName'>,
): Promise<MenuItem> {
  if (!standaloneMode) {
    const res = await safeJsonFetch(
      id ? `/api/admin/menu-items/${id}` : '/api/admin/menu-items',
      { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) },
      true,
    );
    if (res.ok && res.data) return res.data['menuItem'] as MenuItem;
    if (!res.isHtmlOrMissing) throw new Error((res.data?.['error'] as string) || 'Save failed.');
    standaloneMode = true;
  }

  const db = readLocalDb();
  const restName = db.restaurants.find((r) => r.id === payload.restaurantId)?.name || '';
  if (id) {
    const idx = db.menuItems.findIndex((m) => m.id === id);
    if (idx < 0) throw new Error('Menu item not found.');
    db.menuItems[idx] = { ...db.menuItems[idx], ...payload, restaurantName: restName };
    writeLocalDb(db);
    return db.menuItems[idx];
  }
  const created: MenuItem = { ...payload, id: db.nextId++, restaurantName: restName };
  db.menuItems.push(created);
  writeLocalDb(db);
  return created;
}

export async function apiAdminUpdateOrderStatus(orderId: number, status: string): Promise<void> {
  if (!standaloneMode) {
    const res = await safeJsonFetch(
      `/api/admin/orders/${orderId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true,
    );
    if (res.ok) return;
    if (!res.isHtmlOrMissing) throw new Error((res.data?.['error'] as string) || 'Update failed.');
    standaloneMode = true;
  }
  const db = readLocalDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (order) {
    order.status = status;
    writeLocalDb(db);
  }
}

export async function apiAdminDelete(
  type: 'products' | 'restaurants' | 'menu' | 'orders',
  id: number,
): Promise<void> {
  const endpointMap = {
    products: `/api/admin/products/${id}`,
    restaurants: `/api/admin/restaurants/${id}`,
    menu: `/api/admin/menu-items/${id}`,
    orders: `/api/admin/orders/${id}`,
  };
  if (!standaloneMode) {
    const res = await safeJsonFetch(endpointMap[type], { method: 'DELETE' }, true);
    if (res.ok) return;
    if (!res.isHtmlOrMissing) throw new Error((res.data?.['error'] as string) || 'Delete failed.');
    standaloneMode = true;
  }

  const db = readLocalDb();
  if (type === 'products') db.products = db.products.filter((x) => x.id !== id);
  if (type === 'restaurants') {
    db.restaurants = db.restaurants.filter((x) => x.id !== id);
    db.menuItems = db.menuItems.filter((x) => x.restaurantId !== id);
  }
  if (type === 'menu') db.menuItems = db.menuItems.filter((x) => x.id !== id);
  if (type === 'orders') db.orders = db.orders.filter((x) => x.id !== id);
  writeLocalDb(db);
}
