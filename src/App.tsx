import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowRight,
  Check,
  ChevronDown,
  CircleHelp,
  Gem,
  Heart,
  ImagePlus,
  LockKeyhole,
  Mail,
  Minus,
  Package,
  Play,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  formatPrice,
  loadCart,
  loadCustomer,
  loadOrders,
  loadOrdersByEmail,
  loadProducts,
  loadWishlist,
  reduceProductInventory,
  saveCart,
  saveCustomer,
  saveProducts,
  saveWishlist,
  clearCustomer,
  createOrderFromCart,
  NEWLY_CRAFTED_LIMIT,
  addNewlyCraftedId,
  forgetNewlyCraftedId,
  getNewlyCraftedProducts,
  loadNewlyCraftedIds,
  pruneNewlyCraftedIds,
  tierOf,
  updateOrderStatus,
  type CartItem,
  type Customer,
  type MediaType,
  type Order,
  type OrderStatus,
  type PriceTier,
  type Product,
} from './catalog';
import {
  beginShopifyCustomerLogin,
  completeShopifyCustomerLogin,
  createShopifyCheckout,
  customerAccountConfigured,
  fetchCustomerAccountProfile,
  fetchShopifyCustomer,
  fetchShopifyProducts,
  getCustomerAccessToken,
  hasCustomerAccountSession,
  shopDomain,
  shopifyAdminUrl,
  shopifyConfigured,
  shopifyCustomerLogin,
  shopifyCustomerLogout,
  shopifyCustomerRecover,
  shopifyCustomerSignup,
  shopifyHostedAccountUrl,
  type ShopifyCustomerProfile,
} from './shopify';

const categories = ['All pieces', 'Earrings', 'Necklaces', 'Sets', 'Bangles', 'Rings'];
type PriceTierFilter = 'all' | PriceTier;
type ComingSoonCollection = { id: string; name: string; note: string; description: string; art: string; icon: 'her' | 'men' | 'couple' | 'bridal'; status: 'launched' | 'soon' };

const comingSoonCollections: ComingSoonCollection[] = [
  { id: 'her', name: 'Crafted for Her', note: 'For the everyday glow', description: 'Delicate chains, bright accents and easy layering pieces designed to be worn alone or mixed with what you already love. The first women’s edit is here, finished with the same attention to detail as the rest of the house.', art: 'soon-her', icon: 'her', status: 'launched' },
  { id: 'mens', name: 'Crafted for Him', note: 'For everyday strength', description: "Designed for the way men actually wear jewellery — subtle chains, bold bands and pieces that move with the day. The first men's edit is being finalised with the same hand-finishing standard as the rest of the house.", art: 'soon-men', icon: 'men', status: 'soon' },
  { id: 'couple', name: 'Crafted in pairs', note: 'Made to be shared', description: 'Matching and complementary pieces for two — pendants, rings and sets designed to be worn together, with a finish that stays polished through everyday moments.', art: 'soon-couple', icon: 'couple', status: 'soon' },
  { id: 'bridal', name: 'Bridal Crafts', note: 'A celebration in full', description: 'Statement bridal sets, layering pieces and finishing accessories for weddings and engagements. Couture-level detailing is being developed for our next release.', art: 'soon-bridal', icon: 'bridal', status: 'soon' },
];

type CareTopic = {
  id: string;
  label: string;
  kicker: string;
  title: string;
  intro: string;
  steps: Array<{ title: string; text: string }>;
  tip: { title: string; text: string };
};

