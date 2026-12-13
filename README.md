# Nayanakriti storefront preview

A responsive storefront prototype for Nayanakriti, styled around the gold-and-ivory `Logo/logo_1.jpeg` artwork. The home page and the separate `/admin` preview are ready to explore locally.

## Run locally

```sh
npm install
npm run dev
```

Open the URL Vite prints in the terminal. The production bundle can be checked with `npm run build`.

## Included in this preview

- Product browsing, collection filters, search, sorting, product detail dialog, wishlist, and a stock-aware shopping bag.
- Product photo, video, and reel placeholder treatments; the admin editor accepts public media URLs.
- A separate `/admin` screen for adding, editing, publishing, and removing sample products.
- Responsive layouts for storefront and admin.

The sample catalogue, cart, and wishlist are stored in the current browser's `localStorage`. This is a front-end preview, not a production commerce system. The admin screen has no authentication and must not be exposed as a real back office. Checkout is intentionally disabled; this app does not collect payment details, customer data, or live orders.

## Before launch

1. Create a Shopify development store from the Shopify Partner account. Use Shopify Admin for real products, inventory, customer accounts, policies, fulfilment, and order management.
2. Replace all sample products, prices, stock, copy, and media with approved brand content.
3. Connect the storefront to the Shopify Storefront API. Never put a Shopify Admin API secret in browser code. Use Shopify's hosted checkout for payments after the payment provider and bank details are configured in Shopify.
4. Configure shipping, tax, returns, privacy, terms, and contact information in Shopify before taking orders.
5. Deploy the site to a hosting provider, then point `www.nayanakkriti.com` and the apex domain to that provider and confirm HTTPS. DNS records depend on the chosen host, so they are not set here.

The logo spells the brand **Nayanakriti**, while the purchased hostname supplied for launch is **nayanakkriti.com**. Confirm that spelling difference is intentional before publishing marketing materials.
