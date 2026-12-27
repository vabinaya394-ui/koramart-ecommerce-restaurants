import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { menuItems, orderItems, orders, products, restaurants, users } from './schema.ts';

const OWNER_EMAIL = (process.env['ADMIN_EMAIL'] || 'vabinaya394@gmail.com').toLowerCase();

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

async function uniqueProductSlug(base: string, excludeId?: number): Promise<string> {
  const stem = slugify(base);
  const existing = await db
    .select({ id: products.id, slug: products.slug })
    .from(products)
    .where(ilike(products.slug, `${stem}%`));
  const used = new Set(existing.filter((r) => r.id !== excludeId).map((r) => r.slug));
  if (!used.has(stem)) return stem;
  let n = 2;
  while (used.has(`${stem}-${n}`)) n += 1;
  return `${stem}-${n}`;
}

async function uniqueRestaurantSlug(base: string, excludeId?: number): Promise<string> {
  const stem = slugify(base);
  const existing = await db
    .select({ id: restaurants.id, slug: restaurants.slug })
    .from(restaurants)
    .where(ilike(restaurants.slug, `${stem}%`));
  const used = new Set(existing.filter((r) => r.id !== excludeId).map((r) => r.slug));
  if (!used.has(stem)) return stem;
  let n = 2;
  while (used.has(`${stem}-${n}`)) n += 1;
  return `${stem}-${n}`;
}

export async function getOrCreateUser(uid: string, email: string, name: string) {
  try {
    const normalizedEmail = email.toLowerCase();
    const existingRows = await db.select().from(users).where(eq(users.uid, uid));
    if (existingRows[0]) {
      const existing = existingRows[0];
      const shouldUpgradeToAdmin =
        existing.role !== 'admin' && normalizedEmail === OWNER_EMAIL;
      if (
        shouldUpgradeToAdmin ||
        existing.email !== email ||
        (name && existing.name !== name)
      ) {
        const updated = await db
          .update(users)
          .set({
            email,
            name: name || existing.name,
            role: shouldUpgradeToAdmin ? 'admin' : existing.role,
          })
          .where(eq(users.uid, uid))
          .returning();
        return updated[0];
      }
      return existing;
    }

    const adminCheck = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.role, 'admin'));
    const hasAdmin = (adminCheck[0]?.count ?? 0) > 0;
    const role = normalizedEmail === OWNER_EMAIL || !hasAdmin ? 'admin' : 'customer';

    const inserted = await db
      .insert(users)
      .values({ uid, email, name, role })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, name },
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database user sync failed:', error);
    throw new Error('Unable to sync user profile.', { cause: error });
  }
}

export async function listProducts(params: {
  category?: string;
  search?: string;
  includeInactive?: boolean;
}) {
  try {
    const conditions = [];
    if (!params.includeInactive) {
      conditions.push(eq(products.isActive, true));
    }
    if (params.category && params.category !== 'All') {
      conditions.push(eq(products.category, params.category));
    }
    if (params.search && params.search.trim()) {
      const pattern = `%${params.search.trim()}%`;
      conditions.push(
        or(
          ilike(products.name, pattern),
          ilike(products.category, pattern),
          ilike(products.description, pattern),
        ),
      );
    }

    const query = db
      .select()
      .from(products)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(products.isFeatured), desc(products.createdAt));

    return await query;
  } catch (error) {
    console.error('Database listProducts failed:', error);
    throw new Error('Unable to load products right now.', { cause: error });
  }
}

export async function getProductById(id: number) {
  try {
    const rows = await db.select().from(products).where(eq(products.id, id));
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database getProductById failed:', error);
    throw new Error('Unable to load product.', { cause: error });
  }
}

