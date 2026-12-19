import { readJson, removeJson, writeJson } from './storage';

export type MediaType = 'photo' | 'video' | 'reel';

export type PriceTier = 'premium' | 'affordable';

export type ProductVariant = {
  id: string;
  title: string;
  price: number;
  compareAt: number;
  currencyCode: string;
  inventory: number;
  availableForSale: boolean;
  selectedOptions: Array<{ name: string; value: string }>;
};

export type ProductOption = {
  name: string;
  values: string[];
};

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  compareAt: number;
  inventory: number;
  description: string;
  material: string;
  imageUrl: string;
  mediaType: MediaType;
  mediaUrl: string;
  currencyCode?: string;
  source?: 'preview' | 'shopify';
  featured: boolean;
  published: boolean;
  art: string;
  tier?: PriceTier;
  /** Shopify variants (id = purchasable variant). Absent in preview mode. */
  variants?: ProductVariant[];
  /** Purchasable option axes, e.g. Size. Absent in preview mode. */
  options?: ProductOption[];
};

export type CartItem = {
  productId: string;
  quantity: number;
};

export type Customer = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
};

export type OrderStatus = 'pending' | 'paid' | 'fulfilled' | 'cancelled';

export type Order = {
  id: string;
  customerId: string | null;
  customerEmail: string;
  items: Array<{ productId: string; name: string; price: number; quantity: number }>;
  subtotal: number;
  status: OrderStatus;
  createdAt: string;
};

const productKey = 'nayanakriti.catalog.v1';
const cartKey = 'nayanakriti.cart.v1';
const wishlistKey = 'nayanakriti.wishlist.v1';
const customerKey = 'nayanakriti.customer.v1';
const ordersKey = 'nayanakriti.orders.v1';
const newlyCraftedKey = 'nayanakriti.newlyCrafted.v1';

export const NEWLY_CRAFTED_LIMIT = 10;

