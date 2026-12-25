# Design

## Context

Magento owns the cart. An update returns a line and can change its ID. A full pull returns quantities and options but needs catalog data to render products.

## Goals / Non-Goals

Reuse `CartService`, the catalog, Vuex and existing storage events. Keep the guest-to-customer merge on Magento. No offline replay or conflict resolution for simultaneous edits in two tabs.

## Decisions

### Apply the response to one line

`itemActions.ts` creates a cart ID on the first add if needed. For a repeat add, `productsEquals` finds the line and the request sends its ID and combined quantity. `CART_SAVE_ITEM` replaces a line matching the sent or returned ID, otherwise appends it. Deletion uses the exact ID. Only a confirmed add calls `afterAddToCart`, with the submitted quantity and `savedItem`.

`requestCurrentCart` compares the cart ID once after a write or pull so a late item response cannot repopulate the cart after logout. `sendCartChange` passes Magento's rejection text to the caller, clears and reconnects a missing cart, or pulls once on a lost response and reports the connection error.

### Replace the local copy on a pull

In `pullActions.ts`, `loadServerCart` connects a customer or loads the guest cart. `pullServerCart` fetches the lines, resolves ordinary products in one SKU search and calls `getProductVariant` for configurable lines. `toCartLine` applies Magento's fields to product data for both pulls and saves. The store publishes the resolved list in one mutation.

### Keep waiting quantities separate

`isCartUpdating` covers item requests and pulls. `cart/getIsAdding` also includes waiting quantities. The store keeps the last quantity per item ID and resets one shared one-second timer. `flushPendingQuantities` sends the lines in sequence, reports errors per line and starts one totals refresh after the batch. `waitForCartUpdate` observes the flag; `waitForIdle` also covers connections, pending quantities, coupons and totals.

### Refresh totals separately

`refreshAfterChange` clears totals for an empty cart. Otherwise it runs the existing methods and totals refresh, then checks for a pending coupon after success. An add with a pending coupon and an option edit wait for this work. Checkout flushes quantities, handles any pending coupon and runs its own entry refresh.

Stored totals are for startup display only. A pull marks fresh totals as required before requesting items, so a failed pull leaves the cart visible and express payment blocked.

## Risks / Trade-offs

Concurrent edits in two tabs can leave a stale local copy. If both an add response and its recovery pull fail, another click can add the product twice.

## Migration Plan

Deploy or roll back the app and theme together. At archive time, apply the `cart-line-coupon-offers` delta so the list of operations blocking coupon controls includes “totals refresh”.