const careTopics: CareTopic[] = [
  {
    id: 'daily',
    label: 'Everyday care',
    kicker: 'THE 10-SECOND RITUAL',
    title: 'Wear it, enjoy it, wipe it.',
    intro: 'A little routine after each wear keeps the finish bright and the surface free of dulling build-up. Imitation jewellery is designed to be worn often — the key is keeping moisture, perfume and friction away from the plating.',
    steps: [
      { title: 'Wipe after wearing', text: 'Use a soft, dry microfiber cloth to remove fingerprints, oil and perfume residue. One gentle pass is enough; avoid rubbing hard over stones or settings.' },
      { title: 'Keep it dry', text: 'Remove pieces before showering, swimming, exercising, sleeping and handwashing. Water, sweat and soap can dull the plating and loosen stones over time.' },
      { title: 'Avoid beauty products', text: 'Apply perfume, lotion, sunscreen and hair products first, let them dry, then put jewellery on. Chemicals and alcohol can attack the finish.' },
      { title: 'Handle with clean hands', text: 'Oils from fingers and friction from bags, doors or workout gear add wear. When in doubt, place the piece down rather than carrying it loosely.' },
    ],
    tip: { title: 'The shine habit', text: 'A quick dry wipe before storing is the simplest way to keep imitation jewellery looking new. Make it the last step of your getting-ready or night-time routine.' },
  },
  {
    id: 'storage',
    label: 'Storage & packing',
    kicker: 'STORE IT LIKE A SMALL HEIRLOOM',
    title: 'One piece, its own soft home.',
    intro: 'Tangling and scratches usually happen in storage, not on the body. Separate pockets and a dry, temperature-stable place protect the finish and keep chains from kinking.',
    steps: [
      { title: 'Use the original pouch or box', text: 'Keep pieces in their soft pouch or a lined box with individual compartments. If you have lost the pouch, a small zippered pouch with a soft lining works well.' },
      { title: 'Separate chains and dangling pieces', text: 'Close clasps, fasten earrings and lay chains flat or coil them loosely. Avoid tight knots and hanging long chains on sharp hooks.' },
      { title: 'Choose a dry, stable spot', text: 'Store away from the bathroom, kitchen and direct sunlight. Humidity and heat can accelerate tarnish and soften adhesives.' },
      { title: 'Add humidity protection when needed', text: 'A small silica gel packet in a storage box helps in humid climates. Replace it when it stops absorbing, and never place it directly against the jewellery.' },
    ],
    tip: { title: 'Travel rule', text: 'Pack jewellery in a separate pouch inside your bag, not loose among other accessories. A small travel pouch keeps chains from catching on clothing or zips.' },
  },
  {
    id: 'finish',
    label: 'Polish & repair',
    kicker: 'RECOVERING THE FINISH',
    title: 'Gentle care, realistic expectations.',
    intro: 'Most dullness is surface build-up, not damage. Clean gently, polish with a soft cloth, and avoid aggressive methods that can wear plating or loosen stones. Imitation jewellery may tarnish with time — proper care slows the process.',
    steps: [
      { title: 'Clean with mild soap only if needed', text: 'For stubborn spots, use a soft cloth dampened with lukewarm water and a drop of mild soap. Work quickly, rinse the cloth rather than the piece, and dry immediately.' },
      { title: 'Polish with a soft cloth', text: 'Buff gently with a dry microfiber or jewellery cloth. Do not use abrasive polishes, toothpaste, baking soda or steel wool on plated surfaces.' },
      { title: 'Keep chemicals away', text: 'Avoid ultrasonic cleaners, steam, bleach, ammonia and harsh dip solutions. These can damage stones, glue and the base metal plating.' },
      { title: 'Check settings and clasps', text: 'Look for loose stones or worn clasps. Have repairs done by a jeweller who understands imitation or plated pieces; do not re-tip or re-plate at home.' },
    ],
    tip: { title: 'When to stop DIY', text: 'If a stone is loose, a clasp is bent, or the base metal is exposed, stop cleaning and seek professional repair. Early attention prevents further damage.' },
  },
];

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>(() => shopifyConfigured ? [] : loadProducts());
  const [newlyCraftedIds, setNewlyCraftedIds] = useState<string[]>(() => shopifyConfigured ? [] : loadNewlyCraftedIds(loadProducts()));
  const newlyCrafted = useMemo(
    () => shopifyConfigured ? [] : getNewlyCraftedProducts(products, newlyCraftedIds),
    [products, newlyCraftedIds, shopifyConfigured],
  );
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = loadCart();
    // A live storefront only understands Shopify variant ids; drop stale preview ids.
    return shopifyConfigured ? saved.filter((item) => item.productId.startsWith('gid://shopify/ProductVariant/')) : saved;
  });
  const [wishlist, setWishlist] = useState<string[]>(loadWishlist);
  useEffect(() => {
    if (shopifyConfigured) return;
    const valid = pruneNewlyCraftedIds(products);
    if (valid.length !== newlyCraftedIds.length) setNewlyCraftedIds(valid);
  }, [products, newlyCraftedIds, shopifyConfigured]);
  const [shopifyStatus, setShopifyStatus] = useState<'preview' | 'loading' | 'ready' | 'error'>(() => shopifyConfigured ? 'loading' : 'preview');
  const [shopifyError, setShopifyError] = useState('');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return sessionStorage.getItem('nayanakriti.admin.auth') === 'true';
    } catch {
      return false;
    }
  });
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(() => {
    if (customerAccountConfigured) {
      return hasCustomerAccountSession() ? { id: 'shopify-customer', email: '', name: 'Customer', createdAt: new Date().toISOString() } : null;
    }
    if (shopifyConfigured) {
      try {
        return sessionStorage.getItem('nayanakriti.customer.token') ? { id: 'shopify-customer', email: '', name: 'Customer', createdAt: new Date().toISOString() } : null;
      } catch {
        return null;
      }
    }
    return loadCustomer();
  });
  const [shopifyProfile, setShopifyProfile] = useState<ShopifyCustomerProfile | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [orderConfirmed, setOrderConfirmed] = useState<Order | null>(null);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | undefined>(undefined);
  const isCustomerCallback = location.pathname === '/account/callback';

  useEffect(() => {
    if (!shopifyConfigured) saveProducts(products);
  }, [products]);
  useEffect(() => saveCart(cart), [cart]);
  useEffect(() => saveWishlist(wishlist), [wishlist]);
  useEffect(() => {
    if (shopifyConfigured && shopifyStatus !== 'ready') return;
    setCart((items) => items.filter((item) => products.some((product) => product.id === item.productId || product.variants?.some((variant) => variant.id === item.productId))));
  }, [products, shopifyStatus]);

  useEffect(() => {
    if (!shopifyConfigured) return;
    let active = true;
    fetchShopifyProducts().then((shopifyProducts) => {
      if (!active) return;
      setProducts(shopifyProducts);
      setShopifyStatus('ready');
    }).catch((error: unknown) => {
      if (!active) return;
      setProducts([]);
      setShopifyError(error instanceof Error ? error.message : 'Could not load Shopify products.');
      setShopifyStatus('error');
    });
    return () => { active = false; };
  }, []);

  // Restore the real Shopify customer profile (name, email, orders) for a stored session.
  useEffect(() => {
    if (isCustomerCallback) return;
    let active = true;
    const applyProfile = (profile: ShopifyCustomerProfile | null) => {
      if (!active) return;
      setShopifyProfile(profile);
      setCurrentCustomer(profile
        ? { id: profile.id, email: profile.email, name: profile.name, createdAt: new Date().toISOString() }
        : null);
    };
    if (customerAccountConfigured) {
      if (hasCustomerAccountSession()) {
        fetchCustomerAccountProfile().then(applyProfile).catch(() => applyProfile(null));
      }
      return () => { active = false; };
    }
    if (shopifyConfigured) {
      const token = getCustomerAccessToken();
      if (token) {
        fetchShopifyCustomer(token).then(applyProfile).catch(() => applyProfile(null));
      }
      return () => { active = false; };
    }
    return () => { active = false; };
  }, [isCustomerCallback]);

  // If the shopper backs out of Shopify checkout, restore the bag from the snapshot.
  useEffect(() => {
    const snapshotKey = 'nayanakriti.checkout.snapshot';
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      try {
        const snapshot = sessionStorage.getItem(snapshotKey);
        if (snapshot) {
          const restored = JSON.parse(snapshot) as CartItem[];
          if (Array.isArray(restored)) setCart(restored);
        }
      } catch {}
      try { sessionStorage.removeItem(snapshotKey); } catch {}
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  const announce = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  };

  const addToCart = (product: Product, quantity = 1) => {
    const current = cart.find((item) => item.productId === product.id)?.quantity ?? 0;
    if (current >= product.inventory) {
      announce('That is the full available quantity for this piece.');
      return;
    }
    const nextQuantity = Math.min(current + quantity, product.inventory);
    setCart((items) => items.some((item) => item.productId === product.id)
      ? items.map((item) => item.productId === product.id ? { ...item, quantity: nextQuantity } : item)
      : [...items, { productId: product.id, quantity: nextQuantity }]);
    setCartOpen(true);
  };

  const updateCart = (productId: string, quantity: number) => {
    const product = products.find((item) => item.id === productId);
    setCart((items) => quantity < 1
      ? items.filter((item) => item.productId !== productId)
      : items.map((item) => item.productId === productId
        ? { ...item, quantity: Math.min(quantity, product?.inventory ?? quantity) }
        : item));
  };

  const toggleWishlist = (productId: string) => {
    setWishlist((ids) => ids.includes(productId) ? ids.filter((id) => id !== productId) : [...ids, productId]);
  };

  const saveProduct = (product: Product) => {
    if (shopifyConfigured) {
      announce(`Products are managed in Shopify Admin (${shopDomain}).`);
      return;
    }
    const exists = products.some((item) => item.id === product.id);
    setProducts((items) => items.some((item) => item.id === product.id)
      ? items.map((item) => item.id === product.id ? product : item)
      : [product, ...items]);
    if (!exists) setNewlyCraftedIds(addNewlyCraftedId(product.id));
    announce('Your catalogue has been updated on this device.');
  };

  const deleteProduct = (productId: string) => {
    if (shopifyConfigured) {
      announce(`Products are managed in Shopify Admin (${shopDomain}).`);
      return;
    }
    setProducts((items) => items.filter((item) => item.id !== productId));
    setNewlyCraftedIds((ids) => ids.filter((id) => id !== productId));
    forgetNewlyCraftedId(productId);
    setCart((items) => items.filter((item) => item.productId !== productId));
    setWishlist((ids) => ids.filter((id) => id !== productId));
    announce('Product removed from the preview catalogue.');
  };

  const adminPassword = import.meta.env.VITE_ADMIN_PASSWORD?.trim();

  const login = (password: string): boolean => {
    if (!adminPassword) {
      announce('Admin password is not configured. Set VITE_ADMIN_PASSWORD and rebuild the site.');
      return false;
    }
    if (password === adminPassword) {
      setIsAuthenticated(true);
      try { sessionStorage.setItem('nayanakriti.admin.auth', 'true'); } catch {}
      announce('Admin studio unlocked.');
      return true;
    }
    announce('Incorrect admin password.');
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
    try { sessionStorage.removeItem('nayanakriti.admin.auth'); } catch {}
    navigate('/');
    announce('Admin studio locked.');
  };

  const customerLogin = async (email: string, name: string, password: string) => {
    if (customerAccountConfigured) {
      // New customer accounts sign in on Shopify-hosted pages, then return via /account/callback.
      await beginShopifyCustomerLogin(email).catch((error: unknown) => {
        announce(error instanceof Error ? error.message : 'Could not start Shopify sign-in.');
      });
      return;
    }
    if (shopifyConfigured) {
      try {
        const token = await shopifyCustomerLogin(email, password);
        const profile = await fetchShopifyCustomer(token);
        setShopifyProfile(profile);
        setCurrentCustomer({ id: profile.id, email: profile.email, name: profile.name, createdAt: new Date().toISOString() });
        announce(`Welcome back, ${profile.name}.`);
      } catch (error) {
        announce(error instanceof Error ? error.message : 'Could not sign in.');
      }
      return;
    }
    const customer: Customer = {
      id: `customer-${Date.now()}`,
      email: email.toLowerCase().trim(),
      name: name.trim(),
      createdAt: new Date().toISOString(),
    };
    setCurrentCustomer(customer);
    saveCustomer(customer);
    announce(`Welcome back, ${customer.name}.`);
  };

  const customerSignup = async (email: string, name: string, password: string) => {
    if (customerAccountConfigured) {
      await beginShopifyCustomerLogin(email).catch((error: unknown) => {
        announce(error instanceof Error ? error.message : 'Could not start Shopify sign-up.');
      });
      return;
    }
    if (shopifyConfigured) {
      try {
        const [firstName, ...rest] = name.trim().split(/\s+/);
        await shopifyCustomerSignup(email, password, firstName, rest.join(' '));
        const token = await shopifyCustomerLogin(email, password);
        const profile = await fetchShopifyCustomer(token);
        setShopifyProfile(profile);
        setCurrentCustomer({ id: profile.id, email: profile.email, name: profile.name, createdAt: new Date().toISOString() });
        announce(`Account created for ${profile.name}.`);
      } catch (error) {
        announce(error instanceof Error ? error.message : 'Could not create account.');
      }
      return;
    }
    // Preview mode: just create a local customer record
    const customer: Customer = {
      id: `customer-${Date.now()}`,
      email: email.toLowerCase().trim(),
      name: name.trim(),
      createdAt: new Date().toISOString(),
    };
    setCurrentCustomer(customer);
    saveCustomer(customer);
    announce(`Preview account created for ${customer.name}.`);
  };

  const customerRecover = async (email: string) => {
    if (customerAccountConfigured) {
      // New customer accounts recover passwords on Shopify-hosted pages.
      window.location.assign(shopifyHostedAccountUrl('/login'));
      return;
    }
    if (shopifyConfigured) {
      await shopifyCustomerRecover(email.trim().toLowerCase());
      return;
    }
    throw new Error('Password recovery is only available once Shopify is connected.');
  };

  const customerLogout = async () => {
    if (shopifyConfigured || customerAccountConfigured) {
      await shopifyCustomerLogout();
    } else {
      clearCustomer();
    }
    setShopifyProfile(null);
    setCurrentCustomer(null);
    announce('You are signed out.');
  };

  const isAdmin = location.pathname.startsWith('/admin');
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (shopifyConfigured) {
      if (shopifyStatus !== 'ready') {
        announce('Shopify catalogue is not loaded yet. Please try again in a moment.');
        return;
      }
      setCheckoutLoading(true);
      try {
        const checkoutUrl = await createShopifyCheckout(
          cart.map((item) => ({
            merchandiseId: item.productId,
            quantity: item.quantity,
          })),
          getCustomerAccessToken(),
        );
        // Snapshot the bag so backing out of checkout restores it (see pageshow handler).
        try { sessionStorage.setItem('nayanakriti.checkout.snapshot', JSON.stringify(cart)); } catch {}
        setCart([]);
        setCartOpen(false);
        window.location.assign(checkoutUrl);
      } catch (error) {
        announce(error instanceof Error ? error.message : 'Could not start Shopify checkout.');
      } finally {
        setCheckoutLoading(false);
      }
      return;
    }
    const order = createOrderFromCart(currentCustomer, cart, products);
    if (order) {
      setProducts(reduceProductInventory(products, cart));
      setCart([]);
      setCartOpen(false);
      setOrderConfirmed(order);
      announce(`Preview order ${order.id} placed.`);
    } else {
      announce('Your bag is empty.');
    }
  };

  const isPolicy = ['/privacy', '/terms', '/shipping-returns'].includes(location.pathname);
  const sharedProps = { products, newlyCrafted, cart, wishlist, addToCart, updateCart, toggleWishlist, setProducts, saveProduct, deleteProduct, login, logout, isAuthenticated, currentCustomer, customerLogin, customerSignup, customerLogout, customerRecover, announce };

  return (
    <>
      {isCustomerCallback ? (
        <CustomerCallbackPage onDone={(profile) => {
          setShopifyProfile(profile);
          setCurrentCustomer({ id: profile.id, email: profile.email, name: profile.name, createdAt: new Date().toISOString() });
          navigate('/', { replace: true });
          announce(`Welcome, ${profile.name}.`);
        }} />
      ) : isAdmin ? (
        isAuthenticated ? (
          <AdminPage {...sharedProps} shopifyStatus={shopifyStatus} onBack={() => navigate('/')} announce={announce} logout={logout} loadOrders={loadOrders} updateOrderStatus={updateOrderStatus} />
        ) : (
          <LoginPage onLogin={login} onBack={() => navigate('/')} />
        )
      ) : isPolicy ? (
        <PolicyPage path={location.pathname} live={shopifyStatus === 'ready'} />
      ) : (
        <Storefront {...sharedProps} shopifyStatus={shopifyStatus} shopifyError={shopifyError} shopifyProfile={shopifyProfile} openCart={() => setCartOpen(true)} openProduct={setSelectedProduct} />
      )}
      {cartOpen && !isCustomerCallback && <CartDrawer products={products} cart={cart} updateCart={updateCart} checkoutMode={shopifyConfigured ? (shopifyStatus === 'ready' ? 'shopify' : 'unavailable') : 'preview'} checkoutLoading={checkoutLoading} onCheckout={handleCheckout} onClose={() => setCartOpen(false)} currentCustomer={currentCustomer} customerLogout={customerLogout} />}
      {selectedProduct && (
        <ProductDialog
          product={selectedProduct}
          isWishlisted={wishlist.includes(selectedProduct.id)}
          onClose={() => setSelectedProduct(null)}
          onAdd={(variantProduct, quantity) => { addToCart(variantProduct, quantity); setSelectedProduct(null); }}
          onWishlist={() => toggleWishlist(selectedProduct.id)}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
      {orderConfirmed && (
        <div className="modal-backdrop" role="presentation" onClick={() => setOrderConfirmed(null)}><section className="product-dialog" role="dialog" aria-modal="true" aria-label="Order confirmed" onClick={(event) => event.stopPropagation()}><div className="dialog-info"><Check size={32} /><h2>Order confirmed</h2><p>Your order #{orderConfirmed.id.replace('order-', '')} has been placed.</p><p>Thank you for being part of the first Nayanakriti edit.</p><div className="dialog-actions"><button className="button button-dark" type="button" onClick={() => setOrderConfirmed(null)}>Continue shopping <ArrowRight size={15} /></button></div></div></section></div>
      )}
    </>
  );
}

type SharedProps = {
  products: Product[];
  newlyCrafted: Product[];
  cart: CartItem[];
  wishlist: string[];
  announce: (message: string) => void;
  addToCart: (product: Product, quantity?: number) => void;
  updateCart: (productId: string, quantity: number) => void;
  toggleWishlist: (productId: string) => void;
  setProducts: (products: Product[]) => void;
  saveProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  login: (password: string) => boolean;
  logout: () => void;
  isAuthenticated: boolean;
  currentCustomer: Customer | null;
  customerLogin: (email: string, name: string, password: string) => void;
  customerSignup: (email: string, name: string, password: string) => void;
  customerLogout: () => void;
  customerRecover: (email: string) => Promise<void>;
};

function Storefront({ products, newlyCrafted, cart, wishlist, addToCart, toggleWishlist, shopifyStatus, shopifyError, shopifyProfile, openCart, openProduct, currentCustomer, customerLogin, customerSignup, customerLogout, customerRecover, announce }: SharedProps & {
  shopifyStatus: 'preview' | 'loading' | 'ready' | 'error';
  shopifyError: string;
  shopifyProfile: ShopifyCustomerProfile | null;
  openCart: () => void;
  openProduct: (product: Product) => void;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All pieces');
  const [sortBy, setSortBy] = useState('featured');
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [tierFilter, setTierFilter] = useState<PriceTierFilter>('all');
  const [comingSoon, setComingSoon] = useState<ComingSoonCollection | null>(null);
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const live = shopifyStatus === 'ready';
  const published = products.filter((product) => product.published);
  const availableCategories = Array.from(new Set(['All pieces', ...categories.slice(1), ...published.map((product) => product.category)]));
  const premiumCount = published.filter((product) => tierOf(product) === 'premium').length;
  const affordableCount = published.filter((product) => tierOf(product) === 'affordable').length;
  const visibleProducts = useMemo(() => {
    const filtered = published.filter((product) => {
      const matchesCategory = category === 'All pieces' || product.category === category;
      const matchesQuery = `${product.name} ${product.category} ${product.material}`.toLowerCase().includes(query.toLowerCase());
      const matchesWishlist = !wishlistOnly || wishlist.includes(product.id);
      const matchesTier = tierFilter === 'all' || tierOf(product) === tierFilter;
      return matchesCategory && matchesQuery && matchesWishlist && matchesTier;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return Number(b.featured) - Number(a.featured);
    });
  }, [published, category, query, sortBy, wishlistOnly, wishlist, tierFilter]);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const scrollToShop = () => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
  const clearFilters = () => { setQuery(''); setCategory('All pieces'); setWishlistOnly(false); setTierFilter('all'); };
  const joinWaitlist = (email: string, collectionName: string) => {
    try {
      const key = 'nayanakriti.waitlist.v1';
      const raw = localStorage.getItem(key);
      const list = raw ? (JSON.parse(raw) as string[]) : [];
      if (Array.isArray(list) && !list.includes(email)) {
        list.push(email);
        localStorage.setItem(key, JSON.stringify(list));
      }
    } catch {}
    setComingSoon(null);
    announce(`You're on the list for ${collectionName}.`);
  };

  return (
    <div className="store-page">
      <div className="announcement"><span>THE FIRST EDITION</span><i /> {live ? 'Now open · Secure checkout by Shopify' : 'Thoughtful adornment, arriving soon'} <i /><span>MADE TO BE KEPT</span></div>
      <header className="site-header">
        <Link className="wordmark" to="/" aria-label="Nayanakriti home"><span>Nayanakriti</span><small>EVERY DESIGN HAS A STORY</small></Link>
        <nav className="main-nav" aria-label="Main navigation"><a href="#shop">Shop all</a><a href="#collections">Collections</a><a href="#newly-crafted">Newly</a><a href="#care">Care</a><a href="#story">Our story</a></nav>
        <div className="header-actions">
          <button className="icon-button" type="button" aria-label="Search products" onClick={() => setSearchOpen((open) => !open)}><Search size={19} /></button>
          {currentCustomer ? (
            <button className="icon-button" type="button" aria-label={`Account for ${currentCustomer.name}`} onClick={() => setAccountDialogOpen(true)}><User size={19} /><span className="tiny-count">{currentCustomer.name.trim().charAt(0).toUpperCase() || 'N'}</span></button>
          ) : (
            <button className="icon-button" type="button" aria-label="Sign in" onClick={() => setCustomerDialogOpen(true)}><User size={19} /></button>
          )}
          <button className={`icon-button wishlist-nav ${wishlistOnly ? 'is-active' : ''}`} type="button" aria-label="Show wishlist" onClick={() => { setWishlistOnly((value) => !value); scrollToShop(); }}><Heart size={19} /><span className="tiny-count">{wishlist.length}</span></button>
          <button className="icon-button bag-button" type="button" aria-label={`Open bag, ${cartCount} items`} onClick={openCart}><ShoppingBag size={19} /><span className="tiny-count">{cartCount}</span></button>
        </div>
      </header>
      {searchOpen && (
        <div className="search-strip"><Search size={18} /><input autoFocus aria-label="Search jewellery" placeholder="Search jewellery, collections, materials..." value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button className="icon-button" type="button" aria-label="Clear search" onClick={() => setQuery('')}><X size={17} /></button>}<button className="search-close" type="button" onClick={() => setSearchOpen(false)}>Close</button></div>
      )}

      <main>
        <section className="hero-section">
          <div className="hero-copy"><p className="eyebrow"><span className="eyebrow-line" /> THE OPENING COLLECTION · 2027</p><h1>Jewellery for<br />your <em>own</em> kind<br />of occasion.</h1><p className="hero-description">A little heirloom feeling, a little everyday ease. Meet thoughtful pieces made to become part of your story.</p><div className="hero-actions"><button className="button button-dark" type="button" onClick={scrollToShop}>Explore the edit <ArrowRight size={16} /></button><a className="text-link" href="#story">The Nayanakriti story <ArrowDownRight size={15} /></a></div><div className="hero-footnote"><span>IMAGINED IN INDIA<br /><b>WORN YOUR WAY</b></span></div></div>
          <div className="hero-art-wrap"><div className="hero-art-frame"><img src="/Logo/logo_1.jpeg" alt="Nayanakriti's gold eye and jewellery brand emblem" /><span className="frame-number">01 / THE BEGINNING</span></div><span className="hero-side-label">BEAUTY · TRADITION · ELEGANCE</span><div className="hero-seal" aria-hidden="true"><svg viewBox="0 0 140 140"><defs><path id="nayaSealPath" d="M70,70 m-52,0 a52,52 0 1,1 104,0 a52,52 0 1,1 -104,0" /></defs><text><textPath href="#nayaSealPath">NAYANAKRITI · HANDLED IN INDIA · </textPath></text><path d="M70 49 L83 70 L70 91 L57 70 Z" /></svg></div></div>
        </section>

        <div className="ticker" aria-hidden="true"><div className="ticker-track">{Array.from({ length: 2 }).map((_, copy) => <div className="ticker-group" key={copy}>{['Premium pieces', 'Affordable everyday pieces', 'Newly Crafted', 'Crafted for Her', 'Crafted for Him', 'Crafted in pairs', 'Bridal Crafts', 'Care & Craft'].map((item) => <span key={`${copy}-${item}`}>{item}<i /></span>)}</div>)}</div></div>

        <section className="category-section section-pad" id="collections">
          <div className="section-heading"><div><p className="eyebrow">A PLACE FOR EVERY MOOD</p><h2>Find your <em>feeling.</em></h2></div><a className="text-link" href="#shop">All collections <ArrowRight size={15} /></a></div>
          <div className="category-grid">
            {[
              { name: 'Earrings', note: 'Little statements', art: 'category-earrings', category: 'Earrings' },
              { name: 'Necklaces', note: 'Close to the heart', art: 'category-necklaces', category: 'Necklaces' },
              { name: 'Sets', note: 'A story in full', art: 'category-sets', category: 'Sets' },
              { name: 'Bangles', note: 'Made to move', art: 'category-bangles', category: 'Bangles' },
            ].map((item, index) => (
              <button className="category-tile" type="button" key={item.name} onClick={() => { setCategory(item.category); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>
                <span className={`category-art ${item.art}`}><span className="category-number">0{index + 1}</span><Gem size={25} strokeWidth={1.2} /><i /></span><span className="category-label"><b>{item.name}</b><small>{item.note}</small><ArrowRight size={14} /></span>
              </button>
            ))}
          </div>
          <div className="price-band">
            <div className="section-heading price-band-heading"><div><p className="eyebrow">TWO WAYS TO WEAR IT</p><h2>Choose your <em>register.</em></h2></div><p className="muted-copy">Premium pieces are made for presence; affordable pieces are made for every day. Both live under the same standards.</p></div>
            <div className="price-grid">
              <button className="price-card premium" type="button" onClick={() => { setTierFilter('premium'); scrollToShop(); }}>
                <span className="price-card-top"><span className="price-kicker"><Sparkles size={13} /> PREMIUM</span><span className="price-arrow"><ArrowRight size={16} /></span></span>
                <b>Premium pieces</b>
                <p>Heirloom silhouettes and statement finishes, priced for the occasions that deserve a little more.</p>
                <span className="price-card-foot">{premiumCount} {premiumCount === 1 ? 'piece' : 'pieces'} in the opening edit</span>
              </button>
              <button className="price-card affordable" type="button" onClick={() => { setTierFilter('affordable'); scrollToShop(); }}>
                <span className="price-card-top"><span className="price-kicker"><Gem size={13} /> AFFORDABLE</span><span className="price-arrow"><ArrowRight size={16} /></span></span>
                <b>Everyday pieces</b>
                <p>Easy-to-wear staples and thoughtful accents for the moments in between — polished, practical and always made to be kept.</p>
                <span className="price-card-foot">{affordableCount} {affordableCount === 1 ? 'piece' : 'pieces'} in the opening edit</span>
              </button>
            </div>
          </div>
        </section>

        <section className="product-section section-pad" id="shop">
          <div className="section-heading product-heading"><div><p className="eyebrow">THE FIRST EDITION</p><h2>New, with <em>meaning.</em></h2></div><p className="muted-copy">A small opening edit — every collection has Premium and Affordable / Everyday options.</p></div>
          <div className="shop-toolbar"><div className="tier-tabs" role="group" aria-label="Filter by price tier"><button type="button" aria-pressed={tierFilter === 'all'} className={tierFilter === 'all' ? 'selected' : ''} onClick={() => setTierFilter('all')}>All <span>{published.length}</span></button><button type="button" aria-pressed={tierFilter === 'premium'} className={tierFilter === 'premium' ? 'selected' : ''} onClick={() => setTierFilter('premium')}>Premium <span>{premiumCount}</span></button><button type="button" aria-pressed={tierFilter === 'affordable'} className={tierFilter === 'affordable' ? 'selected' : ''} onClick={() => setTierFilter('affordable')}>Affordable / Everyday <span>{affordableCount}</span></button></div><div className="shop-controls"><button className={`filter-button ${wishlistOnly ? 'selected' : ''}`} type="button" onClick={() => setWishlistOnly((value) => !value)}><Heart size={15} /> Saved <span>{wishlist.length}</span></button><label className="sort-select"><span>Sort</span><select aria-label="Sort products" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name</option></select><ChevronDown size={14} /></label></div></div>
          <div className="shop-subtoolbar"><div className="category-tabs" role="tablist" aria-label="Filter by collection">{availableCategories.map((item) => <button key={item} type="button" role="tab" aria-selected={category === item} className={category === item ? 'selected' : ''} onClick={() => { setCategory(item); setWishlistOnly(false); }}>{item}</button>)}</div><p className="tier-note">{tierFilter === 'all' ? 'All pieces' : tierFilter === 'premium' ? 'Premium: heirloom silhouettes' : 'Affordable / Everyday: everyday staples'}</p></div>
          {(query || wishlistOnly || tierFilter !== 'all') && <div className="filter-summary">{wishlistOnly ? 'Showing your saved pieces' : `Results for “${query || (tierFilter === 'premium' ? 'premium pieces' : 'affordable pieces')}”`}<button type="button" onClick={clearFilters}>Clear <X size={13} /></button></div>}
          {shopifyStatus === 'loading' && <p className="shopify-status" role="status">Loading products from Shopify...</p>}
          {shopifyStatus === 'error' && <p className="shopify-status error" role="alert">Shopify catalogue could not be loaded. {shopifyError}</p>}
          <div className="product-grid">{visibleProducts.map((product, index) => <ProductCard key={product.id} product={product} index={index} isWishlisted={wishlist.includes(product.id)} onWishlist={() => toggleWishlist(product.id)} onOpen={() => openProduct(product)} onAdd={() => addToCart(product)} />)}</div>
          {visibleProducts.length === 0 && shopifyStatus !== 'loading' && shopifyStatus !== 'error' && <div className="empty-results"><Gem size={24} /><h3>No pieces found just yet.</h3><p>Try a different search, collection or price tier.</p><button className="button button-outline" type="button" onClick={clearFilters}>Clear filters</button></div>}
          <div className="product-footnote"><span>{visibleProducts.length} {shopifyStatus === 'ready' ? 'Shopify products shown' : 'pieces in this preview'}</span><span>{shopifyStatus === 'ready' ? 'Live catalogue · Checkout by Shopify' : 'All prices and stock are sample data'}</span></div>
        </section>

<section className="soon-section section-pad" id="coming-soon">
          <div className="section-heading"><div><p className="eyebrow">NOW AND NEXT</p><h2>The first <em>edit.</em></h2></div><span className="soon-note">Crafted for Her is available now; the rest follow later <ArrowRight size={14} /></span></div>
          <div className="soon-grid">
            {comingSoonCollections.map((collection) => {
              const Icon = collection.icon === 'men' ? Users : collection.icon === 'couple' ? Heart : collection.icon === 'her' ? Sparkles : Gem;
              return (
                <button className={`soon-card ${collection.status === 'launched' ? 'is-launched' : ''}`} type="button" key={collection.id} onClick={() => setComingSoon(collection)}>
                  <span className={`soon-art ${collection.art}`}><Icon size={30} strokeWidth={1.1} /><i /></span>
                  <span className="soon-label"><b>{collection.name}</b><small>{collection.note}</small><ArrowRight size={15} /></span>
                  <span className={`soon-badge ${collection.status === 'launched' ? 'launched' : ''}`}>{collection.status === 'launched' ? 'Available now' : 'Coming soon'}</span>
                </button>
              );
            })}
          </div>
        </section>


        <section className="newly-section section-pad" id="newly-crafted">
          <div className="section-heading"><div><p className="eyebrow">JUST ADDED</p><h2>Newly <em>Crafted.</em></h2></div><span className="soon-note">The latest additions across every collection</span></div>
          {newlyCrafted.length > 0 ? (
            <div className="newly-grid">
              {newlyCrafted.map((product, index) => <ProductCard key={product.id} product={product} index={index} isWishlisted={wishlist.includes(product.id)} onWishlist={() => toggleWishlist(product.id)} onOpen={() => openProduct(product)} onAdd={() => addToCart(product)} />)}
            </div>
          ) : <div className="newly-empty"><Sparkles size={22} /><p>New designs will appear here as they are added.</p></div>}
          <div className="newly-footnote"><span>{newlyCrafted.length} of the latest additions</span><span>Only the newest {NEWLY_CRAFTED_LIMIT} are shown here; every piece remains in its collection.</span></div>
        </section>

        <section className="editorial-section"><div className="editorial-intro"><p className="eyebrow">THE STORY, IN MOTION</p><h2>Made for the<br /><em>moments between.</em></h2><p>From the first getting-ready song to the last goodbye, these are the details that make a day yours.</p><a className="button button-light" href="#shop">Shop the story <ArrowRight size={16} /></a></div><div className="reel-grid">{[{ title: 'The finishing touch', type: 'A short film is on its way', art: 'reel-one' }, { title: 'In the details', type: 'A close-up is on its way', art: 'reel-two' }, { title: 'A little movement', type: 'A reel is on its way', art: 'reel-three' }].map((item) => <div className={`reel-card ${item.art}`} key={item.title}><div className="reel-icon"><Play size={16} fill="currentColor" /></div><div className="reel-caption"><span>{item.type}</span><b>{item.title}</b></div></div>)}</div><span className="editorial-watermark">N</span></section>

        <section className="story-section section-pad" id="story"><div className="story-mark"><img src="/Logo/logo_1.jpeg" alt="Nayanakriti logo artwork" /></div><div className="story-copy"><p className="eyebrow">A NOTE FROM THE STUDIO</p><h2>Every design<br />has a <em>story.</em></h2><p>Nayanakriti begins with a simple thought: the pieces we choose should feel like us. Rooted in the beauty of Indian adornment and made for the way we live now, our first collection is taking shape one detail at a time.</p>{live ? <p>Our first edition is now open. Every piece is checked by hand before it leaves the studio, and checkout is handled securely by Shopify.</p> : <p>We are preparing our opening edit for 2027. Until then, this is a little glimpse of what is to come.</p>}<a className="text-link" href="#shop">Discover the first edit <ArrowRight size={15} /></a></div></section>

        <section className="care-section" id="care">
          <div className="care-inner section-pad">
            <div className="care-heading"><div><p className="eyebrow">THE CARE SESSION</p><h2>Keep it <em>shining.</em></h2><p>Imitation jewellery is made to be worn often. A simple routine of wiping, storing and gentle polishing protects the finish and keeps the shine going.</p></div><span className="care-badge"><ShieldCheck size={15} /> Care &amp; Craft</span></div>
            <CareSession />
            <p className="care-disclaimer"><LockKeyhole size={13} /> Imitation jewellery may tarnish over time. These habits slow wear and help retain the finish, but they cannot stop natural ageing.</p>
          </div>
        </section>

        <section className="studio-note"><Sparkles size={17} /><span>A new chapter in adornment is nearly here.</span><a href="#shop">Stay close <ArrowRight size={14} /></a></section>
      </main>
      <Footer live={live} />
      {customerDialogOpen && <CustomerDialog onLogin={(email, name, password) => { customerLogin(email, name, password); setCustomerDialogOpen(false); }} onSignup={(email, name, password) => { customerSignup(email, name, password); setCustomerDialogOpen(false); }} onRecover={customerRecover} onClose={() => setCustomerDialogOpen(false)} />}
      {accountDialogOpen && currentCustomer && <CustomerAccountDialog customer={currentCustomer} profile={shopifyProfile} onClose={() => setAccountDialogOpen(false)} onLogout={() => { customerLogout(); setAccountDialogOpen(false); }} />}
      {comingSoon && <ComingSoonDialog collection={comingSoon} onClose={() => setComingSoon(null)} onJoin={(email) => joinWaitlist(email, comingSoon.name)} onShop={() => { setComingSoon(null); setCategory('All pieces'); setTierFilter('all'); scrollToShop(); }} />}
    </div>
  );
}

function CareSession() {
  const [activeId, setActiveId] = useState(careTopics[0].id);
  const active = careTopics.find((topic) => topic.id === activeId) ?? careTopics[0];
  return (
    <div className="care-layout">
      <div className="care-tabs" role="tablist" aria-label="Jewellery care topics">
        {careTopics.map((topic, index) => (
          <button
            key={topic.id}
            type="button"
            role="tab"
            id={`care-tab-${topic.id}`}
            aria-selected={active.id === topic.id}
            aria-controls="care-panel"
            tabIndex={active.id === topic.id ? 0 : -1}
            className={active.id === topic.id ? 'selected' : ''}
            onClick={() => setActiveId(topic.id)}
          >
            <span>0{index + 1}</span>{topic.label}
          </button>
        ))}
      </div>
      <div className="care-panel" id="care-panel" role="tabpanel" aria-labelledby={`care-tab-${active.id}`} key={active.id}>
        <p className="care-kicker">{active.kicker}</p>
        <h3>{active.title}</h3>
        <p className="care-intro">{active.intro}</p>
        <ol className="care-steps">
          {active.steps.map((step, index) => (
            <li key={step.title}>
              <span>0{index + 1}</span>
              <div><b>{step.title}</b><p>{step.text}</p></div>
            </li>
          ))}
        </ol>
        <div className="care-tip"><Sparkles size={15} /><div><b>{active.tip.title}</b><p>{active.tip.text}</p></div></div>
      </div>
    </div>
  );
}

function ComingSoonDialog({ collection, onClose, onJoin, onShop }: { collection: ComingSoonCollection; onClose: () => void; onJoin: (email: string) => void; onShop: () => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const Icon = collection.icon === 'men' ? Users : collection.icon === 'couple' ? Heart : collection.icon === 'her' ? Sparkles : Gem;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!value.includes('@') || !value.includes('.')) {
      setError('Please enter a valid email address.');
      return;
    }
    onJoin(value);
  };
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section className="product-dialog coming-soon-dialog" role="dialog" aria-modal="true" aria-label={collection.name} onClick={(event) => event.stopPropagation()}>
        <button className="icon-button dialog-close" type="button" aria-label="Close" onClick={onClose}><X size={20} /></button>
        <div className={`coming-soon-art ${collection.art}`}><Icon size={44} strokeWidth={1.1} /><Sparkles className="coming-soon-sparkle" size={20} /></div>
        <div className="coming-soon-info">
          <p className="eyebrow">{collection.status === 'launched' ? 'Available now' : 'Coming soon'}</p><h2>{collection.name}</h2>
          <p className="dialog-description">{collection.description}</p>
          <div className="coming-soon-meta">
            {collection.status === 'launched'
              ? <><span><ShieldCheck size={13} /> Available now</span><span><Gem size={13} /> The first collection</span></>
              : <><span><LockKeyhole size={13} /> Early access</span><span><Mail size={13} /> First to know</span></>}
          </div>
          {collection.status === 'launched' ? (
            <>
              <p className="dialog-description">The opening women's edit is available now. Explore the pieces and start your bag.</p>
              <div className="dialog-actions"><button className="button button-outline" type="button" onClick={onClose}>Not now</button><button className="button button-dark" type="button" onClick={onShop}>Shop Crafted for Her <ArrowRight size={15} /></button></div>
            </>
          ) : (
            <form onSubmit={submit}>
              <label className="form-field">Email address<input type="email" required value={email} onChange={(event) => { setEmail(event.target.value); setError(''); }} placeholder="you@example.com" /></label>
              {error && <p className="dialog-description" style={{ color: '#b91c1c', margin: '0' }}>{error}</p>}
              <div className="dialog-actions"><button className="button button-outline" type="button" onClick={onClose}>Not now</button><button className="button button-dark" type="submit">Join the list <ArrowRight size={15} /></button></div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

function ProductCard({ product, index, isWishlisted, onWishlist, onOpen, onAdd }: {
  product: Product;
  index: number;
  isWishlisted: boolean;
  onWishlist: () => void;
  onOpen: () => void;
  onAdd: () => void;
}) {
  const discount = product.compareAt > product.price ? Math.round((1 - product.price / product.compareAt) * 100) : 0;
  return (
    <article className="product-card" style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}>
      <div className="product-media" onClick={onOpen} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onOpen(); }} aria-label={`View ${product.name}`}>
        <MediaPlaceholder product={product} />{discount > 0 && <span className="sale-tag">-{discount}%</span>}{product.inventory === 0 && <span className="sold-out-tag">SOLD OUT</span>}
        <span className="media-kind">{product.mediaType === 'reel' ? <Play size={10} /> : product.mediaType === 'video' ? <Video size={10} /> : <ImagePlus size={10} />}{product.mediaType} preview</span>
        <button className={`heart-button ${isWishlisted ? 'active' : ''}`} type="button" aria-label={isWishlisted ? `Remove ${product.name} from saved pieces` : `Save ${product.name}`} onClick={(event) => { event.stopPropagation(); onWishlist(); }}><Heart size={17} fill={isWishlisted ? 'currentColor' : 'none'} /></button>
        <button className="quick-add" type="button" disabled={product.inventory === 0} onClick={(event) => { event.stopPropagation(); onAdd(); }}>{product.inventory === 0 ? 'Unavailable' : 'Add to bag'} <Plus size={14} /></button>
      </div>
      <div className="product-meta"><div><p className="product-category">{product.category}</p><span className={`tier-chip ${tierOf(product)}`}>{tierOf(product) === 'premium' ? 'Premium' : 'Affordable'}</span><button type="button" className="product-name" onClick={onOpen}>{product.name}</button></div><div className="price-stack"><b>{formatPrice(product.price, product.currencyCode)}</b>{product.compareAt > product.price && <del>{formatPrice(product.compareAt, product.currencyCode)}</del>}</div></div><p className="stock-line">{product.inventory > 0 ? product.source === 'shopify' ? 'Available' : `${product.inventory} in this preview` : 'Currently unavailable'}</p>
    </article>
  );
}

function MediaPlaceholder({ product, compact = false }: { product: Product; compact?: boolean }) {
  if (product.mediaType !== 'photo' && product.mediaUrl) return <video className="media-video" src={product.mediaUrl} muted loop playsInline controls={compact} />;
  if (product.imageUrl) return <img className="media-image" src={product.imageUrl} alt={product.name} loading="lazy" />;
  return <div className={`jewel-art art-${product.art} ${compact ? 'compact' : ''}`}><div className="art-orbit orbit-a" /><div className="art-orbit orbit-b" /><div className="art-piece"><Gem size={compact ? 34 : 50} strokeWidth={1} /><Sparkles className="art-sparkle" size={17} /></div><span className="placeholder-caption">PRODUCT {product.mediaType.toUpperCase()} PLACEHOLDER</span></div>;
}

function ProductDialog({ product, isWishlisted, onClose, onAdd, onWishlist }: {
  product: Product;
  isWishlisted: boolean;
  onClose: () => void;
  onAdd: (product: Product, quantity: number) => void;
  onWishlist: () => void;
}) {
  const variants = product.variants ?? [];
  const options = product.options ?? [];
  const defaultVariant = variants.find((variant) => variant.id === product.id) ?? variants[0];
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const option of options) {
      const value = defaultVariant?.selectedOptions.find((item) => item.name === option.name)?.value ?? option.values[0];
      if (value) initial[option.name] = value;
    }
    return initial;
  });
  const [quantity, setQuantity] = useState(1);

  const selectedVariant = variants.length === 0
    ? null
    : variants.find((variant) => variant.selectedOptions.every((option) => selectedOptions[option.name] === option.value)) ?? defaultVariant ?? null;
  const effectivePrice = selectedVariant?.price ?? product.price;
  const effectiveCompareAt = selectedVariant?.compareAt ?? product.compareAt;
  const effectiveInventory = selectedVariant ? selectedVariant.inventory : product.inventory;
  const purchasable = effectiveInventory > 0 && (selectedVariant ? selectedVariant.availableForSale : true);

  const variantProduct: Product = selectedVariant ? {
    ...product,
    id: selectedVariant.id,
    price: selectedVariant.price,
    compareAt: selectedVariant.compareAt,
    currencyCode: selectedVariant.currencyCode,
    inventory: selectedVariant.inventory,
  } : product;

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}><section className="product-dialog" role="dialog" aria-modal="true" aria-label={product.name} onClick={(event) => event.stopPropagation()}>
      <button className="icon-button dialog-close" type="button" aria-label="Close product details" onClick={onClose}><X size={20} /></button><div className="dialog-media"><MediaPlaceholder product={product} /></div>
      <div className="dialog-info"><p className="eyebrow">{product.category} · {tierOf(product) === 'premium' ? 'PREMIUM' : 'AFFORDABLE'} · {product.source === 'shopify' ? 'SHOPIFY' : 'OPENING EDIT'}</p><h2>{product.name}</h2><div className="dialog-price"><b>{formatPrice(effectivePrice, product.currencyCode)}</b>{effectiveCompareAt > effectivePrice && <del>{formatPrice(effectiveCompareAt, product.currencyCode)}</del>}</div><p className="dialog-description">{product.description}</p><p className="detail-label">DETAILS</p><p className="detail-value">{product.material}</p>
      {options.map((option) => (
        <div className="variant-picker" key={option.name}>
          <p className="detail-label">{option.name.toUpperCase()}: {selectedOptions[option.name]}</p>
          <div className="variant-options">
            {option.values.map((value) => (
              <button
                key={value}
                type="button"
                className={selectedOptions[option.name] === value ? 'selected' : ''}
                aria-pressed={selectedOptions[option.name] === value}
                onClick={() => setSelectedOptions((current) => ({ ...current, [option.name]: value }))}
              >{value}</button>
            ))}
          </div>
        </div>
      ))}
      {product.source !== 'shopify' && <p className="detail-value">Preview stock: {product.inventory} pieces</p>}
      <div className="quantity-row">
        <span className="detail-label">QUANTITY</span>
        <div className="quantity-control">
          <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))} disabled={quantity <= 1}><Minus size={13} /></button>
          <span>{quantity}</span>
          <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => Math.min(Math.max(effectiveInventory, 1), value + 1))} disabled={quantity >= effectiveInventory}><Plus size={13} /></button>
        </div>
        {product.source === 'shopify' && <span className="stock-note">{effectiveInventory > 0 ? 'Available' : 'Currently unavailable'}</span>}
      </div>
      <div className="dialog-actions"><button className="button button-dark" type="button" disabled={!purchasable} onClick={() => onAdd(variantProduct, quantity)}>{purchasable ? 'Add to bag' : 'Sold out'} <ShoppingBag size={16} /></button><button className={`icon-button save-detail ${isWishlisted ? 'active' : ''}`} type="button" aria-label={isWishlisted ? 'Remove from saved pieces' : 'Save piece'} onClick={onWishlist}><Heart size={19} fill={isWishlisted ? 'currentColor' : 'none'} /></button></div><p className="preview-note"><ShieldAlert size={14} /> {product.source === 'shopify' ? 'Checkout and payment are securely handled by Shopify.' : 'Sample product details. Checkout is not enabled in this preview.'}</p></div>
    </section></div>
  );
}

