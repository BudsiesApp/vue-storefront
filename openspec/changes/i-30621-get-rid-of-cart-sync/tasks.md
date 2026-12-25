# Tasks

## 1. Cart

- [x] 1.1 Replace item reconciliation, marks and hashes with direct writes. Cover repeat adds, changed IDs and confirmed deletion in `cart-changes.spec.ts`.
- [x] 1.2 Separate cart creation from loading in `loadServerCart` and `pullActions.ts`. Cover customer and guest startup, product lookup, stored-line fallback and empty pulls.
- [x] 1.3 Handle rejection, missing carts, lost responses and late item results in one request helper. Cover messages, pull counts and cart replacement.
- [x] 1.4 Expose `isCartUpdating` and `waitForCartUpdate`. Cover the shared quantity delay, sequential requests and continuation after a rejected line.
- [x] 1.5 Refresh totals after changes and pulls. Cover matching stored totals, extra server lines and express payment after a failed pull.

## 2. Integrations

- [x] 2.1 Keep the storage listener for cart ID, items, totals and pending coupon. Remove the obsolete hash from storage handling.
- [x] 2.2 Flush quantities and handle pending coupons on checkout entry. Cover an in-flight write and coupon timing in `checkout-entry-flow.spec.ts`.
- [x] 2.3 Update gift cards, Re-order, coupon controls and promotions. Cover gift card payloads and stopping the production spot countdown on a save or pull.
- [x] 2.4 Update GTM to use the saved line. Cover added units, prices, rejected requests and confirmed removals in `add-to-cart.spec.ts`.

## 3. Verification

- [x] 3.1 Run the full round with the theme: `yarn lint`, `yarn test:unit:core` and `yarn test:unit:maintained`.
- [x] 3.2 Check cart changes, tabs, error messages, coupons, checkout and GTM in the browser.
