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

- Product browsing (all variants, paginated catalogue), collection filters, search, sorting, product detail dialog with variant + quantity picker, wishlist, and a stock-aware shopping bag.
- Premium and Affordable / Everyday price sub-categories. Crafted for Her is the initial launch; Crafted for Him, Crafted in pairs and Bridal Crafts are marked coming soon with a waitlist dialog.
- A persistent Newly Crafted session featuring the newest four additions. Adding a design moves it into the session and removes only the oldest session entry; the full catalogue and every category listing keep all pieces until manually removed.
- A Care & Craft session covering everyday wear, storage/packing, and gentle polishing/repair guidance for imitation jewellery.
- Product photo and video/reel media from Shopify; the local preview editor accepts public media URLs.
- Customer accounts: sign-in/sign-up, password recovery, saved session, and order history. New stores use Shopify's Customer Account API (redirect to Shopify, back via `/account/callback`); legacy classic accounts use Storefront API tokens.
- A separate `/admin` studio (password from `VITE_ADMIN_PASSWORD`). In preview mode it edits the local sample catalogue; once Shopify is connected it becomes read-only and links to Shopify Admin, where products, orders and payouts are managed.
- Responsive layouts for storefront and admin.

Without Shopify variables the site runs as a preview: sample catalogue in `localStorage`, preview checkout creating local orders (visible in `/admin` → Orders), and no payments. Bank/payment details never touch this codebase — payouts are configured entirely inside Shopify (below).

## Go live (bank account + paid Shopify plan)

The code needs no changes after these Shopify-side steps — just set the env vars and redeploy:

1. **Choose a paid Shopify plan** (Settings → Plan) so hosted checkout, payments and customer accounts unlock.
2. **Add your bank account for payouts**: Shopify Admin → Settings → Payments → activate Shopify Payments (or connect Razorpay/another gateway), complete identity verification, and add the bank account that receives payouts. Configure shipping zones/rates (Settings → Shipping and delivery), taxes (Settings → Taxes and duties), and returns.
3. **Add the real catalogue** in Shopify Admin (products, variants, prices, inventory, photos/videos). Tag a product `featured` to pin it first; set product type/tags to Earrings/Necklaces/Sets/Bangles/Rings for collection filters.
4. **Create a public Storefront API token**: Settings → Headless → enable Storefront API access with product, inventory and cart/checkout scopes. Copy the domain + token into `.env.local` (see `.env.example`).
5. **Customer accounts (new stores)**: Settings → Customer accounts → use new customer accounts; then Apps → Develop apps → create a Customer Account API app, copy its Client ID to `VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID`, and register redirect URI `https://www.nayanakriti.com/account/callback` (plus your preview origin while testing). Legacy stores work without this via classic customer tokens.
6. **Set the studio password** `VITE_ADMIN_PASSWORD`, then deploy: locally `npm run build`, or for GitHub Pages add repo variable `SHOPIFY_STORE_DOMAIN` and secrets `SHOPIFY_STOREFRONT_ACCESS_TOKEN` + `ADMIN_PASSWORD` (optional vars: `SHOPIFY_API_VERSION`, `SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID`) and rerun **Deploy to GitHub Pages**.
7. **Policies**: review Privacy/Terms/Shipping pages (they switch to live wording automatically once the catalogue loads) and mirror them in Shopify Admin → Settings → Policies.

Once the Storefront API variables are present and the build redeploys, the storefront loads the live catalogue, the bag checks out through Shopify's hosted checkout (payments settle to your bank via Shopify Payments), customers see their Shopify orders under their account, and `/admin` becomes a read-only status view.