function CartDrawer({ products, cart, updateCart, checkoutMode, checkoutLoading, onCheckout, onClose, currentCustomer, customerLogout }: {
  products: Product[];
  cart: CartItem[];
  updateCart: (productId: string, quantity: number) => void;
  checkoutMode: 'shopify' | 'preview' | 'unavailable';
  checkoutLoading: boolean;
  onCheckout: () => void;
  onClose: () => void;
  currentCustomer: Customer | null;
  customerLogout: () => void;
}) {
  const items = cart.map((item) => {
    const product = products.find((candidate) => candidate.id === item.productId)
      ?? products.find((candidate) => candidate.variants?.some((variant) => variant.id === item.productId));
    const variant = product?.variants?.find((candidate) => candidate.id === item.productId);
    return {
      ...item,
      product: product ? { ...product, price: variant?.price ?? product.price, inventory: variant?.inventory ?? product.inventory } : undefined,
    };
  }).filter((item): item is CartItem & { product: Product } => Boolean(item.product));
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  return (
    <div className="drawer-backdrop" role="presentation" onClick={onClose}><aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping bag" onClick={(event) => event.stopPropagation()}>
      <div className="drawer-heading"><div><p className="eyebrow">YOUR EDIT</p><h2>Your bag <span>({items.reduce((sum, item) => sum + item.quantity, 0)})</span></h2></div><button className="icon-button" type="button" aria-label="Close bag" onClick={onClose}><X size={20} /></button></div>
      {items.length === 0 ? <div className="empty-cart"><ShoppingBag size={28} /><h3>A little room for a story.</h3><p>Your bag is waiting for its first piece.</p><button className="button button-dark" type="button" onClick={onClose}>Explore the edit <ArrowRight size={15} /></button></div> : <>
        {currentCustomer && <div className="cart-customer"><b>Signed in as</b> {currentCustomer.name} ({currentCustomer.email}) <button className="button button-outline" type="button" onClick={() => { customerLogout(); onClose(); }} style={{ marginLeft: '0.5rem', fontSize: '0.85rem' }}>Sign out</button></div>}        <div className="cart-items">{items.map(({ product, quantity }) => <div className="cart-item" key={product.id}><div className="cart-thumb"><MediaPlaceholder product={product} compact /></div><div className="cart-item-info"><span className="product-category">{product.category}</span><b>{product.name}</b><span>{formatPrice(product.price, product.currencyCode)}</span><div className="quantity-control"><button type="button" aria-label={`Decrease ${product.name} quantity`} onClick={() => updateCart(product.id, quantity - 1)}><Minus size={13} /></button><span>{quantity}</span><button type="button" aria-label={`Increase ${product.name} quantity`} onClick={() => updateCart(product.id, quantity + 1)} disabled={quantity >= product.inventory}><Plus size={13} /></button></div></div><button className="remove-item" type="button" aria-label={`Remove ${product.name}`} onClick={() => updateCart(product.id, 0)}><Trash2 size={15} /></button></div>)}</div>
        <div className="cart-summary"><div><span>Subtotal</span><b>{formatPrice(subtotal, items[0]?.product.currencyCode)}</b></div><p>{checkoutMode === 'shopify' ? 'Taxes and delivery are calculated by Shopify at checkout.' : checkoutMode === 'preview' ? 'Preview checkout — no payment is taken and the order stays in this browser.' : 'Shopify catalogue is still loading or could not be loaded. Please try again shortly.'}</p><button className="button button-dark checkout-disabled" type="button" disabled={checkoutMode === 'unavailable' || checkoutLoading} onClick={onCheckout}>{checkoutLoading ? 'Opening checkout...' : checkoutMode === 'shopify' ? 'Continue to checkout' : checkoutMode === 'preview' ? 'Place preview order' : 'Checkout unavailable'} <ArrowRight size={15} /></button><span className="checkout-note"><ShieldAlert size={13} /> {checkoutMode === 'shopify' ? 'Secure checkout is handled by Shopify.' : checkoutMode === 'preview' ? 'Connect Shopify (see README) to take real payments.' : 'Your bag is saved on this device.'}</span></div>
      </>}
    </aside></div>
  );
}

