import type { MediaType, PriceTier, Product, ProductVariant } from './catalog';

function cleanDomain(raw?: string): string {
  return (raw ?? '')
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '');
}

export const shopDomain = cleanDomain(import.meta.env.VITE_SHOPIFY_STORE_DOMAIN);
const storefrontToken = import.meta.env.VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN?.trim();
// Pinned quarterly Storefront API version; override per store if Shopify sunsets it.
export const apiVersion = import.meta.env.VITE_SHOPIFY_API_VERSION?.trim() || '2025-10';
const customerAccountClientId = import.meta.env.VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID?.trim() || '';

export const shopifyConfigured = Boolean(shopDomain && storefrontToken);
/** New customer accounts (default on stores created since 2025) use the Customer Account API OAuth flow. */
export const customerAccountConfigured = Boolean(shopDomain && customerAccountClientId);

export const shopifyAdminUrl = shopDomain ? `https://${shopDomain}/admin` : '';
export function shopifyHostedAccountUrl(path = ''): string {
  return shopDomain ? `https://${shopDomain}/account${path}` : '';
}

const endpoint = shopDomain ? `https://${shopDomain}/api/${apiVersion}/graphql.json` : '';

const productsQuery = `
  query StorefrontProducts($cursor: String) {
    products(first: 50, after: $cursor) {
      pageInfo { hasNextPage endCursor }
      nodes {
        id
        title
        description
        productType
        tags
        availableForSale
        featuredImage { url altText }
        images(first: 10) { nodes { url altText } }
        media(first: 10) {
          nodes {
            mediaContentType
            previewImage { url altText }
            ... on Video { sources { url mimeType } }
          }
        }
        options { name values }
        variants(first: 50) {
          nodes {
            id
            title
            availableForSale
            quantityAvailable
            selectedOptions { name value }
            price { amount currencyCode }
            compareAtPrice { amount currencyCode }
          }
        }
      }
    }
  }
`;

const createCartMutation = `
  mutation StorefrontCreateCart($lines: [CartLineInput!]!, $buyerIdentity: CartBuyerIdentityInput) {
    cartCreate(input: { lines: $lines, buyerIdentity: $buyerIdentity }) {
      cart { checkoutUrl }
      userErrors { field message }
    }
  }
`;

type GraphQLResponse<T> = {
  data?: T;
  errors?: Array<{ message: string }>;
};

async function storefrontRequest<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  if (!shopDomain || !storefrontToken) {
    throw new Error('Shopify is not configured. Set VITE_SHOPIFY_STORE_DOMAIN and VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN, then rebuild the site.');
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': storefrontToken,
    },
    body: JSON.stringify({ query, variables }),
  }).catch(() => {
    throw new Error('Could not reach Shopify. Check the store domain and your connection.');
  });

  if (!response.ok) {
    throw new Error(`Shopify request failed (${response.status}). Check the Storefront API token and API version (${apiVersion}).`);
  }

  const result = (await response.json()) as GraphQLResponse<T>;
  if (result.errors?.length) {
    throw new Error(result.errors.map((error) => error.message).join(' '));
  }
  if (!result.data) {
    throw new Error('Shopify returned no data. Check the Storefront API configuration.');
  }
  return result.data;
}

function categoryFor(productType: string, tags: string[]) {
  const supported = ['Earrings', 'Necklaces', 'Sets', 'Bangles', 'Rings'];
  const category = [productType, ...tags].find((value) =>
    supported.some((item) => item.toLowerCase() === value.toLowerCase()),
  );
  return supported.find((item) => item.toLowerCase() === category?.toLowerCase()) ?? (productType || 'Jewellery');
}

function artworkFor(category: string) {
  const artwork: Record<string, string> = {
    Earrings: 'rose',
    Necklaces: 'jade',
    Sets: 'peach',
    Bangles: 'coral',
    Rings: 'lilac',
  };
  return artwork[category] ?? 'rose';
}

