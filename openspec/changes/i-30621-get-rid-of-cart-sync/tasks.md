# Tasks

## 1. Cart

- [x] 1.1 Replace reconciliation and hashes with direct writes. Cover repeat adds, changed IDs and confirmed deletion.
- [x] 1.2 Separate startup from creation. Batch SKU searches and parallelize variant lookups in `buildCartLines`; cover stored-line fallback.
- [x] 1.3 Move requests into `store/actions/` and type `CartAddResult` and `SavedCartItem`. Cover lost adds, line and cart 404s, rejection and logout.
- [x] 1.4 Count active operations and repeat stale pulls. Cover overlapping adds and pulls in `cart-changes.spec.ts`.
- [x] 1.5 Send waiting quantities sequentially. Cover the shared delay and continuation after rejection.
- [x] 1.6 Check item IDs both ways after refreshing totals. Cover added and missing lines, failed refreshes and express readiness.

## 2. Integrations

- [x] 2.1 Retain storage events for cart ID, lines, totals and pending coupon. Check `storedTotals` against the displayed cart.
- [x] 2.2 Cover quantity and coupon timing in `checkout-entry-flow.spec.ts`.
- [x] 2.3 Use `isCartLocked` for gift cards, Re-order and coupon controls. Remove unused item actions and payload fields.
- [x] 2.4 Report confirmed actions to GTM. Cover quantities, prices and removals in `add-to-cart.spec.ts`.
- [x] 2.5 Move the countdown to `afterAddToCart`. Cover custom and standard products in `production-spot-countdown.spec.ts`.

## 3. Verification

- [ ] 3.1 Run the final round with the theme: `yarn lint`, `yarn test:unit:core` and `yarn test:unit:maintained`.
- [x] 3.2 Check cart changes, tabs, error messages, coupons, checkout and GTM in the browser.