function AdminPage({ products, saveProduct, deleteProduct, onBack, announce, logout, loadOrders, updateOrderStatus, shopifyStatus }: SharedProps & {
  onBack: () => void;
  announce: (message: string) => void;
  logout: () => void;
  loadOrders: () => Order[];
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  shopifyStatus: 'preview' | 'loading' | 'ready' | 'error';
}) {
  const live = shopifyStatus === 'ready';
  const configured = shopifyConfigured;
  const [tab, setTab] = useState<'products' | 'orders' | 'settings'>('products');
  const [editing, setEditing] = useState<Product | null | undefined>(undefined);
  const publishedCount = products.filter((product) => product.published).length;
  const totalStock = products.reduce((sum, product) => sum + product.inventory, 0);
  const update = (product: Product) => { saveProduct(product); setEditing(undefined); };
  const orders = loadOrders();
  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  return (
    <div className="admin-shell">
      <header className="admin-topbar"><button className="admin-brand" type="button" onClick={onBack}><span className="admin-mark"><img src="/Logo/logo_4.png" alt="Nayanakriti eye emblem" /></span><span><b>Nayanakriti</b><small>STUDIO</small></span></button><div className="admin-top-actions"><button className="icon-button" type="button" aria-label="Lock studio" onClick={logout}><X size={17} /></button><Link className="admin-view-store" to="/" target="_blank">View storefront <ArrowRight size={14} /></Link></div></header>
      <div className="admin-layout">
        <aside className="admin-sidebar"><p className="sidebar-label">WORKSPACE</p><button className={tab === 'products' ? 'active' : ''} type="button" onClick={() => setTab('products')}><Package size={17} /> Products <span>{products.length}</span></button><button className={tab === 'orders' ? 'active' : ''} type="button" onClick={() => setTab('orders')}><ShoppingBag size={17} /> Orders <span className={pendingCount > 0 ? 'badge' : 'soon-label'}>{pendingCount > 0 ? pendingCount : 'SOON'}</span></button><p className="sidebar-label sidebar-bottom-label">SETTINGS</p><button className={tab === 'settings' ? 'active' : ''} type="button" onClick={() => setTab('settings')}><Settings size={17} /> Store setup</button><div className="sidebar-status"><span className="status-dot" /> {live ? 'Connected to Shopify' : configured ? 'Shopify check needed' : 'Preview mode'}<br /><small>{live ? shopDomain : 'Changes stay in this browser'}</small></div></aside>
        <main className="admin-main"><div className="admin-preview-alert"><ShieldAlert size={17} /><p>{live ? <><b>Live Shopify store.</b> Products, inventory and orders are managed in Shopify Admin — this studio is read-only. <a href={shopifyAdminUrl} target="_blank" rel="noreferrer">Open Shopify Admin</a></> : <><b>Preview workspace.</b> Admin access requires a password. Changes save to this browser only — connect Shopify for real orders.</>}</p></div>
          {tab === 'products' && <>
            <div className="admin-page-heading"><div><p className="eyebrow">YOUR CATALOGUE</p><h1>Products</h1><p>{live ? 'Live catalogue from Shopify (read-only here).' : 'Shape the first Nayanakriti edit.'}</p></div>{!live && <button className="button button-dark" type="button" onClick={() => setEditing(null)}><Plus size={16} /> Add product</button>}</div>
            <div className="admin-stat-grid"><div className="admin-stat"><span>Products</span><b>{products.length.toString().padStart(2, '0')}</b><small>{live ? 'In Shopify' : 'Total in this preview'}</small></div><div className="admin-stat"><span>Published</span><b>{publishedCount.toString().padStart(2, '0')}</b><small>Visible on storefront</small></div><div className="admin-stat"><span>Units in stock</span><b>{totalStock.toString().padStart(2, '0')}</b><small>{live ? 'Across variants' : 'Sample inventory only'}</small></div><div className="admin-stat"><span>Orders</span><b>{orders.length.toString().padStart(2, '0')}</b><small>{live ? 'Managed in Shopify' : 'Preview orders placed'}</small></div><div className="admin-stat admin-stat-status"><span>Store connection</span><b>{live ? 'Connected' : configured ? 'Check config' : 'Not connected'}</b><small>{live ? shopDomain : 'Shopify setup needed'}</small></div></div>
            <div className="admin-table-heading"><div><h2>All products <span>{products.length}</span></h2><p>{live ? 'Edit products, prices and stock in Shopify Admin.' : 'Changes save locally to this browser.'}</p></div>{live ? <a className="refresh-button" href={shopifyAdminUrl} target="_blank" rel="noreferrer"><Check size={14} /> Open Shopify Admin</a> : <button className="refresh-button" type="button" onClick={() => announce('This catalogue is saved locally in your browser.')}><Check size={14} /> Saved locally</button>}</div>
            <div className="product-table-wrap"><table className="product-table"><thead><tr><th>PRODUCT</th><th>STATUS</th><th>INVENTORY</th><th>PRICE</th><th aria-label="Actions" /></tr></thead><tbody>{products.map((product) => <tr key={product.id}><td><div className="table-product"><div className={`table-thumb art-${product.art}`}><Gem size={18} strokeWidth={1.2} /></div><div><b>{product.name}</b><small>{product.category} · {tierOf(product) === 'premium' ? 'Premium' : 'Affordable'} · {product.mediaType} placeholder</small></div></div></td><td><span className={`product-status ${product.published ? 'published' : 'draft'}`}><i />{product.published ? 'Published' : 'Draft'}</span></td><td>{product.inventory} units</td><td>{formatPrice(product.price)}</td><td>{!live && <div className="table-actions"><button type="button" onClick={() => setEditing(product)}>Edit</button><button className="delete-action" type="button" aria-label={`Delete ${product.name}`} onClick={() => deleteProduct(product.id)}><Trash2 size={15} /></button></div>}</td></tr>)}</tbody></table></div>
          </>}
          {tab === 'orders' && <div className="admin-orders-page"><div className="admin-page-heading"><div><p className="eyebrow">ORDERS</p><h1>Orders</h1><p>{live ? 'Live orders are managed in Shopify Admin.' : 'Preview orders placed through this storefront.'}</p></div></div>{live ? <div className="admin-empty-page"><div className="admin-empty-icon"><ShoppingBag size={24} /></div><p className="eyebrow">SHOPIFY ORDERS</p><h1>Orders live in Shopify.</h1><p>Payments, fulfilment and refunds for real orders are handled in Shopify Admin.</p><a className="button button-dark" href={shopifyAdminUrl} target="_blank" rel="noreferrer">Open Shopify Admin <ArrowRight size={15} /></a></div> : orders.length === 0 ? <div className="admin-empty-page"><div className="admin-empty-icon"><ShoppingBag size={24} /></div><p className="eyebrow">ORDERS</p><h1>No orders yet.</h1><p>Preview orders will appear here when a customer completes checkout.</p></div> : <><div className="admin-table-heading"><div><h2>All orders <span>{orders.length}</span></h2><p>Orders created during preview. Status can be updated below.</p></div></div><div className="product-table-wrap"><table className="product-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>ITEMS</th><th>SUBTOTAL</th><th>STATUS</th><th aria-label="Actions" /></tr></thead><tbody>{[...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((order) => <tr key={order.id}><td><div className="table-product"><div className="table-thumb order-thumb"><Package size={18} strokeWidth={1.2} /></div><div><b>#{order.id.replace('order-', '')}</b><small>{new Date(order.createdAt).toLocaleDateString()}</small></div></div></td><td>{order.customerEmail}</td><td>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</td><td>{formatPrice(order.subtotal)}</td><td><select value={order.status} onChange={(event) => updateOrderStatus(order.id, event.target.value as OrderStatus)} className="status-select"><option value="pending">Pending</option><option value="paid">Paid</option><option value="fulfilled">Fulfilled</option><option value="cancelled">Cancelled</option></select></td><td></td></tr>)}</tbody></table></div></>}</div>}
          {tab === 'settings' && <div className="settings-page"><div className="admin-page-heading"><div><p className="eyebrow">GET READY FOR LAUNCH</p><h1>Store setup</h1><p>A few details to connect before taking real orders.</p></div></div><div className="setup-checklist"><SetupRow number="01" title="Create and upgrade your Shopify store" detail="Use your Shopify Partner account to create the store, then choose a paid plan so checkout and payments unlock." status={live ? 'DONE' : 'NEXT STEP'} /><SetupRow number="02" title="Add your real catalogue and media" detail="Replace sample products, prices, stock, and placeholder photos or reels with the actual collection in Shopify." status={live ? 'IN SHOPIFY' : 'NOT STARTED'} /><SetupRow number="03" title="Connect the storefront" detail="Set VITE_SHOPIFY_STORE_DOMAIN and VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN (see README), then redeploy." status={live ? 'CONNECTED' : configured ? 'CHECK CONFIG' : 'NOT CONNECTED'} /><SetupRow number="04" title="Add bank account and enable payments" detail="In Shopify Admin go to Settings → Payments: activate Shopify Payments (or Razorpay), add the payout bank account, and confirm shipping, taxes and returns." status={live ? 'IN SHOPIFY' : 'BEFORE LAUNCH'} /></div><div className="setup-callout"><CircleHelp size={18} /><p><b>No bank or payment details are stored here.</b><br />{live ? 'Payments and payouts are processed securely by Shopify. Use Shopify Admin for orders, refunds and payouts.' : 'Payment processing is intentionally disabled in this preview.'}</p></div></div>}
        </main>
      </div>
      {editing !== undefined && <ProductEditor product={editing} onSave={update} onClose={() => setEditing(undefined)} />}
    </div>
  );
}

function LoginPage({ onLogin, onBack }: { onLogin: (password: string) => boolean; onBack: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const configured = Boolean(import.meta.env.VITE_ADMIN_PASSWORD?.trim());
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(!onLogin(password));
  };
  return (
    <div className="modal-backdrop" role="presentation" onClick={onBack}><section className="product-dialog" role="dialog" aria-modal="true" aria-label="Admin login" onClick={(event) => event.stopPropagation()}><button className="icon-button dialog-close" type="button" aria-label="Close" onClick={onBack}><X size={20} /></button><div className="dialog-info"><h2>Admin login</h2><p>Enter the studio password{shopifyConfigured ? ' to view the live store configuration' : ' to manage the catalogue preview'}.</p>{!configured && <p className="dialog-description">Admin password is not configured yet. Set VITE_ADMIN_PASSWORD (see .env.example) and redeploy the site.</p>}<form onSubmit={submit}><label className="form-field">Password<input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} disabled={!configured} /></label><p className="dialog-description" style={{ color: error ? '#b91c1c' : 'inherit', marginTop: '0.5rem' }}>{error ? 'Incorrect password.' : ''}</p><div className="dialog-actions"><button className="button button-outline" type="button" onClick={onBack}>Cancel</button><button className="button button-dark" type="submit" disabled={!configured}>Unlock <ArrowRight size={15} /></button></div></form></div></section></div>
  );
}

function CustomerCallbackPage({ onDone }: { onDone: (profile: ShopifyCustomerProfile) => void }) {
  const [error, setError] = useState('');
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    completeShopifyCustomerLogin()
      .then(onDone)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Shopify sign-in failed.'));
  }, [onDone]);
  return (
    <main className="policy-page">
      <p className="eyebrow"><span className="eyebrow-line" /> ACCOUNT</p>
      <h1>{error ? 'Sign-in problem' : 'Signing you in…'}</h1>
      <p>{error || 'Completing your secure Shopify sign-in.'}</p>
      {error && <Link className="button button-outline" to="/">Return to storefront</Link>}
    </main>
  );
}

