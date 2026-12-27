export interface Product {
  id: number;
  name: string;
  slug: string;
  category: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  unit: string;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Restaurant {
  id: number;
  name: string;
  slug: string;
  cuisine: string;
  description: string;
  address: string;
  deliveryTime: string;
  openingHours: string;
  rating: string;
  imageUrl: string;
  isOpen: boolean;
  menuCount?: number;
  createdAt?: string;
}

export interface MenuItem {
  id: number;
  restaurantId: number;
  restaurantName?: string;
  name: string;
  category: string;
  description: string;
  price: number;
  dietary: 'veg' | 'non-veg' | 'vegan' | string;
  imageUrl: string;
  isAvailable: boolean;
  isPopular: boolean;
  createdAt?: string;
}

export interface RestaurantWithMenu extends Restaurant {
  menuItems: MenuItem[];
}

export interface OrderItem {
  id: number;
  orderId: number;
  itemType: 'product' | 'menu' | string;
  itemId: number;
  restaurantName: string;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  userUid: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  notes: string;
  paymentMethod: string;
  status: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  createdAt: string;
  items: OrderItem[];
}

export interface CartEntry {
  key: string; // e.g., "product-12" or "menu-4"
  itemType: 'product' | 'menu';
  itemId: number;
  name: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
  subtitle: string; // e.g. unit or restaurantName
  restaurantName?: string;
}

export interface AppUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: 'admin' | 'customer' | string;
}

export interface AdminStats {
  productCount: number;
  restaurantCount: number;
  menuItemCount: number;
  orderCount: number;
  pendingOrders: number;
  codRevenue: number;
}

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
] as const;

export const FREE_DELIVERY_THRESHOLD = 499;
export const STANDARD_DELIVERY_FEE = 40;
