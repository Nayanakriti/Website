# Security Policy

## Reporting a vulnerability

Please report suspected vulnerabilities privately to the domain owner. Do not publish payment details, API secrets, customer data, or personal information.

## Supported surface

This repository contains a static storefront preview and local-only Studio preview. `/admin` is disabled in production builds and must not be used for real customer or order data.

## Secrets

No credentials, API keys, payment secrets, or customer data belong in this repository or browser-side code. Use Shopify hosted checkout and server-side integrations for production commerce.