type ShopifyProductNode = {
  id: string;
  title: string;
  description: string;
  productType: string;
  tags: string[];
  availableForSale: boolean;
  featuredImage: { url: string; altText?: string | null } | null;
  images: { nodes: Array<{ url: string; altText?: string | null }> };
  media: { nodes: Array<{
    mediaContentType: string;
    previewImage: { url: string; altText?: string | null } | null;
    sources?: Array<{ url: string; mimeType?: string | null }>;
  }> };
  options: Array<{ name: string; values: string[] }>;
  variants: { nodes: Array<{
    id: string;
    title: string;
    availableForSale: boolean;
    quantityAvailable: number | null;
    selectedOptions: Array<{ name: string; value: string }>;
    price: { amount: string; currencyCode: string };
    compareAtPrice: { amount: string; currencyCode: string } | null;
  }> };
};

type ProductsResponse = {
  products: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: ShopifyProductNode[] };
};

export async function fetchShopifyProducts(): Promise<Product[]> {
  const products: Product[] = [];
  let cursor: string | null = null;

  // Page through the whole catalogue (cursor pagination, capped at 500 products).
  for (let page = 0; page < 10; page += 1) {
    const data: ProductsResponse = await storefrontRequest<ProductsResponse>(productsQuery, { cursor });

    for (const item of data.products.nodes) {
      const variants: ProductVariant[] = item.variants.nodes.map((variant) => {
        const availableQuantity = variant.quantityAvailable ?? (variant.availableForSale ? 99 : 0);
        return {
          id: variant.id,
          title: variant.title,
          price: Number(variant.price.amount),
          compareAt: Number(variant.compareAtPrice?.amount ?? 0),
          currencyCode: variant.price.currencyCode,
          inventory: variant.availableForSale ? Math.max(availableQuantity, 0) : 0,
          availableForSale: variant.availableForSale,
          selectedOptions: variant.selectedOptions.map((option) => ({
            name: option.name,
            value: option.value,
          })),
        };
      });
      const variant = variants.find((candidate) => candidate.availableForSale) ?? variants[0];
      if (!variant) continue;

      const category = categoryFor(item.productType, item.tags);
      const tierTag = item.tags.find((tag) => {
        const value = tag.toLowerCase();
        return value === 'premium' || value === 'affordable';
      });
      const tier: PriceTier = tierTag === 'premium' ? 'premium'
        : tierTag === 'affordable' ? 'affordable'
          : variant.price >= 1500 ? 'premium' : 'affordable';
      const video = item.media.nodes.find((media) => media.mediaContentType === 'VIDEO');
      const mediaUrl = video?.sources?.find((source) => source.mimeType?.startsWith('video/'))?.url ?? '';
      const mediaType: MediaType = mediaUrl ? 'video' : 'photo';
      const imageUrl = item.featuredImage?.url ?? item.images.nodes[0]?.url ?? video?.previewImage?.url ?? '';

      products.push({
        id: variant.id,
        name: item.title,
        category,
        price: variant.price,
        compareAt: variant.compareAt,
        inventory: variants.filter((other) => other.id !== variant.id).reduce((sum, other) => sum + other.inventory, 0) + variant.inventory,
        description: item.description,
        material: item.tags.join(' · '),
        imageUrl,
        mediaType,
        mediaUrl,
        currencyCode: variant.currencyCode,
        source: 'shopify',
        featured: item.tags.some((tag) => tag.toLowerCase() === 'featured'),
        published: true,
        art: artworkFor(category),
        tier,
        variants,
        options: item.options.filter((option) => option.name.toLowerCase() !== 'title').map((option) => ({
          name: option.name,
          values: option.values,
        })),
      });
    }

    if (!data.products.pageInfo.hasNextPage || !data.products.pageInfo.endCursor) break;
    cursor = data.products.pageInfo.endCursor;
  }

  return products;
}

export async function createShopifyCheckout(
  lines: Array<{ merchandiseId: string; quantity: number }>,
  customerAccessToken?: string | null,
) {
  const data = await storefrontRequest<{
    cartCreate: {
      cart: { checkoutUrl: string } | null;
      userErrors: Array<{ field: string[] | null; message: string }>;
    };
  }>(createCartMutation, {
    lines,
    buyerIdentity: customerAccessToken ? { customerAccessToken } : null,
  });

  const result = data.cartCreate;
  if (result.userErrors.length) {
    throw new Error(result.userErrors.map((error) => error.message).join(' '));
  }
  if (!result.cart?.checkoutUrl) {
    throw new Error('Shopify did not return a checkout link.');
  }
  return result.cart.checkoutUrl;
}

/* ---------- Customer profile (shared by classic + Customer Account API) ---------- */