export const seedProducts: Product[] = [
  {
    id: 'mogra-jhumka', name: 'Mogra Bloom Jhumkas', category: 'Earrings', price: 1299, compareAt: 1599, inventory: 8,
    description: 'A garden-inspired jhumka with a soft, luminous finish. Made for celebrations that last long after the last song.',
    material: 'Antique gold-tone alloy · glass stones', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: true, published: true, art: 'rose', tier: 'affordable',
  },
  {
    id: 'jasmine-chandbali', name: 'Jasmine Chandbalis', category: 'Earrings', price: 1999, compareAt: 2499, inventory: 4,
    description: 'A regal chandbali with layered gold-tone detailing and luminous stones. Made for moments that ask for a little more presence.',
    material: 'Gold-tone alloy · glass stones', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: false, published: true, art: 'rose', tier: 'premium',
  },
  {
    id: 'sitara-choker', name: 'Sitara Choker Set', category: 'Sets', price: 2199, compareAt: 0, inventory: 5,
    description: 'A close-set necklace with a delicate sparkle and matching drops, designed to sit beautifully with a silk neckline.',
    material: 'Gold-tone alloy · cubic zirconia', imageUrl: '', mediaType: 'reel', mediaUrl: '', featured: true, published: true, art: 'peach', tier: 'premium',
  },
  {
    id: 'saatvini-pearl-duo', name: 'Saatvini Pearl Duo', category: 'Sets', price: 1199, compareAt: 1499, inventory: 7,
    description: 'A soft pearl-and-gold-tone duo that feels effortless with a saree, a kurta or your favourite everyday denim.',
    material: 'Gold-tone alloy · faux pearls', imageUrl: '', mediaType: 'reel', mediaUrl: '', featured: false, published: true, art: 'peach', tier: 'affordable',
  },
  {
    id: 'meenakshi-maala', name: 'Meenakshi Coin Maala', category: 'Necklaces', price: 1899, compareAt: 2399, inventory: 4,
    description: 'A story-led heirloom silhouette, finished with coin details and a warm antique glow.',
    material: 'Antique gold-tone alloy · enamel', imageUrl: '', mediaType: 'video', mediaUrl: '', featured: true, published: true, art: 'jade', tier: 'premium',
  },
  {
    id: 'peacock-chaandbali', name: 'Mayura Chaandbalis', category: 'Earrings', price: 1499, compareAt: 0, inventory: 10,
    description: 'A graceful crescent framed with peacock-inspired detailing. A statement, without the weight.',
    material: 'Gold-tone alloy · faux pearls', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: true, published: true, art: 'plum', tier: 'affordable',
  },
  {
    id: 'raas-kada-stack', name: 'Raas Kada Stack', category: 'Bangles', price: 1799, compareAt: 2199, inventory: 5,
    description: 'A stacked bangle set with festive detail and a comfortable everyday fit. Designed to be worn together or on their own.',
    material: 'Gold-tone alloy · enamel', imageUrl: '', mediaType: 'video', mediaUrl: '', featured: false, published: true, art: 'coral', tier: 'premium',
  },
  {
    id: 'gulabi-kada', name: 'Gulabi Stone Kadas', category: 'Bangles', price: 999, compareAt: 1299, inventory: 6,
    description: 'A pair of easy-to-style kadas with blush stones and a polished, festive finish.',
    material: 'Gold-tone alloy · glass stones', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: false, published: true, art: 'coral', tier: 'affordable',
  },
  {
    id: 'tara-pendant', name: 'Tara Pendant Necklace', category: 'Necklaces', price: 849, compareAt: 0, inventory: 12,
    description: 'A small starburst pendant for the everyday moments worth keeping close.',
    material: 'Gold-tone alloy · crystal', imageUrl: '', mediaType: 'reel', mediaUrl: '', featured: false, published: true, art: 'blue', tier: 'affordable',
  },
  {
    id: 'mihira-ring', name: 'Mihira Ring', category: 'Rings', price: 1699, compareAt: 1999, inventory: 4,
    description: 'A radiant signet-inspired ring with a stone centre and a polished band. A confident piece for everyday or ceremony.',
    material: 'Gold-tone alloy · crystal', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: false, published: true, art: 'lilac', tier: 'premium',
  },
  {
    id: 'lotus-ring', name: 'Lotus Bloom Ring', category: 'Rings', price: 699, compareAt: 899, inventory: 7,
    description: 'A sculpted floral ring with a gentle sheen. Adjustable fit for a little everyday ceremony.',
    material: 'Gold-tone alloy · glass stones', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: false, published: true, art: 'lilac', tier: 'affordable',
  },
  {
    id: 'nitya-ear-cuffs', name: 'Nitya Ear Cuffs', category: 'Earrings', price: 599, compareAt: 0, inventory: 0,
    description: 'A modern, no-piercing-needed accent with a fine line of light-catching stones.',
    material: 'Gold-tone alloy · cubic zirconia', imageUrl: '', mediaType: 'video', mediaUrl: '', featured: false, published: true, art: 'mint', tier: 'affordable',
  },
];

export function tierOf(product: Pick<Product, 'price' | 'tier'>): PriceTier {
  return product.tier ?? (product.price >= 1500 ? 'premium' : 'affordable');
}

function readStorage<T>(key: string, fallback: T): T {
  return readJson<T>(key, fallback);
}

export function loadProducts(): Product[] {
  const stored = readStorage<Product[]>(productKey, seedProducts);
  const products = Array.isArray(stored) ? stored : seedProducts;
  const known = new Set(products.map((product) => product.id));
  const additions = seedProducts.filter((product) => !known.has(product.id));
  return additions.length ? [...products, ...additions] : products;
}

export function saveProducts(products: Product[]) {
  writeJson(productKey, products);
}

function readNewlyCraftedIds(): string[] {
  const ids = readJson<unknown>(newlyCraftedKey, []);
  return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
}

function writeNewlyCraftedIds(ids: string[]) {
  writeJson(newlyCraftedKey, ids);
}

