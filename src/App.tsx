import { useEffect, useMemo, useState, type FormEvent } from 'react';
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
  Minus,
  Package,
  Play,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
  Video,
  X,
} from 'lucide-react';
import {
  formatPrice,
  loadCart,
  loadCustomer,
  loadOrders,
  loadProducts,
  loadWishlist,
  saveCart,
  saveCustomer,
  saveProducts,
  saveWishlist,
  clearCustomer,
  createOrderFromCart,
  updateOrderStatus,
  type CartItem,
  type Customer,
  type MediaType,
  type Order,
  type OrderStatus,
  type Product,
} from './catalog';
import { createShopifyCheckout, fetchShopifyProducts, shopifyConfigured, shopifyCustomerSignup, shopifyCustomerLogin, shopifyCustomerLogout } from './shopify';

const categories = ['All pieces', 'Earrings', 'Necklaces', 'Sets', 'Bangles', 'Rings'];

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>(() => shopifyConfigured ? [] : loadProducts());
  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [wishlist, setWishlist] = useState<string[]>(loadWishlist);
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
    if (shopifyConfigured) {
      try {
        return sessionStorage.getItem('nayanakriti.customer.token') ? { id: 'shopify-customer', email: '', name: 'Customer', createdAt: new Date().toISOString() } : null;
      } catch {
        return null;
      }
    }
    return loadCustomer();
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!shopifyConfigured) saveProducts(products);
  }, [products]);
  useEffect(() => saveCart(cart), [cart]);
  useEffect(() => saveWishlist(wishlist), [wishlist]);
  useEffect(() => {
    setCart((items) => items.filter((item) => products.some((product) => product.id === item.productId)));
  }, [products]);

  useEffect(() => {
    if (!shopifyConfigured) return;
    let active = true;
    fetchShopifyProducts().then((shopifyProducts) => {
      if (!active) return;
      setProducts(shopifyProducts);
      setCart([]);
      setWishlist([]);
      setShopifyStatus('ready');
    }).catch((error: unknown) => {
      if (!active) return;
      setProducts([]);
      setShopifyError(error instanceof Error ? error.message : 'Could not load Shopify products.');
      setShopifyStatus('error');
    });
    return () => { active = false; };
  }, []);

  const announce = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2600);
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
    setProducts((items) => items.some((item) => item.id === product.id)
      ? items.map((item) => item.id === product.id ? product : item)
      : [product, ...items]);
    announce('Your catalogue has been updated on this device.');
  };

  const deleteProduct = (productId: string) => {
    setProducts((items) => items.filter((item) => item.id !== productId));
    setCart((items) => items.filter((item) => item.productId !== productId));
    setWishlist((ids) => ids.filter((id) => id !== productId));
    announce('Product removed from the preview catalogue.');
  };

  const adminPassword = import.meta.env.VITE_ADMIN_PASSWORD ?? 'nayanakriti-admin';

  const login = (password: string) => {
    if (password === adminPassword) {
      setIsAuthenticated(true);
      try { sessionStorage.setItem('nayanakriti.admin.auth', 'true'); } catch {}
      announce('Admin studio unlocked.');
    } else {
      announce('Incorrect admin password.');
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
    try { sessionStorage.removeItem('nayanakriti.admin.auth'); } catch {}
    navigate('/');
    announce('Admin studio locked.');
  };

  const customerLogin = async (email: string, name: string, password: string) => {
    if (shopifyConfigured) {
      try {
        await shopifyCustomerLogin(email, password);
        setCurrentCustomer({ id: 'shopify-customer', email: email.toLowerCase().trim(), name: name.trim(), createdAt: new Date().toISOString() });
        announce(`Welcome back, ${name.trim()}.`);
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
    if (shopifyConfigured) {
      try {
        await shopifyCustomerSignup(email, password, name.trim(), '');
        await shopifyCustomerLogin(email, password);
        setCurrentCustomer({ id: 'shopify-customer', email: email.toLowerCase().trim(), name: name.trim(), createdAt: new Date().toISOString() });
        announce(`Account created for ${name.trim()}.`);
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

  const customerLogout = async () => {
    if (shopifyConfigured) {
      await shopifyCustomerLogout();
    } else {
      clearCustomer();
    }
    setCurrentCustomer(null);
    announce('You are signed out.');
  };

  const isAdmin = location.pathname.startsWith('/admin');
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (shopifyStatus === 'ready') {
      setCheckoutLoading(true);
      try {
        const checkoutUrl = await createShopifyCheckout(cart.map((item) => ({
          merchandiseId: item.productId,
          quantity: item.quantity,
        })));
        window.location.assign(checkoutUrl);
      } catch (error) {
        announce(error instanceof Error ? error.message : 'Could not start Shopify checkout.');
      } finally {
        setCheckoutLoading(false);
      }
    } else {
      const order = createOrderFromCart(currentCustomer, cart, products);
      if (order) {
        setCart([]);
        announce(`Preview order ${order.id} placed. Awaiting Shopify connection for real checkout.`);
      } else {
        announce('Your bag is empty.');
      }
    }
  };

  const isPolicy = ['/privacy', '/terms', '/shipping-returns'].includes(location.pathname);
  const sharedProps = { products, cart, wishlist, addToCart, updateCart, toggleWishlist, setProducts, saveProduct, deleteProduct, login, logout, isAuthenticated, currentCustomer, customerLogin, customerSignup, customerLogout };

  return (
    <>
      {isAdmin ? (
        isAuthenticated ? (
          <AdminPage {...sharedProps} onBack={() => navigate('/')} announce={announce} logout={logout} loadOrders={loadOrders} updateOrderStatus={updateOrderStatus} />
        ) : (
          <LoginPage onLogin={login} onBack={() => navigate('/')} />
        )
      ) : isPolicy ? (
        <PolicyPage path={location.pathname} />
      ) : (
        <Storefront {...sharedProps} shopifyStatus={shopifyStatus} shopifyError={shopifyError} openCart={() => setCartOpen(true)} openProduct={setSelectedProduct} />
      )}
      {cartOpen && <CartDrawer products={products} cart={cart} updateCart={updateCart} checkoutEnabled={shopifyStatus === 'ready'} checkoutLoading={checkoutLoading} onCheckout={handleCheckout} onClose={() => setCartOpen(false)} currentCustomer={currentCustomer} customerLogout={customerLogout} />}
      {selectedProduct && (
        <ProductDialog
          product={selectedProduct}
          isWishlisted={wishlist.includes(selectedProduct.id)}
          onClose={() => setSelectedProduct(null)}
          onAdd={() => { addToCart(selectedProduct); setSelectedProduct(null); }}
          onWishlist={() => toggleWishlist(selectedProduct.id)}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

type SharedProps = {
  products: Product[];
  cart: CartItem[];
  wishlist: string[];
  addToCart: (product: Product, quantity?: number) => void;
  updateCart: (productId: string, quantity: number) => void;
  toggleWishlist: (productId: string) => void;
  setProducts: (products: Product[]) => void;
  saveProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  login: (password: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
  currentCustomer: Customer | null;
  customerLogin: (email: string, name: string, password: string) => void;
  customerSignup: (email: string, name: string, password: string) => void;
  customerLogout: () => void;
};

function Storefront({ products, cart, wishlist, addToCart, toggleWishlist, shopifyStatus, shopifyError, openCart, openProduct, currentCustomer, customerLogin, customerSignup, customerLogout }: SharedProps & {
  shopifyStatus: 'preview' | 'loading' | 'ready' | 'error';
  shopifyError: string;
  openCart: () => void;
  openProduct: (product: Product) => void;
  currentCustomer: Customer | null;
  customerLogin: (email: string, name: string, password: string) => void;
  customerSignup: (email: string, name: string, password: string) => void;
  customerLogout: () => void;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All pieces');
  const [sortBy, setSortBy] = useState('featured');
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const published = products.filter((product) => product.published);
  const availableCategories = Array.from(new Set(['All pieces', ...categories.slice(1), ...published.map((product) => product.category)]));
  const visibleProducts = useMemo(() => {
    const filtered = published.filter((product) => {
      const matchesCategory = category === 'All pieces' || product.category === category;
      const matchesQuery = `${product.name} ${product.category} ${product.material}`.toLowerCase().includes(query.toLowerCase());
      const matchesWishlist = !wishlistOnly || wishlist.includes(product.id);
      return matchesCategory && matchesQuery && matchesWishlist;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return Number(b.featured) - Number(a.featured);
    });
  }, [published, category, query, sortBy, wishlistOnly, wishlist]);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const scrollToShop = () => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="store-page">
      <div className="announcement"><span>THE FIRST EDITION</span><i /> Thoughtful adornment, arriving soon <i /><span>MADE TO BE KEPT</span></div>
      <header className="site-header">
        <Link className="wordmark" to="/" aria-label="Nayanakriti home"><span>Nayanakriti</span><small>EVERY DESIGN HAS A STORY</small></Link>
        <nav className="main-nav" aria-label="Main navigation"><a href="#shop">Shop all</a><a href="#collections">Collections</a><a href="#story">Our story</a></nav>
        <div className="header-actions">
          <button className="icon-button" type="button" aria-label="Search products" onClick={() => setSearchOpen((open) => !open)}><Search size={19} /></button>
          {currentCustomer ? (
            <button className="icon-button" type="button" aria-label={`Signed in as ${currentCustomer.name}`} onClick={() => { customerLogout(); setCustomerDialogOpen(false); }}><X size={19} /><span className="tiny-count">Signed out</span></button>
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
          <div className="hero-art-wrap"><div className="hero-art-frame"><img src="/Logo/logo_1.jpeg" alt="Nayanakriti's gold eye and jewellery brand emblem" /><span className="frame-number">01 / THE BEGINNING</span></div><span className="hero-side-label">BEAUTY · TRADITION · ELEGANCE</span></div>
        </section>

        <section className="category-section section-pad" id="collections">
          <div className="section-heading"><div><p className="eyebrow">A PLACE FOR EVERY MOOD</p><h2>Find your <em>feeling.</em></h2></div><a className="text-link" href="#shop">All collections <ArrowRight size={15} /></a></div>
          <div className="category-grid">
            {[
              { name: 'Earrings', note: 'Little statements', art: 'category-earrings', category: 'Earrings' },
              { name: 'Necklaces', note: 'Close to the heart', art: 'category-necklaces', category: 'Necklaces' },
              { name: 'Sets', note: 'A story in full', art: 'category-sets', category: 'Sets' },
              { name: 'Bangles', note: 'Made to move', art: 'category-bangles', category: 'Bangles' },
            ].map((item) => (
              <button className="category-tile" type="button" key={item.name} onClick={() => { setCategory(item.category); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>
                <span className={`category-art ${item.art}`}><Gem size={25} strokeWidth={1.2} /><i /></span><span className="category-label"><b>{item.name}</b><small>{item.note}</small><ArrowRight size={14} /></span>
              </button>
            ))}
          </div>
        </section>

        <section className="product-section section-pad" id="shop">
          <div className="section-heading product-heading"><div><p className="eyebrow">THE FIRST EDITION</p><h2>New, with <em>meaning.</em></h2></div><p className="muted-copy">A small opening edit. More stories are on their way.</p></div>
          <div className="shop-toolbar"><div className="category-tabs" role="tablist" aria-label="Filter by collection">{availableCategories.map((item) => <button key={item} type="button" role="tab" aria-selected={category === item} className={category === item ? 'selected' : ''} onClick={() => { setCategory(item); setWishlistOnly(false); }}>{item}</button>)}</div><div className="shop-controls"><button className={`filter-button ${wishlistOnly ? 'selected' : ''}`} type="button" onClick={() => setWishlistOnly((value) => !value)}><Heart size={15} /> Saved <span>{wishlist.length}</span></button><label className="sort-select"><span>Sort</span><select aria-label="Sort products" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name</option></select><ChevronDown size={14} /></label></div></div>
          {(query || wishlistOnly) && <div className="filter-summary">{wishlistOnly ? 'Showing your saved pieces' : `Results for “${query}”`}<button type="button" onClick={() => { setQuery(''); setWishlistOnly(false); }}>Clear <X size={13} /></button></div>}
          {shopifyStatus === 'loading' && <p className="shopify-status" role="status">Loading products from Shopify...</p>}
          {shopifyStatus === 'error' && <p className="shopify-status error" role="alert">Shopify catalogue could not be loaded. {shopifyError}</p>}
          <div className="product-grid">{visibleProducts.map((product, index) => <ProductCard key={product.id} product={product} index={index} isWishlisted={wishlist.includes(product.id)} onWishlist={() => toggleWishlist(product.id)} onOpen={() => openProduct(product)} onAdd={() => addToCart(product)} />)}</div>
          {visibleProducts.length === 0 && shopifyStatus !== 'loading' && shopifyStatus !== 'error' && <div className="empty-results"><Gem size={24} /><h3>No pieces found just yet.</h3><p>Try a different search or collection.</p><button className="button button-outline" type="button" onClick={() => { setQuery(''); setCategory('All pieces'); setWishlistOnly(false); }}>Clear filters</button></div>}
          <div className="product-footnote"><span>{visibleProducts.length} {shopifyStatus === 'ready' ? 'Shopify products shown' : 'pieces in this preview'}</span><span>{shopifyStatus === 'ready' ? 'Live catalogue · Checkout by Shopify' : 'All prices and stock are sample data'}</span></div>
        </section>

        <section className="editorial-section"><div className="editorial-intro"><p className="eyebrow">THE STORY, IN MOTION</p><h2>Made for the<br /><em>moments between.</em></h2><p>From the first getting-ready song to the last goodbye, these are the details that make a day yours.</p><a className="button button-light" href="#shop">Shop the story <ArrowRight size={16} /></a></div><div className="reel-grid">{[{ title: 'The finishing touch', type: 'A short film is on its way', art: 'reel-one' }, { title: 'In the details', type: 'A close-up is on its way', art: 'reel-two' }, { title: 'A little movement', type: 'A reel is on its way', art: 'reel-three' }].map((item) => <div className={`reel-card ${item.art}`} key={item.title}><div className="reel-icon"><Play size={16} fill="currentColor" /></div><div className="reel-caption"><span>{item.type}</span><b>{item.title}</b></div></div>)}</div><span className="editorial-watermark">N</span></section>

        <section className="story-section section-pad" id="story"><div className="story-mark"><img src="/Logo/logo_1.jpeg" alt="Nayanakriti logo artwork" /></div><div className="story-copy"><p className="eyebrow">A NOTE FROM THE STUDIO</p><h2>Every design<br />has a <em>story.</em></h2><p>Nayanakriti begins with a simple thought: the pieces we choose should feel like us. Rooted in the beauty of Indian adornment and made for the way we live now, our first collection is taking shape one detail at a time.</p><p>We are preparing our opening edit for 2027. Until then, this is a little glimpse of what is to come.</p><a className="text-link" href="#shop">Discover the first edit <ArrowRight size={15} /></a></div></section>
        <section className="studio-note"><Sparkles size={17} /><span>A new chapter in adornment is nearly here.</span><a href="#shop">Stay close <ArrowRight size={14} /></a></section>
      </main>
      <Footer live={shopifyStatus === 'ready'} />
      {customerDialogOpen && <CustomerDialog onLogin={(email, name, password) => { customerLogin(email, name, password); setCustomerDialogOpen(false); }} onSignup={(email, name, password) => { customerSignup(email, name, password); setCustomerDialogOpen(false); }} onClose={() => setCustomerDialogOpen(false)} />}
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
      <div className="product-meta"><div><p className="product-category">{product.category}</p><button type="button" className="product-name" onClick={onOpen}>{product.name}</button></div><div className="price-stack"><b>{formatPrice(product.price, product.currencyCode)}</b>{product.compareAt > product.price && <del>{formatPrice(product.compareAt, product.currencyCode)}</del>}</div></div><p className="stock-line">{product.inventory > 0 ? product.source === 'shopify' ? 'Available' : `${product.inventory} in this preview` : 'Currently unavailable'}</p>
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
  onAdd: () => void;
  onWishlist: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}><section className="product-dialog" role="dialog" aria-modal="true" aria-label={product.name} onClick={(event) => event.stopPropagation()}>
      <button className="icon-button dialog-close" type="button" aria-label="Close product details" onClick={onClose}><X size={20} /></button><div className="dialog-media"><MediaPlaceholder product={product} /></div>
      <div className="dialog-info"><p className="eyebrow">{product.category} · {product.source === 'shopify' ? 'SHOPIFY' : 'OPENING EDIT'}</p><h2>{product.name}</h2><div className="dialog-price"><b>{formatPrice(product.price, product.currencyCode)}</b>{product.compareAt > product.price && <del>{formatPrice(product.compareAt, product.currencyCode)}</del>}</div><p className="dialog-description">{product.description}</p><p className="detail-label">DETAILS</p><p className="detail-value">{product.material}</p>{product.source !== 'shopify' && <p className="detail-value">Preview stock: {product.inventory} pieces</p>}<div className="dialog-actions"><button className="button button-dark" type="button" disabled={product.inventory === 0} onClick={onAdd}>{product.inventory === 0 ? 'Sold out' : 'Add to bag'} <ShoppingBag size={16} /></button><button className={`icon-button save-detail ${isWishlisted ? 'active' : ''}`} type="button" aria-label={isWishlisted ? 'Remove from saved pieces' : 'Save piece'} onClick={onWishlist}><Heart size={19} fill={isWishlisted ? 'currentColor' : 'none'} /></button></div><p className="preview-note"><ShieldAlert size={14} /> {product.source === 'shopify' ? 'Checkout and payment are securely handled by Shopify.' : 'Sample product details. Checkout is not enabled in this preview.'}</p></div>
    </section></div>
  );
}

function CartDrawer({ products, cart, updateCart, checkoutEnabled, checkoutLoading, onCheckout, onClose, currentCustomer, customerLogout }: {
  products: Product[];
  cart: CartItem[];
  updateCart: (productId: string, quantity: number) => void;
  checkoutEnabled: boolean;
  checkoutLoading: boolean;
  onCheckout: () => void;
  onClose: () => void;
  currentCustomer: Customer | null;
  customerLogout: () => void;
}) {
  const items = cart.map((item) => ({ ...item, product: products.find((product) => product.id === item.productId) })).filter((item): item is CartItem & { product: Product } => Boolean(item.product));
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  return (
    <div className="drawer-backdrop" role="presentation" onClick={onClose}><aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping bag" onClick={(event) => event.stopPropagation()}>
      <div className="drawer-heading"><div><p className="eyebrow">YOUR EDIT</p><h2>Your bag <span>({items.reduce((sum, item) => sum + item.quantity, 0)})</span></h2></div><button className="icon-button" type="button" aria-label="Close bag" onClick={onClose}><X size={20} /></button></div>
      {items.length === 0 ? <div className="empty-cart"><ShoppingBag size={28} /><h3>A little room for a story.</h3><p>Your bag is waiting for its first piece.</p><button className="button button-dark" type="button" onClick={onClose}>Explore the edit <ArrowRight size={15} /></button></div> : <>
        {currentCustomer && <div className="cart-customer"><b>Signed in as</b> {currentCustomer.name} ({currentCustomer.email}) <button className="button button-outline" type="button" onClick={() => { customerLogout(); onClose(); }} style={{ marginLeft: '0.5rem', fontSize: '0.85rem' }}>Sign out</button></div>}        <div className="cart-items">{items.map(({ product, quantity }) => <div className="cart-item" key={product.id}><div className="cart-thumb"><MediaPlaceholder product={product} compact /></div><div className="cart-item-info"><span className="product-category">{product.category}</span><b>{product.name}</b><span>{formatPrice(product.price, product.currencyCode)}</span><div className="quantity-control"><button type="button" aria-label={`Decrease ${product.name} quantity`} onClick={() => updateCart(product.id, quantity - 1)}><Minus size={13} /></button><span>{quantity}</span><button type="button" aria-label={`Increase ${product.name} quantity`} onClick={() => updateCart(product.id, quantity + 1)} disabled={quantity >= product.inventory}><Plus size={13} /></button></div></div><button className="remove-item" type="button" aria-label={`Remove ${product.name}`} onClick={() => updateCart(product.id, 0)}><Trash2 size={15} /></button></div>)}</div>
        <div className="cart-summary"><div><span>Subtotal</span><b>{formatPrice(subtotal, items[0]?.product.currencyCode)}</b></div><p>{checkoutEnabled ? 'Taxes and delivery are calculated by Shopify at checkout.' : 'Checkout is unavailable until the Shopify Storefront API is configured.'}</p><button className="button button-dark checkout-disabled" type="button" disabled={!checkoutEnabled || checkoutLoading} onClick={onCheckout}>{checkoutLoading ? 'Opening checkout...' : checkoutEnabled ? 'Continue to checkout' : 'Checkout unavailable'} <ArrowRight size={15} /></button><span className="checkout-note"><ShieldAlert size={13} /> {checkoutEnabled ? 'Secure checkout is handled by Shopify.' : 'Shopify checkout will be enabled after store connection.'}</span></div>
      </>}
    </aside></div>
  );
}

function AdminPage({ products, saveProduct, deleteProduct, onBack, announce, logout, loadOrders, updateOrderStatus }: SharedProps & {
  onBack: () => void;
  announce: (message: string) => void;
  logout: () => void;
  loadOrders: () => Order[];
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
}) {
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
        <aside className="admin-sidebar"><p className="sidebar-label">WORKSPACE</p><button className={tab === 'products' ? 'active' : ''} type="button" onClick={() => setTab('products')}><Package size={17} /> Products <span>{products.length}</span></button><button className={tab === 'orders' ? 'active' : ''} type="button" onClick={() => setTab('orders')}><ShoppingBag size={17} /> Orders <span className={pendingCount > 0 ? 'badge' : 'soon-label'}>{pendingCount > 0 ? pendingCount : 'SOON'}</span></button><p className="sidebar-label sidebar-bottom-label">SETTINGS</p><button className={tab === 'settings' ? 'active' : ''} type="button" onClick={() => setTab('settings')}><Settings size={17} /> Store setup</button><div className="sidebar-status"><span className="status-dot" /> Preview mode<br /><small>Changes stay in this browser</small></div></aside>
        <main className="admin-main"><div className="admin-preview-alert"><ShieldAlert size={17} /><p><b>Preview workspace.</b> Admin access requires a password. Changes save to this browser only — connect Shopify for real orders.</p></div>
          {tab === 'products' && <>
            <div className="admin-page-heading"><div><p className="eyebrow">YOUR CATALOGUE</p><h1>Products</h1><p>Shape the first Nayanakriti edit.</p></div><button className="button button-dark" type="button" onClick={() => setEditing(null)}><Plus size={16} /> Add product</button></div>
            <div className="admin-stat-grid"><div className="admin-stat"><span>Products</span><b>{products.length.toString().padStart(2, '0')}</b><small>Total in this preview</small></div><div className="admin-stat"><span>Published</span><b>{publishedCount.toString().padStart(2, '0')}</b><small>Visible on storefront</small></div><div className="admin-stat"><span>Units in stock</span><b>{totalStock.toString().padStart(2, '0')}</b><small>Sample inventory only</small></div><div className="admin-stat"><span>Orders</span><b>{orders.length.toString().padStart(2, '0')}</b><small>Preview orders placed</small></div><div className="admin-stat admin-stat-status"><span>Store connection</span><b>Not connected</b><small>Shopify setup needed</small></div></div>
            <div className="admin-table-heading"><div><h2>All products <span>{products.length}</span></h2><p>Changes save locally to this browser.</p></div><button className="refresh-button" type="button" onClick={() => announce('This catalogue is saved locally in your browser.')}><Check size={14} /> Saved locally</button></div>
            <div className="product-table-wrap"><table className="product-table"><thead><tr><th>PRODUCT</th><th>STATUS</th><th>INVENTORY</th><th>PRICE</th><th aria-label="Actions" /></tr></thead><tbody>{products.map((product) => <tr key={product.id}><td><div className="table-product"><div className={`table-thumb art-${product.art}`}><Gem size={18} strokeWidth={1.2} /></div><div><b>{product.name}</b><small>{product.category} · {product.mediaType} placeholder</small></div></div></td><td><span className={`product-status ${product.published ? 'published' : 'draft'}`}><i />{product.published ? 'Published' : 'Draft'}</span></td><td>{product.inventory} units</td><td>{formatPrice(product.price)}</td><td><div className="table-actions"><button type="button" onClick={() => setEditing(product)}>Edit</button><button className="delete-action" type="button" aria-label={`Delete ${product.name}`} onClick={() => deleteProduct(product.id)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div>
          </>}
          {tab === 'orders' && <div className="admin-orders-page"><div className="admin-page-heading"><div><p className="eyebrow">ORDERS</p><h1>Orders</h1><p>Preview orders placed through this storefront.</p></div></div>{orders.length === 0 ? <div className="admin-empty-page"><div className="admin-empty-icon"><ShoppingBag size={24} /></div><p className="eyebrow">ORDERS</p><h1>No orders yet.</h1><p>Preview orders will appear here when a customer completes checkout.</p></div> : <><div className="admin-table-heading"><div><h2>All orders <span>{orders.length}</span></h2><p>Orders created during preview. Status can be updated below.</p></div></div><div className="product-table-wrap"><table className="product-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>ITEMS</th><th>SUBTOTAL</th><th>STATUS</th><th aria-label="Actions" /></tr></thead><tbody>{orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((order) => <tr key={order.id}><td><div className="table-product"><div className="table-thumb order-thumb"><Package size={18} strokeWidth={1.2} /></div><div><b>#{order.id.replace('order-', '')}</b><small>{new Date(order.createdAt).toLocaleDateString()}</small></div></div></td><td>{order.customerEmail}</td><td>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</td><td>{formatPrice(order.subtotal)}</td><td><select value={order.status} onChange={(event) => updateOrderStatus(order.id, event.target.value as OrderStatus)} className="status-select"><option value="pending">Pending</option><option value="paid">Paid</option><option value="fulfilled">Fulfilled</option><option value="cancelled">Cancelled</option></select></td><td></td></tr>)}</tbody></table></div></>}</div>}
          {tab === 'settings' && <div className="settings-page"><div className="admin-page-heading"><div><p className="eyebrow">GET READY FOR LAUNCH</p><h1>Store setup</h1><p>A few details to connect before taking real orders.</p></div></div><div className="setup-checklist"><SetupRow number="01" title="Create your Shopify development store" detail="Use your Shopify Partner account to create the store that will own products, inventory, customer accounts, and checkout." status="NEXT STEP" /><SetupRow number="02" title="Add your real catalogue and media" detail="Replace sample products, prices, stock, and placeholder photos or reels with the actual collection." status="NOT STARTED" /><SetupRow number="03" title="Connect the storefront" detail="Add the Shopify Storefront API domain and public access token when the store is ready." status="NOT CONNECTED" /><SetupRow number="04" title="Configure policies and payments" detail="Set shipping, returns, taxes, payment provider, and legal pages in Shopify before launch." status="BEFORE LAUNCH" /></div><div className="setup-callout"><CircleHelp size={18} /><p><b>No bank or payment details are stored here.</b><br />Payment processing is intentionally disabled in this preview.</p></div></div>}
        </main>
      </div>
      {editing !== undefined && <ProductEditor product={editing} onSave={update} onClose={() => setEditing(undefined)} />}
    </div>
  );
}

function LoginPage({ onLogin, onBack }: { onLogin: (password: string) => void; onBack: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onLogin(password);
    setError(false);
  };
  return (
    <div className="modal-backdrop" role="presentation" onClick={onBack}><section className="product-dialog" role="dialog" aria-modal="true" aria-label="Admin login" onClick={(event) => event.stopPropagation()}><button className="icon-button dialog-close" type="button" aria-label="Close" onClick={onBack}><X size={20} /></button><div className="dialog-info"><h2>Admin login</h2><p>Enter the studio password to manage the catalogue preview.</p><form onSubmit={submit}><label className="form-field">Password<input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label><p className="dialog-description" style={{ color: error ? '#b91c1c' : 'inherit', marginTop: '0.5rem' }}>{error ? 'Incorrect password.' : ''}</p><div className="dialog-actions"><button className="button button-outline" type="button" onClick={onBack}>Cancel</button><button className="button button-dark" type="submit">Unlock <ArrowRight size={15} /></button></div></form></div></section></div>
  );
}

function CustomerDialog({ onLogin, onSignup, onClose }: { onLogin: (email: string, name: string, password: string) => void; onSignup: (email: string, name: string, password: string) => void; onClose: () => void }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.includes('@')) { setError(true); return; }
    if (!name.trim()) { setError(true); return; }
    if (!password || password.length < 6) { setError(true); return; }
    if (mode === 'signup') {
      onSignup(email, name, password);
    } else {
      onLogin(email, name, password);
    }
    setError(false);
  };
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}><section className="product-dialog" role="dialog" aria-modal="true" aria-label="Customer account" onClick={(event) => event.stopPropagation()}><button className="icon-button dialog-close" type="button" aria-label="Close" onClick={onClose}><X size={20} /></button><div className="dialog-info"><h2>{mode === 'signup' ? 'Create account' : 'Sign in'}</h2><p>{mode === 'signup' ? 'Join Nayanakriti to save your details and track orders.' : 'Enter your email, name, and password to access your account.'}</p><form onSubmit={submit}><label className="form-field">Email address<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label><label className="form-field">Name<input type="text" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label><label className="form-field">Password<input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === 'signup' ? 'Create a password (6+ characters)' : 'Your password'} /></label><p className="dialog-description" style={{ color: error ? '#b91c1c' : 'inherit', marginTop: '0.5rem' }}>{error ? 'Please fill in all fields correctly.' : ''}</p><div className="dialog-actions"><button className="button button-outline" type="button" onClick={onClose}>Cancel</button><button className="button button-dark" type="submit">{mode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={15} /></button></div><p style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#666' }}>{mode === 'signup' ? 'Already have an account? ' : "Don't have an account? "}<button type="button" onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')} style={{ background: 'none', border: 'none', color: '#b8802a', cursor: 'pointer', fontWeight: '600', padding: 0 }}>{mode === 'signup' ? 'Sign in' : 'Create account'}</button></p></form></div></section></div>
  );
}

function PolicyPage({ path }: { path: string }) {
  const policies = {
    '/privacy': {
      title: 'Privacy policy',
      intro: 'This preview website does not collect orders or customer payment details. Browser local storage is used only to remember sample catalogue, bag, and wishlist choices.',
      sections: [
        ['Preview data', 'Sample product, bag, and wishlist data stays in the current browser. It is not submitted to a database.'],
        ['Payments and orders', 'No payment processing or real order collection is enabled. Before launch, Shopify and its applicable privacy terms must govern customer data and checkout.'],
        ['Launch update required', 'Approved business contact, data retention, analytics, cookies, and customer-data practices must be added before customer use.'],
      ],
    },
    '/terms': {
      title: 'Terms of use',
      intro: 'This is a product and brand preview, not an active retail store.',
      sections: [
        ['Preview catalogue', 'Product names, prices, inventory, media placeholders, and checkout interactions are sample data and may change.'],
        ['No purchase agreement', 'No real order, payment, cancellation, or purchase obligation is created by this preview.'],
        ['Launch update required', 'Approved sale, delivery, cancellation, refund, warranty, and intellectual-property terms must be added before taking orders.'],
      ],
    },
    '/shipping-returns': {
      title: 'Shipping & returns',
      intro: 'Shipping and return information will be published before the store accepts real orders.',
      sections: [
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
    id: '', name: '', category: 'Earrings', price: 0, compareAt: 0, inventory: 1, description: '', material: '', imageUrl: '', mediaType: 'photo', mediaUrl: '', featured: false, published: false, art: 'rose',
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
        <div className="form-grid"><label className="form-field">Collection<select value={form.category} onChange={(event) => updateField('category', event.target.value)}>{categories.filter((item) => item !== 'All pieces').map((item) => <option key={item}>{item}</option>)}</select></label><label className="form-field">Media type<select value={form.mediaType} onChange={(event) => updateField('mediaType', event.target.value as MediaType)}><option value="photo">Product photo</option><option value="video">Product video</option><option value="reel">Reel</option></select></label></div>
        <div className="form-grid"><label className="form-field">Price (INR)<input required type="number" min="0" step="1" value={form.price} onChange={(event) => updateField('price', Number(event.target.value))} /></label><label className="form-field">Compare-at price<input type="number" min="0" step="1" value={form.compareAt} onChange={(event) => updateField('compareAt', Number(event.target.value))} /></label></div>
        <div className="form-grid"><label className="form-field">Preview inventory<input type="number" min="0" step="1" value={form.inventory} onChange={(event) => updateField('inventory', Number(event.target.value))} /></label><label className="form-field">Material<input value={form.material} onChange={(event) => updateField('material', event.target.value)} placeholder="e.g. Gold-tone alloy" /></label></div>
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
    <footer className="site-footer"><div className="footer-top"><div className="footer-brand"><Link className="wordmark" to="/"><span>Nayanakriti</span><small>EVERY DESIGN HAS A STORY</small></Link><p>Adornment with a story to tell.<br />Made for the moments that become yours.</p></div><div className="footer-column"><p>EXPLORE</p><a href="#shop">Shop all</a><a href="#collections">Collections</a><a href="#story">Our story</a></div><div className="footer-column"><p>THE STUDIO</p><a href="#story">Opening in 2027</a><Link to="/shipping-returns">Shipping & returns</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></div><div className="footer-social"><p>CONTACT</p><a href="mailto:infokriti011@gmail.com"><span>infokriti011@gmail.com</span><ArrowRight size={14} /></a><small>Instagram will be added after the brand account is verified.</small></div></div><div className="footer-bottom"><span>© 2026 Nayanakriti · Every design has a story</span><span>{live ? 'Shopify catalogue · Secure Shopify checkout' : 'Preview site · Sample product data · Checkout disabled'}</span><span>India <span className="footer-dot">·</span> INR ₹</span></div></footer>
  );
}

export default App;