export type ShopifyCustomerOrder = {
  id: string;
  name: string;
  date: string;
  status: string;
  total: number;
  currencyCode: string;
};

export type ShopifyCustomerProfile = {
  id: string;
  email: string;
  name: string;
  orders: ShopifyCustomerOrder[];
};

/* ---------- Classic customer accounts (legacy stores) ---------- */

const customerCreateMutation = `
  mutation CustomerCreate($input: CustomerCreateInput!) {
    customerCreate(input: $input) {
      customer { id email firstName lastName }
      customerUserErrors { code field message }
    }
  }
`;

const customerAccessTokenCreateMutation = `
  mutation CustomerAccessTokenCreate($input: CustomerAccessTokenCreateInput!) {
    customerAccessTokenCreate(input: $input) {
      customerAccessToken { accessToken expiresAt }
      customerUserErrors { code field message }
    }
  }
`;

const customerAccessTokenDeleteMutation = `
  mutation CustomerAccessTokenDelete($customerAccessTokenId: ID!) {
    customerAccessTokenDelete(customerAccessTokenId: $customerAccessTokenId) {
      deletedUserErrors { code field message }
    }
  }
`;

const customerRecoverMutation = `
  mutation CustomerRecover($email: String!) {
    customerRecover(email: $email) {
      customerUserErrors { code field message }
    }
  }
`;

const customerQuery = `
  query StorefrontCustomer($customerAccessToken: String!) {
    customer(customerAccessToken: $customerAccessToken) {
      id
      email
      firstName
      lastName
      orders(first: 20, sortKey: PROCESSED_AT, reverse: true) {
        nodes {
          id
          name
          processedAt
          financialStatus
          fulfillmentStatus
          totalPrice { amount currencyCode }
        }
      }
    }
  }
`;

type CustomerOrderNode = {
  id: string;
  name: string;
  processedAt: string | null;
  financialStatus: string | null;
  fulfillmentStatus: string | null;
  totalPrice: { amount: string; currencyCode: string } | null;
};

function mapOrders(nodes: CustomerOrderNode[] | undefined): ShopifyCustomerOrder[] {
  return (nodes ?? []).map((order) => ({
    id: order.id,
    name: order.name,
    date: order.processedAt ?? '',
    status: [order.financialStatus, order.fulfillmentStatus].filter(Boolean).join(' · ').toLowerCase(),
    total: Number(order.totalPrice?.amount ?? 0),
    currencyCode: order.totalPrice?.currencyCode ?? 'INR',
  }));
}

export type ShopifyCustomer = {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
};

export async function shopifyCustomerSignup(email: string, password: string, firstName = '', lastName = ''): Promise<ShopifyCustomer> {
  const data = await storefrontRequest<{
    customerCreate: {
      customer: { id: string; email: string; firstName: string | null; lastName: string | null } | null;
      customerUserErrors: Array<{ code: string | null; field: string[] | null; message: string }>;
    };
  }>(customerCreateMutation, { input: { email, password, firstName, lastName } });

  const result = data.customerCreate;
  if (result.customerUserErrors.length) {
    throw new Error(result.customerUserErrors.map((e) => e.message).join(' '));
  }
  if (!result.customer) {
    throw new Error('Shopify did not return a customer.');
  }
  return {
    id: result.customer.id,
    email: result.customer.email,
    firstName: result.customer.firstName ?? undefined,
    lastName: result.customer.lastName ?? undefined,
  };
}

export async function shopifyCustomerLogin(email: string, password: string): Promise<string> {
  const data = await storefrontRequest<{
    customerAccessTokenCreate: {
      customerAccessToken: { accessToken: string; expiresAt: string } | null;
      customerUserErrors: Array<{ code: string | null; field: string[] | null; message: string }>;
    };
  }>(customerAccessTokenCreateMutation, { input: { email, password } });

  const result = data.customerAccessTokenCreate;
  if (result.customerUserErrors.length) {
    throw new Error(result.customerUserErrors.map((e) => e.message).join(' '));
  }
  if (!result.customerAccessToken?.accessToken) {
    throw new Error('Shopify did not return an access token.');
  }
  try {
    sessionStorage.setItem('nayanakriti.customer.token', result.customerAccessToken.accessToken);
  } catch {}
  return result.customerAccessToken.accessToken;
}