export async function createProduct(input: {
  name: string;
  category: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  unit: string;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
}) {
  try {
    const slug = await uniqueProductSlug(input.name);
    const rows = await db
      .insert(products)
      .values({
        ...input,
        slug,
        compareAtPrice: input.compareAtPrice ?? null,
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database createProduct failed:', error);
    throw new Error('Unable to create product.', { cause: error });
  }
}

export async function updateProduct(
  id: number,
  input: Partial<{
    name: string;
    category: string;
    description: string;
    price: number;
    compareAtPrice: number | null;
    stock: number;
    unit: string;
    imageUrl: string;
    isFeatured: boolean;
    isActive: boolean;
  }>,
) {
  try {
    const patch: Record<string, unknown> = { ...input, updatedAt: new Date() };
    if (input.name) {
      patch.slug = await uniqueProductSlug(input.name, id);
    }
    const rows = await db
      .update(products)
      .set(patch)
      .where(eq(products.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database updateProduct failed:', error);
    throw new Error('Unable to update product.', { cause: error });
  }
}

export async function deleteProduct(id: number) {
  try {
    const rows = await db.delete(products).where(eq(products.id, id)).returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database deleteProduct failed:', error);
    throw new Error('Unable to delete product.', { cause: error });
  }
}

export async function listRestaurants(params: { search?: string } = {}) {
  try {
    const conditions = [];
    if (params.search && params.search.trim()) {
      const pattern = `%${params.search.trim()}%`;
      conditions.push(
        or(
          ilike(restaurants.name, pattern),
          ilike(restaurants.cuisine, pattern),
          ilike(restaurants.description, pattern),
        ),
      );
    }

    const rows = await db
      .select()
      .from(restaurants)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(restaurants.isOpen), restaurants.name);

    const counts = await db
      .select({
        restaurantId: menuItems.restaurantId,
        count: sql<number>`count(*)::int`,
      })
      .from(menuItems)
      .groupBy(menuItems.restaurantId);
    const countMap = new Map(counts.map((c) => [c.restaurantId, c.count]));

    return rows.map((r) => ({
      ...r,
      menuCount: countMap.get(r.id) ?? 0,
    }));
  } catch (error) {
    console.error('Database listRestaurants failed:', error);
    throw new Error('Unable to load restaurants right now.', { cause: error });
  }
}

export async function getRestaurantWithMenu(id: number) {
  try {
    const rows = await db.select().from(restaurants).where(eq(restaurants.id, id));
    const restaurant = rows[0];
    if (!restaurant) return null;

    const items = await db
      .select()
      .from(menuItems)
      .where(eq(menuItems.restaurantId, id))
      .orderBy(menuItems.category, desc(menuItems.isPopular), menuItems.name);

    return { ...restaurant, menuItems: items };
  } catch (error) {
    console.error('Database getRestaurantWithMenu failed:', error);
    throw new Error('Unable to load restaurant menu.', { cause: error });
  }
}

export async function createRestaurant(input: {
  name: string;
  cuisine: string;
  description: string;
  address: string;
  deliveryTime: string;
  openingHours: string;
  rating: string;
  imageUrl: string;
  isOpen: boolean;
}) {
  try {
    const slug = await uniqueRestaurantSlug(input.name);
    const rows = await db
      .insert(restaurants)
      .values({ ...input, slug })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database createRestaurant failed:', error);
    throw new Error('Unable to create restaurant.', { cause: error });
  }
}

export async function updateRestaurant(
  id: number,
  input: Partial<{
    name: string;
    cuisine: string;
    description: string;
    address: string;
    deliveryTime: string;
    openingHours: string;
    rating: string;
    imageUrl: string;
    isOpen: boolean;
  }>,
) {
  try {
    const patch: Record<string, unknown> = { ...input };
    if (input.name) {
      patch.slug = await uniqueRestaurantSlug(input.name, id);
    }
    const rows = await db
      .update(restaurants)
      .set(patch)
      .where(eq(restaurants.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database updateRestaurant failed:', error);
    throw new Error('Unable to update restaurant.', { cause: error });
  }
}

export async function deleteRestaurant(id: number) {
  try {
    const rows = await db
      .delete(restaurants)
      .where(eq(restaurants.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database deleteRestaurant failed:', error);
    throw new Error('Unable to delete restaurant.', { cause: error });
  }
}

export async function listMenuItems(restaurantId?: number) {
  try {
    const rows = await db
      .select({
        id: menuItems.id,
        restaurantId: menuItems.restaurantId,
        restaurantName: restaurants.name,
        name: menuItems.name,
        category: menuItems.category,
        description: menuItems.description,
        price: menuItems.price,
        dietary: menuItems.dietary,
        imageUrl: menuItems.imageUrl,
        isAvailable: menuItems.isAvailable,
        isPopular: menuItems.isPopular,
        createdAt: menuItems.createdAt,
      })
      .from(menuItems)
      .innerJoin(restaurants, eq(menuItems.restaurantId, restaurants.id))
      .where(restaurantId ? eq(menuItems.restaurantId, restaurantId) : undefined)
      .orderBy(restaurants.name, menuItems.category, menuItems.name);
    return rows;
  } catch (error) {
    console.error('Database listMenuItems failed:', error);
    throw new Error('Unable to load menu items.', { cause: error });
  }
}

export async function createMenuItem(input: {
  restaurantId: number;
  name: string;
  category: string;
  description: string;
  price: number;
  dietary: string;
  imageUrl: string;
  isAvailable: boolean;
  isPopular: boolean;
}) {
  try {
    const rows = await db.insert(menuItems).values(input).returning();
    return rows[0];
  } catch (error) {
    console.error('Database createMenuItem failed:', error);
    throw new Error('Unable to add menu item.', { cause: error });
  }
}

export async function updateMenuItem(
  id: number,
  input: Partial<{
    restaurantId: number;
    name: string;
    category: string;
    description: string;
    price: number;
    dietary: string;
    imageUrl: string;
    isAvailable: boolean;
    isPopular: boolean;
  }>,
) {
  try {
    const rows = await db
      .update(menuItems)
      .set(input)
      .where(eq(menuItems.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database updateMenuItem failed:', error);
    throw new Error('Unable to update menu item.', { cause: error });
  }
}

export async function deleteMenuItem(id: number) {
  try {
    const rows = await db.delete(menuItems).where(eq(menuItems.id, id)).returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database deleteMenuItem failed:', error);
    throw new Error('Unable to delete menu item.', { cause: error });
  }
}

export interface PlaceOrderInput {
  userUid: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  notes: string;
  items: Array<{
    itemType: 'product' | 'menu';
    itemId: number;
    quantity: number;
  }>;
}

export async function placeOrder(input: PlaceOrderInput) {
  try {
    return await db.transaction(async (tx) => {
      const productIds = input.items
        .filter((i) => i.itemType === 'product')
        .map((i) => i.itemId);
      const menuIds = input.items
        .filter((i) => i.itemType === 'menu')
        .map((i) => i.itemId);

      const productMap = new Map<number, typeof products.$inferSelect>();
      if (productIds.length > 0) {
        const pRows = await tx
          .select()
          .from(products)
          .where(inArray(products.id, productIds));
        pRows.forEach((p) => productMap.set(p.id, p));
      }

      const menuMap = new Map<
        number,
        { item: typeof menuItems.$inferSelect; restaurantName: string }
      >();
      if (menuIds.length > 0) {
        const mRows = await tx
          .select({
            item: menuItems,
            restaurantName: restaurants.name,
          })
          .from(menuItems)
          .innerJoin(restaurants, eq(menuItems.restaurantId, restaurants.id))
          .where(inArray(menuItems.id, menuIds));
        mRows.forEach((m) => menuMap.set(m.item.id, m));
      }

      const normalizedItems: Array<{
        itemType: 'product' | 'menu';
        itemId: number;
        restaurantName: string;
        name: string;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
      }> = [];

      let subtotal = 0;

      for (const reqItem of input.items) {
        if (reqItem.itemType === 'product') {
          const prod = productMap.get(reqItem.itemId);
          if (!prod || !prod.isActive) {
            throw new Error('VALIDATION:One or more products are no longer available.');
          }
          if (prod.stock < reqItem.quantity) {
            throw new Error(
              `VALIDATION:Insufficient stock for "${prod.name}". Only ${prod.stock} left.`,
            );
          }
          const lineTotal = prod.price * reqItem.quantity;
          subtotal += lineTotal;
          normalizedItems.push({
            itemType: 'product',
            itemId: prod.id,
            restaurantName: '',
            name: prod.name,
            unitPrice: prod.price,
            quantity: reqItem.quantity,
            lineTotal,
          });
          await tx
            .update(products)
            .set({ stock: prod.stock - reqItem.quantity, updatedAt: new Date() })
            .where(eq(products.id, prod.id));
        } else {
          const menuEntry = menuMap.get(reqItem.itemId);
          if (!menuEntry || !menuEntry.item.isAvailable) {
            throw new Error('VALIDATION:One or more menu dishes are currently unavailable.');
          }
          const lineTotal = menuEntry.item.price * reqItem.quantity;
          subtotal += lineTotal;
          normalizedItems.push({
            itemType: 'menu',
            itemId: menuEntry.item.id,
            restaurantName: menuEntry.restaurantName,
            name: menuEntry.item.name,
            unitPrice: menuEntry.item.price,
            quantity: reqItem.quantity,
            lineTotal,
          });
        }
      }

      const deliveryFee = subtotal >= 499 ? 0 : 40;
      const totalAmount = subtotal + deliveryFee;

      const countRes = await tx
        .select({ maxId: sql<number>`coalesce(max(${orders.id}), 0)::int` })
        .from(orders);
      const nextNum = 1041 + (countRes[0]?.maxId ?? 0);
      const orderNumber = `KM-${nextNum}-${Math.floor(10 + Math.random() * 89)}`;

      const createdOrders = await tx
        .insert(orders)
        .values({
          orderNumber,
          userUid: input.userUid,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerEmail: input.customerEmail,
          shippingAddress: input.shippingAddress,
          city: input.city,
          postalCode: input.postalCode,
          notes: input.notes,
          paymentMethod: 'COD',
          status: 'Pending',
          subtotal,
          deliveryFee,
          totalAmount,
        })
        .returning();

      const order = createdOrders[0];

      const insertedItems = await tx
        .insert(orderItems)
        .values(
          normalizedItems.map((it) => ({
            ...it,
            orderId: order.id,
          })),
        )
        .returning();

      return { ...order, items: insertedItems };
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('VALIDATION:')) {
      throw error;
    }
    console.error('Database placeOrder failed:', error);
    throw new Error('Unable to place order right now.', { cause: error });
  }
}

async function attachOrderItems(orderRows: Array<typeof orders.$inferSelect>) {
  if (orderRows.length === 0) return [];
  const ids = orderRows.map((o) => o.id);
  const itemRows = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, ids));
  const grouped = new Map<number, Array<typeof orderItems.$inferSelect>>();
  for (const row of itemRows) {
    const list = grouped.get(row.orderId) ?? [];
    list.push(row);
    grouped.set(row.orderId, list);
  }
  return orderRows.map((o) => ({
    ...o,
    items: grouped.get(o.id) ?? [],
  }));
}

export async function lookupOrders(params: {
  orderNumber?: string;
  phone?: string;
  userUid?: string;
}) {
  try {
    const conditions = [];
    if (params.orderNumber && params.orderNumber.trim()) {
      conditions.push(ilike(orders.orderNumber, params.orderNumber.trim()));
    }
    if (params.phone && params.phone.trim()) {
      conditions.push(eq(orders.customerPhone, params.phone.trim()));
    }
    if (params.userUid) {
      conditions.push(eq(orders.userUid, params.userUid));
    }
    if (conditions.length === 0) return [];

    const rows = await db
      .select()
      .from(orders)
      .where(or(...conditions))
      .orderBy(desc(orders.createdAt));

    return await attachOrderItems(rows);
  } catch (error) {
    console.error('Database lookupOrders failed:', error);
    throw new Error('Unable to look up orders right now.', { cause: error });
  }
}

export async function listAllOrders() {
  try {
    const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
    return await attachOrderItems(rows);
  } catch (error) {
    console.error('Database listAllOrders failed:', error);
    throw new Error('Unable to load orders.', { cause: error });
  }
}

export async function updateOrderStatus(id: number, status: string) {
  try {
    const rows = await db
      .update(orders)
      .set({ status })
      .where(eq(orders.id, id))
      .returning();
    if (!rows[0]) return null;
    const withItems = await attachOrderItems(rows);
    return withItems[0];
  } catch (error) {
    console.error('Database updateOrderStatus failed:', error);
    throw new Error('Unable to update order status.', { cause: error });
  }
}

export async function deleteOrder(id: number) {
  try {
    const rows = await db.delete(orders).where(eq(orders.id, id)).returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database deleteOrder failed:', error);
    throw new Error('Unable to delete order.', { cause: error });
  }
}

export async function getAdminStats() {
  try {
    const [pCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(products);
    const [rCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(restaurants);
    const [mCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(menuItems);
    const [oStats] = await db
      .select({
        count: sql<number>`count(*)::int`,
        pending: sql<number>`count(*) filter (where ${orders.status} in ('Pending', 'Confirmed', 'Preparing'))::int`,
        revenue: sql<number>`coalesce(sum(${orders.totalAmount}) filter (where ${orders.status} != 'Cancelled'), 0)::int`,
      })
      .from(orders);

    return {
      productCount: pCount?.count ?? 0,
      restaurantCount: rCount?.count ?? 0,
      menuItemCount: mCount?.count ?? 0,
      orderCount: oStats?.count ?? 0,
      pendingOrders: oStats?.pending ?? 0,
      codRevenue: oStats?.revenue ?? 0,
    };
  } catch (error) {
    console.error('Database getAdminStats failed:', error);
    throw new Error('Unable to load store summary.', { cause: error });
  }
}
