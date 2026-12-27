import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import {
  createMenuItem,
  createProduct,
  createRestaurant,
  deleteMenuItem,
  deleteOrder,
  deleteProduct,
  deleteRestaurant,
  getAdminStats,
  getProductById,
  getRestaurantWithMenu,
  listAllOrders,
  listMenuItems,
  listProducts,
  listRestaurants,
  lookupOrders,
  placeOrder,
  updateMenuItem,
  updateOrderStatus,
  updateProduct,
  updateRestaurant,
} from './src/db/store.ts';
import { optionalAuth, requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { ORDER_STATUSES } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT'] || 3000);

app.use(express.json({ limit: '1mb' }));

const productSchema = z.object({
  name: z.string().trim().min(2).max(140),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(1200),
  price: z.coerce.number().int().min(1).max(1000000),
  compareAtPrice: z.union([z.coerce.number().int().min(1).max(1000000), z.null()]).optional(),
  stock: z.coerce.number().int().min(0).max(100000),
  unit: z.string().trim().min(1).max(60).default('1 unit'),
  imageUrl: z.string().trim().max(500).default(''),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

const restaurantSchema = z.object({
  name: z.string().trim().min(2).max(140),
  cuisine: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(1000),
  address: z.string().trim().min(3).max(240),
  deliveryTime: z.string().trim().min(2).max(60).default('25-35 min'),
  openingHours: z.string().trim().min(2).max(80).default('11:00 AM - 10:30 PM'),
  rating: z.string().trim().min(1).max(10).default('4.6'),
  imageUrl: z.string().trim().max(500).default(''),
  isOpen: z.boolean().default(true),
});

const menuItemSchema = z.object({
  restaurantId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(140),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(4).max(800),
  price: z.coerce.number().int().min(1).max(100000),
  dietary: z.enum(['veg', 'non-veg', 'vegan']).default('veg'),
  imageUrl: z.string().trim().max(500).default(''),
  isAvailable: z.boolean().default(true),
  isPopular: z.boolean().default(false),
});

const orderSchema = z.object({
  customerName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  customerPhone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number.')
    .max(20),
  customerEmail: z.string().trim().email().or(z.literal('')).default(''),
  shippingAddress: z.string().trim().min(5, 'Please enter your delivery address.').max(400),
  city: z.string().trim().min(2, 'Please enter your city.').max(100),
  postalCode: z.string().trim().min(4, 'Please enter a valid postal code.').max(16),
  notes: z.string().trim().max(400).default(''),
  items: z
    .array(
      z.object({
        itemType: z.enum(['product', 'menu']),
        itemId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1).max(50),
      }),
    )
    .min(1, 'Your cart is empty.'),
});

function parseId(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

// ---------- Public Storefront Routes ----------

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/products', async (req, res) => {
  try {
    const category = typeof req.query['category'] === 'string' ? req.query['category'] : undefined;
    const search = typeof req.query['search'] === 'string' ? req.query['search'] : undefined;
    const rows = await listProducts({ category, search, includeInactive: false });
    res.json({ products: rows });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load products.' });
  }
});

app.get('/api/products/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  try {
    const product = await getProductById(id);
    if (!product || !product.isActive) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load product.' });
  }
});

app.get('/api/restaurants', async (req, res) => {
  try {
    const search = typeof req.query['search'] === 'string' ? req.query['search'] : undefined;
    const rows = await listRestaurants({ search });
    res.json({ restaurants: rows });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load restaurants.' });
  }
});

app.get('/api/restaurants/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid restaurant ID.' });
    return;
  }
  try {
    const restaurant = await getRestaurantWithMenu(id);
    if (!restaurant) {
      res.status(404).json({ error: 'Restaurant not found.' });
      return;
    }
    res.json({ restaurant });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load restaurant menu.' });
  }
});

app.get('/api/menu-items', async (req, res) => {
  try {
    const rawRest = req.query['restaurantId'];
    const restaurantId = typeof rawRest === 'string' && rawRest ? parseId(rawRest) : undefined;
    const rows = await listMenuItems(restaurantId ?? undefined);
    res.json({ menuItems: rows });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load menu items.' });
  }
});