export async function fetchShopifyCustomer(token: string): Promise<ShopifyCustomerProfile> {
  const data = await storefrontRequest<{
    customer: (ShopifyCustomer & { orders?: { nodes: CustomerOrderNode[] } }) | null;
  }>(customerQuery, { customerAccessToken: token });

  if (!data.customer) {
    throw new Error('Shopify customer session has expired. Please sign in again.');
  }
  const name = [data.customer.firstName, data.customer.lastName].filter(Boolean).join(' ').trim();
  return {
    id: data.customer.id,
    email: data.customer.email,
    name: name || data.customer.email.split('@')[0],
    orders: mapOrders(data.customer.orders?.nodes),
  };
}

export async function shopifyCustomerLogout(): Promise<void> {
  const token = getCustomerAccessToken();
  if (token) {
    try {
      await storefrontRequest<{
        customerAccessTokenDelete: {
          deletedUserErrors: Array<{ code: string | null; field: string[] | null; message: string }>;
        };
      }>(customerAccessTokenDeleteMutation, { customerAccessTokenId: token });
    } catch {
      // Ignore errors on logout — clear local state regardless
    }
  }
  clearCustomerAccountTokens();
  try {
    sessionStorage.removeItem('nayanakriti.customer.token');
  } catch {}
}

export function getCustomerAccessToken(): string | null {
  try {
    return sessionStorage.getItem('nayanakriti.customer.token');
  } catch {
    return null;
  }
}

export async function shopifyCustomerRecover(email: string): Promise<void> {
  const data = await storefrontRequest<{
    customerRecover: {
      customerUserErrors: Array<{ code: string | null; field: string[] | null; message: string }>;
    };
  }>(customerRecoverMutation, { email });

  if (data.customerRecover.customerUserErrors.length) {
    throw new Error(data.customerRecover.customerUserErrors.map((e) => e.message).join(' '));
  }
}

/* ---------- Customer Account API (new customer accounts, OAuth + PKCE) ---------- */

const caTokensKey = 'nayanakriti.ca.tokens.v1';
const caVerifierKey = 'nayanakriti.ca.verifier';
const caStateKey = 'nayanakriti.ca.state';
const caNonceKey = 'nayanakriti.ca.nonce';

type CaTokens = {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  idToken?: string;
};

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(bytes = 32): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

async function sha256Base64Url(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return base64Url(new Uint8Array(digest));
}

export function customerAccountRedirectUri(): string {
  return `${window.location.origin}/account/callback`;
}

/** Redirects to Shopify-hosted sign-in / account creation (new customer accounts). */
export async function beginShopifyCustomerLogin(email?: string): Promise<void> {
  if (!shopDomain || !customerAccountClientId) {
    throw new Error('Customer accounts are not configured. Set VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID.');
  }
  const verifier = randomString(64);
  const state = randomString(32);
  const nonce = randomString(32);
  const challenge = await sha256Base64Url(verifier);
  try {
    sessionStorage.setItem(caVerifierKey, verifier);
    sessionStorage.setItem(caStateKey, state);
    sessionStorage.setItem(caNonceKey, nonce);
  } catch {}

  const params = new URLSearchParams({
    client_id: customerAccountClientId,
    response_type: 'code',
    redirect_uri: customerAccountRedirectUri(),
    scope: 'openid email customer-account-api:full',
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });
  if (email?.trim()) params.set('login_hint', email.trim());

  window.location.assign(`https://${shopDomain}/customer_authentication/oauth/authorize?${params.toString()}`);
}