function CustomerDialog({ onLogin, onSignup, onRecover, onClose }: { onLogin: (email: string, name: string, password: string) => void; onSignup: (email: string, name: string, password: string) => void; onRecover: (email: string) => Promise<void>; onClose: () => void }) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const hostedAuth = customerAccountConfigured;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!email.includes('@')) { setError('Please enter a valid email address.'); return; }
    if (mode === 'forgot') {
      onRecover(email)
        .then(() => setMessage(hostedAuth ? 'Redirecting you to Shopify to recover your password…' : 'If an account exists for that email, Shopify has sent a password recovery email.'))
        .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Could not send a recovery email.'));
      return;
    }
    if (mode === 'signin' && !hostedAuth && !name.trim()) { setError('Please enter your name.'); return; }
    if (!hostedAuth && (!password || password.length < 6)) { setError('Please enter a password of at least 6 characters.'); return; }
    if (mode === 'signup') onSignup(email, name, password);
    else onLogin(email, name, password);
  };
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}><section className="product-dialog" role="dialog" aria-modal="true" aria-label="Customer account" onClick={(event) => event.stopPropagation()}><button className="icon-button dialog-close" type="button" aria-label="Close" onClick={onClose}><X size={20} /></button><div className="dialog-info"><h2>{mode === 'forgot' ? 'Forgot password' : mode === 'signup' ? 'Create account' : 'Sign in'}</h2><p>{mode === 'forgot' ? 'Enter your account email and we will help you get back in.' : hostedAuth ? 'You will be redirected to Shopify to sign in or create your account securely.' : mode === 'signup' ? 'Join Nayanakriti to save your details and track orders.' : 'Enter your email, name, and password to access your account.'}</p><form onSubmit={submit}><label className="form-field">Email address<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>{mode !== 'forgot' && <label className="form-field">Name<input type="text" required={!hostedAuth} value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label>}{mode !== 'forgot' && !hostedAuth && <label className="form-field">Password<input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === 'signup' ? 'Create a password (6+ characters)' : 'Your password'} /></label>}{error && <p className="dialog-description" style={{ color: '#b91c1c', marginTop: '0.5rem' }}>{error}</p>}{message && <p className="dialog-description" style={{ marginTop: '0.5rem' }}>{message}</p>}<div className="dialog-actions"><button className="button button-outline" type="button" onClick={onClose}>Cancel</button><button className="button button-dark" type="submit">{mode === 'forgot' ? 'Recover password' : hostedAuth ? 'Continue with Shopify' : mode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={15} /></button></div>{mode === 'signin' && <p className="dialog-switch"><button type="button" onClick={() => { setMode('forgot'); setError(''); setMessage(''); }}>Forgot password?</button></p>}<p className="dialog-switch">{mode === 'signup' ? 'Already have an account? ' : mode === 'forgot' ? 'Remembered it? ' : "Don't have an account? "}<button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setMessage(''); }}>{mode === 'signup' || mode === 'forgot' ? 'Sign in' : 'Create account'}</button></p></form></div></section></div>
  );
}

