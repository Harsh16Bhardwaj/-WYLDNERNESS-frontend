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
- Pending onboarding after login, first/last-name editing with Save/Cancel, and profile links to addresses/orders.
- Five editable trek checklists at `/checklist`, persisted in this browser without a checklist Redux slice. Packed/owned/priority/custom items are supported; needed store gear uses default variants and live API prices when added to the bag.
- Catalogue navigation, category browsing, product galleries and colour/size selection.
- URL-driven search and filters, browser-side sorting, debouncing and stale-request protection.
- Explicit loading, error and empty states; responsive navigation and filter drawer.

- Guest bag with validated localStorage persistence, a shared navbar count, desktop drawer, mobile bar and full cart page.
- Backend cart quotes, discoverable coupons and explicit price/availability issue handling.
- Saved addresses, guided COD checkout and idempotent order creation with purchase snapshots.
- Order confirmation/history/details and persisted simulated tracking with polling and a real manual advance API action.

Reviews and logistics are explicitly fictional. No real payment or shipment occurs. Guest checkout redirects use a validated internal destination and preserve the bag through login, registration and optional onboarding.

Latest verification: `npm run check` passed TypeScript checks, **56 tests across nine suites**, and the production build after the frontend readability cleanup. Tests cover profile edits, checklist persistence/default gear loading, onboarding completion/login redirects, auth isolation, search/filter/navigation interactions and the mocked purchase/tracking journey. A regression that redirected onboarding away before its completion screen was fixed. Generated CSS and visual assets were preserved. These component/DOM tests do not replace real-browser visual or deployed end-to-end verification.

Earlier S03 Chrome checks covered desktop Add to Bag, drawer and cart review. The backend now persists through Prisma/Neon and passed its own 80-test regression run. Remaining release work includes production routing/cookies, deployed purchase verification and the full browser/mobile review.

## Source layout

```text
src/main.tsx                   React entry point and Redux Provider
src/router.tsx                 Application routes
src/redux/store.ts             Shared store and cart persistence wiring
src/redux/hooks.ts             Typed Redux hooks
src/redux/slices/              Auth, navigation, products, cart, addresses and orders
src/pages/                     Existing pages grouped by auth/account/shop/checkout/treks
src/features/auth/             Route guards and form validation
src/features/preferences/      Explorer choices and presentation mappings
src/features/products/         Product types, URL filters and sorting
src/features/cart/             Bag types, shared item mapping, browser storage and quote lifecycle hook
src/features/addresses/        Saved address types
src/features/orders/           Order and tracking types
src/features/checklist/        Trek templates and browser storage
src/components/                Shared forms, navigation and product/shop UI
src/layouts/                   Store, account and authentication layouts
src/lib/                       API client, currency and safe redirects
src/styles.css                 Tailwind theme and shared styles
public/                        Brand, product and editorial assets
tests/                         All test suites, fixtures and test configuration
```

Follow a page's event handler into `src/redux/slices/` and then `src/lib/api-client.ts`. Passwords and recovery codes stay in local form state and go directly to the API. Redux stores public session information, remote catalogue data and commerce state. Committed browsing values live in the URL; sorting stays in the browser. The bag's items and coupon code are restored from and saved to localStorage through `src/features/cart/storage.ts`.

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

## Page folders

Existing page implementations are grouped under pages/auth (login, recovery, onboarding), pages/account (profile, addresses, orders, tracking), pages/shop (catalogue and product), pages/checkout (bag and checkout) and pages/treks (packing checklist). Home and Help remain at the pages root. Router and test imports point directly to these locations. Page logic stays together as it was before the reverted component/hook extraction. OrdersPage still exports both order history and order detail; ProductPage retains its product experience and reviews.