async function exchangeCaToken(body: URLSearchParams): Promise<CaTokens> {
  const response = await fetch(`https://${shopDomain}/customer_authentication/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!response.ok) {
    throw new Error(`Shopify sign-in failed (${response.status}). Please try again.`);
  }
  const json = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    id_token?: string;
  };
  if (!json.access_token) {
    throw new Error('Shopify did not return an access token. Please try again.');
  }
  const tokens: CaTokens = {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    idToken: json.id_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
  };
  try {
    localStorage.setItem(caTokensKey, JSON.stringify(tokens));
  } catch {}
  return tokens;
}

/** Call on /account/callback. Exchanges the OAuth code and returns the customer profile. */
export async function completeShopifyCustomerLogin(): Promise<ShopifyCustomerProfile> {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const state = params.get('state');
  const storedState = sessionStorage.getItem(caStateKey);
  const verifier = sessionStorage.getItem(caVerifierKey);
  try {
    sessionStorage.removeItem(caStateKey);
    sessionStorage.removeItem(caNonceKey);
    sessionStorage.removeItem(caVerifierKey);
  } catch {}
  if (!code || !verifier || !state || state !== storedState) {
    throw new Error('Shopify sign-in could not be verified. Please sign in again.');
  }
  await exchangeCaToken(new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: customerAccountClientId,
    code,
    redirect_uri: customerAccountRedirectUri(),
    code_verifier: verifier,
  }));
  const profile = await fetchCustomerAccountProfile();
  if (!profile) {
    throw new Error('Signed in, but your Shopify profile could not be loaded.');
  }
  return profile;
}

function readCaTokens(): CaTokens | null {
  try {
    const raw = localStorage.getItem(caTokensKey);
    return raw ? (JSON.parse(raw) as CaTokens) : null;
  } catch {
    return null;
  }
}

export function clearCustomerAccountTokens(): void {
  try {
    localStorage.removeItem(caTokensKey);
  } catch {}
}

export function hasCustomerAccountSession(): boolean {
  return Boolean(readCaTokens()?.accessToken);
}

async function getValidCaAccessToken(): Promise<string | null> {
  const tokens = readCaTokens();
  if (!tokens?.accessToken) return null;
  if (tokens.expiresAt > Date.now() + 60_000) return tokens.accessToken;
  if (!tokens.refreshToken || !customerAccountClientId) return null;
  try {
    const refreshed = await exchangeCaToken(new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: customerAccountClientId,
      refresh_token: tokens.refreshToken,
    }));
    return refreshed.accessToken;
  } catch {
    clearCustomerAccountTokens();
    return null;
  }
}

function decodeIdTokenClaims(idToken?: string): Record<string, unknown> {
  if (!idToken) return {};
  try {
    const payload = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

const customerAccountCustomerQuery = `
  query CustomerAccountCustomer {
    customer {
      id
      displayName
      firstName
      lastName
      emailAddress { emailAddress }
      orders(first: 20, sortKey: PROCESSED_AT, reverse: true) {
        nodes {
          id
          name
          processedAt
          financialStatus
          fulfillmentStatus
          totalPrice { amount currencyCode }
        }
      }
    }
  }
`;

/** Returns the signed-in Customer Account API profile (name, email, orders), or null when signed out. */
export async function fetchCustomerAccountProfile(): Promise<ShopifyCustomerProfile | null> {
  const accessToken = await getValidCaAccessToken();
  if (!accessToken || !shopDomain) return null;

  try {
    const response = await fetch(`https://${shopDomain}/customer-account-api/${apiVersion}/graphql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Customer-Access-Token': accessToken,
      },
      body: JSON.stringify({ query: customerAccountCustomerQuery }),
    });
    if (response.ok) {
      const result = (await response.json()) as GraphQLResponse<{
        customer?: (ShopifyCustomer & {
          displayName?: string | null;
          emailAddress?: { emailAddress: string } | null;
          orders?: { nodes: CustomerOrderNode[] };
        }) | null;
      }>;
      const customer = result.data?.customer;
      if (customer) {
        const email = customer.emailAddress?.emailAddress ?? customer.email ?? '';
        const name = customer.displayName
          ?? [customer.firstName, customer.lastName].filter(Boolean).join(' ').trim()
          ?? (email ? email.split('@')[0] : 'Customer');
        return { id: customer.id, email, name, orders: mapOrders(customer.orders?.nodes) };
      }
    }
  } catch {
    // Fall through to id_token claims below.
  }

  // Fallback: identity claims from the stored id_token.
  const claims = decodeIdTokenClaims(readCaTokens()?.idToken);
  const email = typeof claims.email === 'string' ? claims.email : '';
  const given = typeof claims.given_name === 'string' ? claims.given_name : '';
  const family = typeof claims.family_name === 'string' ? claims.family_name : '';
  const name = (typeof claims.name === 'string' && claims.name) || [given, family].filter(Boolean).join(' ').trim() || (email ? email.split('@')[0] : 'Customer');
  const sub = typeof claims.sub === 'string' ? claims.sub : 'shopify-customer';
  return { id: sub, email, name, orders: [] };
}