function CustomerAccountDialog({ customer, profile, onClose, onLogout }: { customer: Customer; profile: ShopifyCustomerProfile | null; onClose: () => void; onLogout: () => void }) {
  const shopifyOrders = profile?.orders ?? [];
  const previewOrders = shopifyConfigured ? [] : loadOrdersByEmail(customer.email);
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}><section className="product-dialog" role="dialog" aria-modal="true" aria-label="Your account" onClick={(event) => event.stopPropagation()}><button className="icon-button dialog-close" type="button" aria-label="Close account" onClick={onClose}><X size={20} /></button><div className="dialog-info"><p className="eyebrow">YOUR ACCOUNT</p><h2>{customer.name}</h2><p className="dialog-description">{customer.email}</p>
      <p className="detail-label">YOUR ORDERS</p>
      {shopifyOrders.length > 0 ? (
        <div className="account-orders">{shopifyOrders.map((order) => <div className="account-order" key={order.id}><div><b>{order.name}</b><small>{order.date ? new Date(order.date).toLocaleDateString() : ''} · {order.status}</small></div><b>{formatPrice(order.total, order.currencyCode)}</b></div>)}</div>
      ) : previewOrders.length > 0 ? (
        <div className="account-orders">{previewOrders.map((order) => <div className="account-order" key={order.id}><div><b>#{order.id.replace('order-', '')}</b><small>{new Date(order.createdAt).toLocaleDateString()} · {order.status}</small></div><b>{formatPrice(order.subtotal)}</b></div>)}</div>
      ) : (
        <p className="dialog-description">{shopifyConfigured ? 'No orders yet. Orders you place through Shopify checkout will appear here.' : 'No preview orders yet. Place a preview order and it will appear here.'}</p>
      )}
      <div className="dialog-actions"><button className="button button-outline" type="button" onClick={onClose}>Continue shopping</button><button className="button button-dark" type="button" onClick={onLogout}>Sign out</button></div>
    </div></section></div>
  );
}