app.post('/api/orders', optionalAuth, async (req: AuthRequest, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order details.' });
    return;
  }
  try {
    const order = await placeOrder({
      ...parsed.data,
      userUid: req.user?.uid ?? null,
    });
    res.status(201).json({ order });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('VALIDATION:')) {
      res.status(400).json({ error: error.message.slice('VALIDATION:'.length) });
      return;
    }
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to place order.' });
  }
});

app.get('/api/orders/lookup', optionalAuth, async (req: AuthRequest, res) => {
  const orderNumber = typeof req.query['orderNumber'] === 'string' ? req.query['orderNumber'] : undefined;
  const phone = typeof req.query['phone'] === 'string' ? req.query['phone'] : undefined;
  const userUid = req.user?.uid;

  if (!orderNumber && !phone && !userUid) {
    res.json({ orders: [] });
    return;
  }
  try {
    const rows = await lookupOrders({ orderNumber, phone, userUid });
    res.json({ orders: rows });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load orders.' });
  }
});

// ---------- Authenticated Profile Route ----------

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.appUser });
});

// ---------- Admin Routes (RBAC Protected) ----------

app.get('/api/admin/stats', requireAdmin, async (_req, res) => {
  try {
    const stats = await getAdminStats();
    res.json({ stats });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load stats.' });
  }
});

app.get('/api/admin/products', requireAdmin, async (_req, res) => {
  try {
    const rows = await listProducts({ includeInactive: true });
    res.json({ products: rows });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load products.' });
  }
});

app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product data.' });
    return;
  }
  try {
    const product = await createProduct(parsed.data);
    res.status(201).json({ product });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create product.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  const parsed = productSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product data.' });
    return;
  }
  try {
    const product = await updateProduct(id, parsed.data);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update product.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  try {
    const deleted = await deleteProduct(id);
    if (!deleted) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete product.' });
  }
});

app.post('/api/admin/restaurants', requireAdmin, async (req, res) => {
  const parsed = restaurantSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid restaurant data.' });
    return;
  }
  try {
    const restaurant = await createRestaurant(parsed.data);
    res.status(201).json({ restaurant });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create restaurant.' });
  }
});

app.put('/api/admin/restaurants/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid restaurant ID.' });
    return;
  }
  const parsed = restaurantSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid restaurant data.' });
    return;
  }
  try {
    const restaurant = await updateRestaurant(id, parsed.data);
    if (!restaurant) {
      res.status(404).json({ error: 'Restaurant not found.' });
      return;
    }
    res.json({ restaurant });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update restaurant.' });
  }
});

app.delete('/api/admin/restaurants/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid restaurant ID.' });
    return;
  }
  try {
    const deleted = await deleteRestaurant(id);
    if (!deleted) {
      res.status(404).json({ error: 'Restaurant not found.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete restaurant.' });
  }
});

app.post('/api/admin/menu-items', requireAdmin, async (req, res) => {
  const parsed = menuItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid menu item data.' });
    return;
  }
  try {
    const item = await createMenuItem(parsed.data);
    res.status(201).json({ menuItem: item });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create menu item.' });
  }
});

app.put('/api/admin/menu-items/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid menu item ID.' });
    return;
  }
  const parsed = menuItemSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid menu item data.' });
    return;
  }
  try {
    const item = await updateMenuItem(id, parsed.data);
    if (!item) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }
    res.json({ menuItem: item });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update menu item.' });
  }
});

app.delete('/api/admin/menu-items/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid menu item ID.' });
    return;
  }
  try {
    const deleted = await deleteMenuItem(id);
    if (!deleted) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete menu item.' });
  }
});

app.get('/api/admin/orders', requireAdmin, async (_req, res) => {
  try {
    const rows = await listAllOrders();
    res.json({ orders: rows });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load orders.' });
  }
});

app.patch('/api/admin/orders/:id/status', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid order ID.' });
    return;
  }
  const statusParsed = z.enum(ORDER_STATUSES).safeParse(req.body?.status);
  if (!statusParsed.success) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  try {
    const order = await updateOrderStatus(id, statusParsed.data);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update order status.' });
  }
});

app.delete('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid order ID.' });
    return;
  }
  try {
    const deleted = await deleteOrder(id);
    if (!deleted) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete order.' });
  }
});

// ---------- Vite Dev / Static Prod Server ----------

async function startServer() {
  if (process.env['NODE_ENV'] === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KoraMart server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
