# WYLDERNESS Frontend

An outdoor storefront built with React, TypeScript, Vite, Tailwind CSS and Redux Toolkit. The frontend and [backend](https://github.com/Harsh16Bhardwaj/WYLDNERNESS-backend) are independent repositories, typically checked out as sibling folders.

## Run locally

Requires Node.js 22. Start the backend on port 4000, then run in this repository:

```powershell
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173) or [the shop](http://localhost:5173/shop). Vite proxies `/api` to `http://localhost:4000`; use `localhost` consistently for cookie authentication. No frontend environment file is required for the default setup.

Optional settings are documented in `.env.example`: `VITE_API_BASE_URL`, `VITE_SUPPORT_PHONE` and `VITE_SUPPORT_EMAIL`. Frontend environment values are public; never put backend secrets here. `npm run preview` does not provide the development API proxy.

## Implemented

- Registration, login, restored sessions, logout and email-code password recovery.
- Optional Explorer Profile onboarding and account preference editing.
- Catalogue navigation, category browsing, product galleries and colour/size selection.
- URL-driven search and filters, browser-side sorting, debouncing and stale-request protection.
- Explicit loading, error and empty states; responsive navigation and filter drawer.

- Guest bag with validated localStorage persistence, a shared navbar count, desktop drawer, mobile bar and full cart page.
- Backend cart quotes, discoverable coupons and explicit price/availability issue handling.
- Saved addresses, guided COD checkout and idempotent order creation with purchase snapshots.
- Order confirmation/history/details and persisted simulated tracking with polling and a real manual advance API action.

Reviews and logistics are explicitly fictional. No real payment or shipment occurs. Guest checkout redirects use a validated internal destination and preserve the bag through login, registration and optional onboarding.

Latest local checks: typecheck, **42 tests across seven suites**, and production build passed. Desktop Add to Bag, drawer and cart review were checked in Chrome. The full remaining browser/mobile flow and backend process-restart smoke test are pending. Deployment remains blocked until durable writable backend storage and production cookie/concurrency behavior are verified.

## Source layout

```text
src/app/                       Router, store and typed Redux hooks
src/pages/                     Page components and form submission
src/features/auth/             Public session state and form validation
src/features/preferences/      Explorer choices and presentation mappings
src/features/navigation/       Remote catalogue navigation state
src/features/products/         Remote products, URL filters and sorting
src/features/cart/             Bag state, persistence and current quote lifecycle
src/features/addresses/        Private saved addresses
src/features/orders/           Purchase, history and tracking request state
src/components/                Shared forms, navigation and product/shop UI
src/layouts/                   Store, account and authentication layouts
src/lib/                       API client, currency and safe redirects
src/styles.css                 Tailwind theme and shared styles
public/                        Brand, product and editorial assets
tests/                         All test suites, fixtures and test configuration
```

Follow a page's event handler into its feature slice and then `src/lib/api-client.ts`. Passwords and recovery codes stay in local form state and go directly to the API. Redux stores public session information and remote catalogue state. Committed browsing values live in the URL; sorting stays in the browser.

`explorer-options.json` is presentation data, not a product catalogue. The API owns products, current stock and prices. The preference test fixture records the canonical v2.1.0 activity/condition/season/duration identifiers so frontend tests do not require a backend checkout.

## Verification

```powershell
npm run typecheck
npm test
npm run build
# Or all three:
npm run check
```

Tests and test configuration are under `tests/`; production source contains no test files. Builds output to ignored `dist/`. Dependencies, environment files, planning documents and reference collections are excluded from Git.

The photographic composition follows the [selected visual reference](https://offgrid-field-store.sagecormorant.chatgpt.site/). The supplied WYLDERNESS ridge identity and product metadata are preserved. Editorial mountain/camp images were supplied through that reference's public assets.