function PolicyPage({ path, live }: { path: string; live: boolean }) {
  const contact = 'infokriti011@gmail.com';
  const policies = {
    '/privacy': {
      title: 'Privacy policy',
      intro: live
        ? 'When you place an order, Shopify securely processes your checkout and payment details. This website stores only your bag, wishlist and account session in your browser.'
        : 'This preview website does not collect orders or customer payment details. Browser local storage is used only to remember sample catalogue, bag, and wishlist choices.',
      sections: live ? [
        ['What we collect', `Order and account details are collected by Shopify and shared with Nayanakriti to fulfil your order. Contact us at ${contact} for privacy requests.`],
        ['Payments and orders', 'Card and payment details are entered and processed by Shopify and its payment partners — never on this website. Shopify may use cookies and similar technologies at checkout.'],
        ['Your choices', 'You can ask us to access, correct or delete your personal data by emailing the studio. Order records may need to be kept for tax and legal reasons.'],
      ] : [
        ['Preview data', 'Sample product, bag, and wishlist data stays in the current browser. It is not submitted to a database.'],
        ['Payments and orders', 'No payment processing or real order collection is enabled. Before launch, Shopify and its applicable privacy terms must govern customer data and checkout.'],
        ['Launch update required', 'Approved business contact, data retention, analytics, cookies, and customer-data practices must be added before customer use.'],
      ],
    },
    '/terms': {
      title: 'Terms of use',
      intro: live
        ? 'By placing an order on this storefront you agree to these terms. Checkout and payment are provided by Shopify.'
        : 'This is a product and brand preview, not an active retail store.',
      sections: live ? [
        ['Orders and payment', 'An order is confirmed once Shopify accepts payment. Prices are shown in INR and may change before an order is placed.'],
        ['Cancellations and refunds', 'To cancel or request a refund, contact the studio promptly at the email below. Refunds are returned to the original payment method where possible.'],
        ['Contact', `Questions about an order or these terms: ${contact}.`],
      ] : [
        ['Preview catalogue', 'Product names, prices, inventory, media placeholders, and checkout interactions are sample data and may change.'],
        ['No purchase agreement', 'No real order, payment, cancellation, or purchase obligation is created by this preview.'],
        ['Launch update required', 'Approved sale, delivery, cancellation, refund, warranty, and intellectual-property terms must be added before taking orders.'],
      ],
    },
    '/shipping-returns': {
      title: 'Shipping & returns',
      intro: live
        ? 'Shipping charges, delivery timelines and returns for your order are confirmed at Shopify checkout and in your order confirmation email.'
        : 'Shipping and return information will be published before the store accepts real orders.',
      sections: live ? [
        ['Shipping', 'Delivery is available across India where shown at checkout. Timelines vary by pin code and are confirmed by Shopify at checkout.'],
        ['Returns and exchanges', `If something arrives damaged or incorrect, contact ${contact} within 7 days with your order number and photos. Approved returns are refunded to the original payment method.`],
        ['Tracking', 'Tracking details are emailed by Shopify once your order ships.'],
      ] : [
        ['Shipping', 'Delivery locations, charges, timelines, tracking, and carrier rules have not been configured.'],
        ['Returns and exchanges', 'Eligibility, reverse-pickup arrangements, refunds, replacements, and damaged-item procedures have not been published.'],
        ['Launch update required', 'These details must be approved and configured in Shopify before checkout is enabled.'],
      ],
    },
  } as const;
  const policy = policies[path as keyof typeof policies];

  return (
    <main className="policy-page">
      <p className="eyebrow"><span className="eyebrow-line" /> POLICIES</p>
      <h1>{policy.title}</h1>
      <p>{policy.intro}</p>
      {policy.sections.map(([heading, text]) => (
        <section key={heading}><h2>{heading}</h2><p>{text}</p></section>
      ))}
      <Link className="button button-outline" to="/">Return to storefront</Link>
    </main>
  );
}