export function loadNewlyCraftedIds(products: Product[], limit = NEWLY_CRAFTED_LIMIT): string[] {
  const valid = readNewlyCraftedIds().filter((id) => products.some((product) => product.id === id));
  const ids = valid.length ? valid : products.slice(-limit).reverse().map((product) => product.id);
  writeNewlyCraftedIds(ids);
  return ids;
}

export function addNewlyCraftedId(productId: string, limit = NEWLY_CRAFTED_LIMIT): string[] {
  const current = readNewlyCraftedIds();
  const next = [productId, ...current.filter((id) => id !== productId)].slice(0, limit);
  writeNewlyCraftedIds(next);
  return next;
}

export function forgetNewlyCraftedId(productId: string): void {
  writeNewlyCraftedIds(readNewlyCraftedIds().filter((id) => id !== productId));
}

export function pruneNewlyCraftedIds(products: Product[]): string[] {
  const valid = readNewlyCraftedIds().filter((id) => products.some((product) => product.id === id));
  writeNewlyCraftedIds(valid);
  return valid;
}

export function getNewlyCraftedProducts(products: Product[], ids: string[]): Product[] {
  return ids.map((id) => products.find((product) => product.id === id)).filter((product): product is Product => Boolean(product));
}

export function loadCart(): CartItem[] {
  const items = readStorage<CartItem[]>(cartKey, []);
  return Array.isArray(items) ? items.filter(isValidCartItem) : [];
}

export function saveCart(items: CartItem[]) {
  writeJson(cartKey, items.filter(isValidCartItem));
}

function isValidCartItem(item: CartItem): boolean {
  return Boolean(item && typeof item.productId === 'string' && item.productId && Number.isFinite(item.quantity) && item.quantity > 0);
}

export function loadWishlist(): string[] {
  const ids = readStorage<string[]>(wishlistKey, []);
  return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
}

export function saveWishlist(ids: string[]) {
  writeJson(wishlistKey, ids);
}

export function formatPrice(price: number, currencyCode = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currencyCode,
    maximumFractionDigits: 0,
  }).format(price);
}

/* ---------- Customer ---------- */

export function loadCustomer(): Customer | null {
  return readJson<Customer | null>(customerKey, null);
}

export function saveCustomer(customer: Customer) {
  writeJson(customerKey, customer);
}

export function clearCustomer() {
  removeJson(customerKey);
}

/* ---------- Orders ---------- */

export function loadOrders(): Order[] {
  return readJson<Order[]>(ordersKey, []);
}

export function saveOrder(order: Order) {
  const orders = loadOrders();
  const existing = orders.findIndex((o) => o.id === order.id);
  if (existing >= 0) {
    orders[existing] = order;
  } else {
    orders.push(order);
  }
  writeJson(ordersKey, orders);
}

export function createOrderFromCart(customer: Customer | null, cart: CartItem[], products: Product[]): Order | null {
  if (cart.length === 0) return null;

  const items = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return {
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
      };
    })
    .filter((item): item is { productId: string; name: string; price: number; quantity: number } => Boolean(item));

  if (items.length === 0) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const order: Order = {
    id: `order-${Date.now()}`,
    customerId: customer?.id ?? null,
    customerEmail: customer?.email ?? 'guest',
    items,
    subtotal,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  saveOrder(order);
  return order;
}

export function updateOrderStatus(orderId: string, status: OrderStatus) {
  const orders = loadOrders();
  const order = orders.find((o) => o.id === orderId);
  if (order) {
    order.status = status;
    saveOrder(order);
  }
}

export function loadOrdersForCustomer(customerId: string): Order[] {
  return loadOrders().filter((order) => order.customerId === customerId);
}

export function loadOrdersByEmail(customerEmail: string): Order[] {
  return loadOrders().filter((order) => order.customerEmail.toLowerCase() === customerEmail.toLowerCase().trim());
}

export function reduceProductInventory(products: Product[], cart: CartItem[]): Product[] {
  return products.map((product) => {
    const cartItem = cart.find((item) => item.productId === product.id);
    if (!cartItem) return product;
    return {
      ...product,
      inventory: Math.max(0, product.inventory - cartItem.quantity),
    };
  });
}
