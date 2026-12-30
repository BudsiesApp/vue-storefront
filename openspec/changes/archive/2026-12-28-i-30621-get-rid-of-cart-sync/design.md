# Design

## Context

Magento owns the cart. An update can change a line's ID. A pull needs catalog data to render the lines.

## Goals / Non-Goals

Reuse `CartService`, Vuex and storage events. Magento merges guest and customer carts. Offline replay and simultaneous edits across tabs are out of scope.

## Decisions

**Writes.** `itemActions.ts` creates the first cart as needed. `CART_SAVE_ITEM` replaces the line matching the sent or returned ID, otherwise appends it. Saves and deletions replace the array so a running pull can detect the change.

In `store/actions/cart-request.ts`, `runCartRequest` discards responses for a replaced cart. `sendCartChange` pulls once for a missing line or lost response. Only `LostResponseError` lets `addItems` check the pulled cart: `productsEquals` must find exactly the previous quantity plus the added units. Both success paths call `afterAddToCart` once with the added units and `savedItem`.

**Pulls.** In `pullActions.ts`, `loadServerCart` connects a customer or loads a guest cart. `buildCartLines` batches ordinary SKUs and runs `getProductVariant` lookups in parallel. Before publishing a successful result, `pullServerCart` repeats the request if the array changed.

**Controls.** `cartUpdateDepth` counts active writes and pulls. `IS_CART_UPDATING` stays true until the last ends and `waitForCartUpdate` resolves. `isCartLocked` also covers waiting quantities. One timer triggers `flushPendingQuantities`, which reports errors per line and refreshes totals once if any quantity was saved.

**Totals.** `storedTotals` is for startup display only. A pull immediately marks totals as required. `refreshAfterChange` clears empty-cart totals or refreshes methods and totals. After success it handles a pending coupon and uses `hasTotalsItemsMismatch` to detect added or missing lines. A pull's own refresh skips this check.

## Risks / Trade-offs

Concurrent edits in two tabs can leave a stale local copy. If both an add response and its recovery pull fail, another click can add the product twice.

## Migration Plan

Deploy or roll back both changes together. At archive time, add “totals refresh” to `cart-line-coupon-offers` via its delta.