function SetupRow({ number, title, detail, status }: { number: string; title: string; detail: string; status: string }) {
  return <div className="setup-row"><span className="setup-number">{number}</span><div><b>{title}</b><p>{detail}</p></div><span className="setup-status">{status}</span></div>;
}

function ProductEditor({ product, onSave, onClose }: {
  product: Product | null;
  onSave: (product: Product) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<Product>(() => product ?? {
    id: '', name: '', category: 'Earrings', price: 0, compareAt: 0, inventory: 1, description: '', material: '', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: false, published: false, art: 'rose', tier: 'affordable',
  });
  const updateField = <K extends keyof Product>(key: K, value: Product[K]) => setForm((current) => ({ ...current, [key]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const id = form.id || (globalThis.crypto?.randomUUID?.() ?? `product-${Date.now()}`);
    onSave({ ...form, id, name: form.name.trim(), price: Math.max(0, Number(form.price)), compareAt: Math.max(0, Number(form.compareAt)), inventory: Math.max(0, Number(form.inventory)) });
  };
  return (
    <div className="modal-backdrop editor-backdrop" role="presentation" onClick={onClose}><section className="product-editor" role="dialog" aria-modal="true" aria-label={product ? 'Edit product' : 'Add product'} onClick={(event) => event.stopPropagation()}>
      <div className="editor-heading"><div><p className="eyebrow">PRODUCT DETAILS</p><h2>{product ? 'Edit product' : 'Add a product'}</h2></div><button className="icon-button" type="button" aria-label="Close editor" onClick={onClose}><X size={20} /></button></div>
      <form onSubmit={submit}>
        <label className="form-field">Product name<input required value={form.name} onChange={(event) => updateField('name', event.target.value)} placeholder="e.g. Gulabi Stone Kadas" /></label>
        <div className="form-grid"><label className="form-field">Collection<select value={form.category} onChange={(event) => updateField('category', event.target.value)}>{categories.filter((item) => item !== 'All pieces').map((item) => <option key={item}>{item}</option>)}</select></label><label className="form-field">Tier<select value={form.tier ?? 'affordable'} onChange={(event) => updateField('tier', event.target.value as PriceTier)}><option value="affordable">Affordable</option><option value="premium">Premium</option></select></label></div>
        <div className="form-grid"><label className="form-field">Price (INR)<input required type="number" min="0" step="1" value={form.price} onChange={(event) => updateField('price', Number(event.target.value))} /></label><label className="form-field">Compare-at price<input type="number" min="0" step="1" value={form.compareAt} onChange={(event) => updateField('compareAt', Number(event.target.value))} /></label></div>
        <div className="form-grid"><label className="form-field">Media type<select value={form.mediaType} onChange={(event) => updateField('mediaType', event.target.value as MediaType)}><option value="photo">Product photo</option><option value="video">Product video</option><option value="reel">Reel</option></select></label><label className="form-field">Material<input value={form.material} onChange={(event) => updateField('material', event.target.value)} placeholder="e.g. Gold-tone alloy" /></label></div>
        <label className="form-field">Preview inventory<input type="number" min="0" step="1" value={form.inventory} onChange={(event) => updateField('inventory', Number(event.target.value))} /></label>
        <label className="form-field">Description<textarea rows={3} value={form.description} onChange={(event) => updateField('description', event.target.value)} placeholder="A few words about the piece" /></label><label className="form-field">Photo URL<input type="url" value={form.imageUrl} onChange={(event) => updateField('imageUrl', event.target.value)} placeholder="https://..." /></label>
        {form.mediaType !== 'photo' && <label className="form-field">Video or reel URL<input type="url" value={form.mediaUrl} onChange={(event) => updateField('mediaUrl', event.target.value)} placeholder="Direct video URL" /></label>}
        <div className="editor-options"><label><input type="checkbox" checked={form.published} onChange={(event) => updateField('published', event.target.checked)} /> Visible in storefront</label><label><input type="checkbox" checked={form.featured} onChange={(event) => updateField('featured', event.target.checked)} /> Feature in the opening edit</label></div><p className="editor-note"><ImagePlus size={15} /> This preview accepts public media URLs. Real product assets belong in Shopify when connected.</p>
        <div className="editor-actions"><button className="button button-outline" type="button" onClick={onClose}>Cancel</button><button className="button button-dark" type="submit"><Check size={15} /> Save product</button></div>
      </form>
    </section></div>
  );
}

function Footer({ live }: { live: boolean }) {
  return (
    <footer className="site-footer"><div className="footer-top"><div className="footer-brand"><Link className="wordmark" to="/"><span>Nayanakriti</span><small>EVERY DESIGN HAS A STORY</small></Link><p>Adornment with a story to tell.<br />Made for the moments that become yours.</p></div><div className="footer-column"><p>EXPLORE</p><a href="#shop">Shop all</a><a href="#collections">Collections</a><a href="#newly-crafted">Newly Crafted</a><a href="#story">Our story</a></div><div className="footer-column"><p>THE STUDIO</p><a href="#story">{live ? 'Shop the first edition' : 'Opening in 2027'}</a><a href="#care">Care session</a><Link to="/shipping-returns">Shipping &amp; returns</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></div><div className="footer-social"><p>CONTACT</p><a href="mailto:infokriti011@gmail.com"><span>infokriti011@gmail.com</span><ArrowRight size={14} /></a><small>Instagram will be added after the brand account is verified.</small></div></div><div className="footer-bottom"><span>© 2026 Nayanakriti · Every design has a story</span><span>{live ? 'Shopify catalogue · Secure Shopify checkout' : 'Preview site · Sample product data · Checkout disabled'}</span><span>India <span className="footer-dot">·</span> INR ₹</span></div></footer>
  );
}

export default App;

