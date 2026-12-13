import type { MediaType, Product } from './catalog';

const shopDomain = import.meta.env.VITE_SHOPIFY_STORE_DOMAIN?.trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
const storefrontToken = import.meta.env.VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN?.trim();
const apiVersion = '2026-10';

export const shopifyConfigured = Boolean(shopDomain && storefrontToken);

const endpoint = shopDomain ? `https://${shopDomain}/api/${apiVersion}/graphql.json` : '';

const productsQuery = `
  query StorefrontProducts {
    products(first: 100) {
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
        variants(first: 50) {
          nodes {
            id
            availableForSale
            quantityAvailable
            price { amount currencyCode }
            compareAtPrice { amount currencyCode }
          }
        }
      }
    }
  }
`;

const createCartMutation = `
  mutation StorefrontCreateCart($lines: [CartLineInput!]!) {
    cartCreate(input: { lines: $lines }) {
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
    throw new Error('Shopify is not configured.');
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': storefrontToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Shopify request failed (${response.status}).`);
  }

  const result = await response.json() as GraphQLResponse<T>;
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

export async function fetchShopifyProducts(): Promise<Product[]> {
  const data = await storefrontRequest<{
    products: {
      nodes: Array<{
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
        variants: { nodes: Array<{
          id: string;
          availableForSale: boolean;
          quantityAvailable: number | null;
          price: { amount: string; currencyCode: string };
          compareAtPrice: { amount: string; currencyCode: string } | null;
        }> };
      }>;
    };
  }>(productsQuery);

  return data.products.nodes.flatMap((item) => {
    const variant = item.variants.nodes.find((candidate) => candidate.availableForSale) ?? item.variants.nodes[0];
    if (!variant) return [];

    const category = categoryFor(item.productType, item.tags);
    const video = item.media.nodes.find((media) => media.mediaContentType === 'VIDEO');
    const mediaUrl = video?.sources?.find((source) => source.mimeType?.startsWith('video/'))?.url ?? '';
    const mediaType: MediaType = mediaUrl ? 'video' : 'photo';
    const imageUrl = item.featuredImage?.url ?? item.images.nodes[0]?.url ?? video?.previewImage?.url ?? '';
    const availableQuantity = variant.quantityAvailable ?? (variant.availableForSale ? 99 : 0);

    return [{
      id: variant.id,
      name: item.title,
      category,
      price: Number(variant.price.amount),
      compareAt: Number(variant.compareAtPrice?.amount ?? 0),
      inventory: item.availableForSale ? Math.max(availableQuantity, 0) : 0,
      description: item.description,
      material: item.tags.join(' · '),
      imageUrl,
      mediaType,
      mediaUrl,
      currencyCode: variant.price.currencyCode,
      source: 'shopify',
      featured: false,
      published: true,
      art: artworkFor(category),
    }];
  });
}

export async function createShopifyCheckout(lines: Array<{ merchandiseId: string; quantity: number }>) {
  const data = await storefrontRequest<{
    cartCreate: {
      cart: { checkoutUrl: string } | null;
      userErrors: Array<{ field: string[] | null; message: string }>;
    };
  }>(createCartMutation, { lines });

  const result = data.cartCreate;
  if (result.userErrors.length) {
    throw new Error(result.userErrors.map((error) => error.message).join(' '));
  }
  if (!result.cart?.checkoutUrl) {
    throw new Error('Shopify did not return a checkout link.');
  }
  return result.cart.checkoutUrl;
}

/* ---------- Customer authentication ---------- */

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

