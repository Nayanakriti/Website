export type MediaType = 'photo' | 'video' | 'reel';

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
};

export type CartItem = {
  productId: string;
  quantity: number;
};

const productKey = 'nayanakriti.catalog.v1';
const cartKey = 'nayanakriti.cart.v1';
const wishlistKey = 'nayanakriti.wishlist.v1';

export const seedProducts: Product[] = [
  {
    id: 'mogra-jhumka', name: 'Mogra Bloom Jhumkas', category: 'Earrings', price: 1299, compareAt: 1599, inventory: 8,
    description: 'A garden-inspired jhumka with a soft, luminous finish. Made for celebrations that last long after the last song.',
    material: 'Antique gold-tone alloy · glass stones', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: true, published: true, art: 'rose',
  },
  {
    id: 'sitara-choker', name: 'Sitara Choker Set', category: 'Sets', price: 2199, compareAt: 0, inventory: 5,
    description: 'A close-set necklace with a delicate sparkle and matching drops, designed to sit beautifully with a silk neckline.',
    material: 'Gold-tone alloy · cubic zirconia', imageUrl: '', mediaType: 'reel', mediaUrl: '', featured: true, published: true, art: 'peach',
  },
  {
    id: 'meenakshi-maala', name: 'Meenakshi Coin Maala', category: 'Necklaces', price: 1899, compareAt: 2399, inventory: 4,
    description: 'A story-led heirloom silhouette, finished with coin details and a warm antique glow.',
    material: 'Antique gold-tone alloy · enamel', imageUrl: '', mediaType: 'video', mediaUrl: '', featured: true, published: true, art: 'jade',
  },
  {
    id: 'peacock-chaandbali', name: 'Mayura Chaandbalis', category: 'Earrings', price: 1499, compareAt: 0, inventory: 10,
    description: 'A graceful crescent framed with peacock-inspired detailing. A statement, without the weight.',
    material: 'Gold-tone alloy · faux pearls', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: true, published: true, art: 'plum',
  },
  {
    id: 'gulabi-kada', name: 'Gulabi Stone Kadas', category: 'Bangles', price: 999, compareAt: 1299, inventory: 6,
    description: 'A pair of easy-to-style kadas with blush stones and a polished, festive finish.',
    material: 'Gold-tone alloy · glass stones', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: false, published: true, art: 'coral',
  },
  {
    id: 'tara-pendant', name: 'Tara Pendant Necklace', category: 'Necklaces', price: 849, compareAt: 0, inventory: 12,
    description: 'A small starburst pendant for the everyday moments worth keeping close.',
    material: 'Gold-tone alloy · crystal', imageUrl: '', mediaType: 'reel', mediaUrl: '', featured: false, published: true, art: 'blue',
  },
  {
    id: 'lotus-ring', name: 'Lotus Bloom Ring', category: 'Rings', price: 699, compareAt: 899, inventory: 7,
    description: 'A sculpted floral ring with a gentle sheen. Adjustable fit for a little everyday ceremony.',
    material: 'Gold-tone alloy · glass stones', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: false, published: true, art: 'lilac',
  },
  {
    id: 'nitya-ear-cuffs', name: 'Nitya Ear Cuffs', category: 'Earrings', price: 599, compareAt: 0, inventory: 0,
    description: 'A modern, no-piercing-needed accent with a fine line of light-catching stones.',
    material: 'Gold-tone alloy · cubic zirconia', imageUrl: '', mediaType: 'video', mediaUrl: '', featured: false, published: true, art: 'mint',
  },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const stored = window.localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function loadProducts(): Product[] {
  const products = readStorage<Product[]>(productKey, seedProducts);
  return Array.isArray(products) ? products : seedProducts;
}

export function saveProducts(products: Product[]) {
  window.localStorage.setItem(productKey, JSON.stringify(products));
}

export function loadCart(): CartItem[] {
  const items = readStorage<CartItem[]>(cartKey, []);
  return Array.isArray(items) ? items : [];
}

export function saveCart(items: CartItem[]) {
  window.localStorage.setItem(cartKey, JSON.stringify(items));
}

export function loadWishlist(): string[] {
  const ids = readStorage<string[]>(wishlistKey, []);
  return Array.isArray(ids) ? ids : [];
}

export function saveWishlist(ids: string[]) {
  window.localStorage.setItem(wishlistKey, JSON.stringify(ids));
}

export function formatPrice(price: number, currencyCode = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currencyCode,
    maximumFractionDigits: 0,
  }).format(price);
}
