# Nayanakriti storefront preview

A responsive storefront prototype for Nayanakriti, styled around the gold-and-ivory `Logo/logo_1.jpeg` artwork. The home page and the separate `/admin` preview are ready to explore locally.

## Run locally

```sh
npm install
npm run dev
```

Open the URL Vite prints in the terminal. The production bundle can be checked with `npm run build`.

## Connect Shopify

Create a Shopify development store from the Shopify Partner account, then create a public Storefront API access token with product-read, inventory-read, and cart-write access. The storefront uses Shopify's Storefront API to load products, prices, images, and video media, and creates a Shopify-hosted checkout cart. The current storefront uses the first available variant for each product; variant selection can be added once the real catalogue and its options are known.

For local development, copy `.env.example` to `.env.local` and set `VITE_SHOPIFY_STORE_DOMAIN` to the store's `*.myshopify.com` hostname and `VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN` to the **public Storefront API token**. Never use an Admin API token in browser code. The public Storefront token is included in the client bundle by design and must only have storefront scopes.

For GitHub Pages deployments, add repository Actions variable `SHOPIFY_STORE_DOMAIN` and Actions secret `SHOPIFY_STOREFRONT_ACCESS_TOKEN` under **Settings → Secrets and variables → Actions**, then rerun the `Deploy to GitHub Pages` workflow. Until both values are configured, the site continues to use its sample catalogue and checkout stays disabled.

## Included in this preview

- Product browsing, collection filters, search, sorting, product detail dialog, wishlist, and a stock-aware shopping bag.
- Product photo, video, and reel placeholder treatments; the admin editor accepts public media URLs.
- A separate `/admin` screen for adding, editing, publishing, and removing sample products.
- Responsive layouts for storefront and admin.

The sample catalogue, cart, and wishlist are stored in the current browser's `localStorage`. This is a front-end preview, not a production commerce system. The admin screen has no authentication and must not be exposed as a real back office. Checkout is intentionally disabled; this app does not collect payment details, customer data, or live orders.

## Before launch

1. Create a Shopify development store from the Shopify Partner account. Use Shopify Admin for real products, inventory, customer accounts, policies, fulfilment, and order management.
2. Replace all sample products, prices, stock, copy, and media with approved brand content.
3. Configure the public Storefront API variables described above. Never put a Shopify Admin API secret in browser code. Use Shopify's hosted checkout for payments after the payment provider and bank details are configured in Shopify.
4. Configure shipping, tax, returns, privacy, terms, and contact information in Shopify before taking orders.
5. Confirm the custom domain `www.nayanakriti.com` is resolving to GitHub Pages and HTTPS is enabled in repository Pages settings.
