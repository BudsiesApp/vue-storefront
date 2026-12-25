# Design

## Context

`core/modules/cart` already serializes synchronization with `syncPromise`, tracks connections and startup, and numbers overlapping totals refreshes. The merge currently owns unrelated work too: product hydration, item writes, recovery, pending coupons and the refresh trigger. Magento returns a saved line on update and `true` on deletion. It can replace a custom line's ID on every write. Full reads lack catalog details and a reliable revision.

## Goals / Non-Goals

**Goals:** Keep one owner for each of the request order, confirmed items, totals readiness and notifications. Use the existing cart store, `CartService` through TaskQueue, catalog actions, cache plugin and events. Keep per-tab work out of SSR and persistent cart items.

**Non-goals:** No offline replay, live cross-device feed, API, Magento, TaskQueue or wallet changes. Keep `offline-order` unchanged except its online `cart/load` call. Do not activate the inactive managed-stock check described in decision 2. Keep the methods and totals requests and the shipment-only `pullEstimatedShipments` path. No second cart implementation or new dependency.

## Decisions

### 1. Serialize reads and writes at the cart action boundary

Generalize the promise chain in `synchronizeActions.ts` for reads and writes. Set `IS_CART_SYNCING` and publish the tail when enqueuing. A failed operation rejects its caller and lets the next operation run. Only the current tail releases busy state in `finally`. Keep `trackConnection`, `waitForStartup`, `waitForCartSync`, `waitForIdle` and `isCartBusy` covering their existing work and the new queue.

A direct confirmation applies the line and starts `syncTotals` in the background. A pull confirming an add already starts that refresh. Refresh failure leaves the confirmed write intact. Explicit reads for session, login, reorder and cart restoration await the refresh. An add with a saved coupon waits for coupon processing and its refreshes. Option edits use `editItem({ product, waitForTotalsUpdate: true })`. Schedule follow-up reads without awaiting the queue from inside itself. Track a missing-cart reconnect behind active work as `clear` does today.

Use `assertCartIsCurrent` before and after each item request. A replaced cart throws the existing `ServerError` “Your cart is no longer available. Please add your items again.” No mutation, pull or shopper event follows for the replacement. First creation binds the add to the new ID. Keep the logout guard in `createCartToken` and the merge guard. Clear and replacement invalidate old work.

### 2. Build the request from the current line

Keep the shopper's intent until the operation runs. Resolve an existing target by `server_item_id`, following a changed ID by normalized `extension_attributes.plushie_id`. Avoid SKU fallback for edits and deletes. Use `productsEquals` only to select an equal line for an add. Build a detached payload in `createCartItemForUpdate`, retaining configurable SKU handling and the existing omission of saved Amasty options and builder fields. Avoid mutating nested gift card data or sorting live customization values during comparison.

| Intent | `item_id` | Quantity |
| --- | --- | --- |
| Standard add without options | Omit, even on a repeat | Added units |
| Ordinary custom, card or option-bearing add | Equal line's ID if any | Existing plus added units on match; otherwise added units |
| Quantity, edit or option change | Current ID | Full requested quantity, with current options for quantity-only changes |
| Delete | Current ID | Use existing delete contract |

Keep `beforeAddToCart` and validation. `cart/create` acquires a missing ID without a pull, including on an empty first add. Preserve `cart-created` and `cart-connected` for attribution. `addItems` processes products sequentially. A failed request stops the sequence; local validation skips the affected product and contributes its notifications. Reserve the original added quantity for the hook.

Leave the `stock/queueCheck` call before an add and its configuration as they are. The check is inactive: `optimizeShoppingCartOmitFields` removes `stock` from the product before the call, so an add sends no stock request, gets the status `volatile` and has no `onlineStockCheckid` for `checkCheckoutStock` to consult. With `allowOutOfStockInCart` enabled it also shows no stock message. The separate `stock/check` on the product page is unaffected.

Keep local validation messages in `clientNotifications`. Append `notifications.productAddedToCart()` once for each confirmed add to the current cart, including a repeat or an add confirmed by its verifying read. The button forwards “Product has been added to the cart!” to the unchanged `spawnNotification`, which suppresses a consecutive duplicate while the message is visible. Never append an add confirmation for rejection, an unverified loss, a replaced cart, an independent read, edit or quantity change. Remove the distinct repeat-add message from this path.

Map the saved response and pulled lines through the same product option normalization and `cart-prepare-item-product` enrichment. On update retain the sent SKU and catalog fields; on pull shorten bundle SKUs only. In `createSavedLine`, merge returned extension attributes over the submitted ones so omitted fields survive without an extra pull.

Commit saved lines directly by sent ID then returned ID. `CART_ADD_ITEM` inserts the confirmed line if necessary. A missing target in `CART_UPD_ITEM` sets `isCartReadDue` without appending a line. `startCartChangeFollowUp` requests the due read. Delete by exact ID on confirmation. Keep `cart-after-update`, `cart-after-delete` (also on empty reads) and item-change consumers working.

### 3. Use the failed change's one pull to check an add

For every product, `addProduct` uses `productsEquals` to find the quantity before the write (zero if absent). The threshold is that quantity plus the requested units, even for a standard product whose payload contains only the increment. Keep this value local to the running add.

An `update` has no usable answer when the request rejects, the gateway returns a non-JSON page or the failure has no nonblank text message, such as a 500 with `result: { code: 'ECONNRESET' }`. In this case only, an add awaits `readCart` inside its queued operation. This replaces the usual scheduled recovery pull. Awaiting `requestCartRead` from inside the queue would deadlock.

- On a successful pull, use `productsEquals` again on the resulting cart. A matching line at or above the threshold supplies `savedItem` for normal add completion. The pull already applied the cart and started the refresh. Use its refresh for pending coupon processing once.
- If the pull fails, the comparison finds no match or the quantity falls short, throw “Something went wrong. Please try again.” No second pull or write follows. Each new click is an ordinary add.

Report explicit text rejections and failures of edits, option changes, removals and quantity changes immediately, then schedule the recovery pull. Preserve creation errors, TaskQueue renewal, terminal 401 feedback and local validation. Guard missing-cart detection against non-text results. A confirmed missing cart clears and reconnects with the missing-cart message. A replaced cart follows decision 1.

### 4. Move the one-second delay to the cart store

Key pending quantities by plushie ID when available, otherwise by item ID. `cart/updateQuantity` records the target and resets the line's timer. Only selectors use `cart/getDisplayQuantity(product)`. `cart/flushPendingQuantities` submits the remaining timers and awaits `waitForCartSync`. The queue already tracks running writes. Remove the pending value on success or failure and report a `ServerError` once through the store. Cancel unsent changes on removal, disappearance or reset; a new item ID alone keeps the intent.

The theme flushes on Edit and other in-app departures except checkout. `core/pages/Checkout.js` awaits the quantity flush, handles the saved coupon and refreshes the nonempty cart. Quantity writes, recovery reads and coupon application keep their usual refreshes. Preserve empty-cart and cancellation checks. A failed recovery read still allows standard entry with confirmed items.

Extend `hasPendingQuantityChange` to include waiting entries alongside both existing cart/totals comparisons. A timer alone is separate from `isCartBusy`, so it blocks express starts without disabling further clicks or the totals retry. Keep `canStartExpressCheckout`, `getPaymentTotals`, active connection and refresh signals compatible with `optimuspro` and the later first-refresh loader.

### 5. Replace the cart on reads and hydrate in parallel

Restore ID, items, pending code and matching display totals together before announcing local readiness. Preserve startup tracking through the user session. `synchronizeCart` pulls an existing guest cart, connects then pulls for a customer, and leaves a new guest without a cart until needed. Keep the single server merge for guest login. Reorder and recovery continue through `pullServerCart`. Switching IDs resets old contents at the token mutation; an unchanged ID preserves them through read failure. Avoid firing startup events on each replacement.

Build the replacement list from the read response. Reuse catalog details for matching IDs while reloading all returned SKUs with the existing search and variant mapping.

Start the ordinary refresh from the nonempty server result in parallel with catalog loading, even when the previous local cart was empty. Keep the pull busy through product resolution and publication. Keep the previous complete same-cart display until the replacement is ready; never expose or cache a new line without product data.

If a successful lookup omits a product, hide it. If `product/findProducts` rejects, handle that failure at the lookup: keep returned lines with reusable catalog data, apply their server quantities and options, and omit only new lines without product data. Neither case sends a deletion.

Publish the resolved list in one mutation on either lookup outcome. Apply any held totals after rechecking request validity and let the read settle normally. A catalog failure alone cannot signal an empty server cart or a failed pull. Run the usual bounded ID comparison and visit events only after publication. Keep `CART_ADD_ITEM` for confirmed adds. Let the promotion subscriber recognize newly pulled custom products without invoking shopper add hooks.

### 6. Separate display totals from evidence of a refresh

Extend `current-totals` with the cart ID. On startup validate it and the exact item ID/quantity set against the restored cart. Use matching segments for `getTotals` only while they match; fall back to `calculateTotals`. Keep restored amounts out of successful `platformTotals`, `getPaymentTotals`, coupon decisions and GTM. Only a successful refresh establishes local success evidence. Keep same-cart last-known successful totals for the existing analytics fallback. Clear stored and in-memory totals on empty, clear, order, logout or ID replacement; invalidate older requests even when the last deletion starts no refresh.

Set `isTotalsSyncRequired` on confirmed changes and full pulls. Clear it on successful current refresh. Skip methods and totals for an empty cart. Method lookups check cart generation; `totalsRefreshId` protects totals. Compare applied item IDs after the queue settles. Allow one corrective pull and refresh per discrepancy; log a repeated mismatch and suppress further correction until the next change.

`canStartExpressCheckout` requires both `!isCartReadDue` and `!isTotalsSyncRequired`. While the cart cannot be read, even a successful change leaves express blocked. Standard checkout entry stays available without an extra payment message.

Try a saved coupon only after a confirmed add, after the page-load cart read and at checkout entry. Edits, removals and quantity changes leave it pending. Use confirmed coupon state and defer the code if that information is unavailable. Applying or removing a coupon retains the existing forced refresh. A running refresh can save the cart over a coupon, so `IS_COUPON_INTERACTION_BLOCKED` also covers `totalsSyncDepth > 0` and checkout entry awaits `waitForIdle` before applying a saved coupon.

The external adapter in `register-coupon-activation.ts` waits for session, queue and relevant refresh settlement. Preserve saved/active/conflicting outcomes and reject an unsafe decision when refreshed state is unavailable.

### 7. Extend existing storage events and request guards

Reuse `cartCacheHandlerPlugin`, scoped keys and the synchronous write lock in `localStorageSynchronizationFactory`. Apply received values synchronously without echo, including clears. Treat ID changes as boundaries: publish removal of obsolete contents with replacement, and restore only data belonging to the current ID. Require the same cart ID, exact item IDs and quantities for live totals.

Distinguish startup cache from a live refresh received from another tab. If this tab has already refreshed the current cart successfully, replace its applied item totals, segments and `platformTotals` with the matching live result. `getPaymentTotals`, an already-open checkout's final submission and subsequent eligible GTM events use that result. Before the first local success, only display it. Receipt never establishes local success, clears local failure or recovery, changes `isTotalsSyncRequired` or emits a GTM event.

Compare line IDs, quantities and `productChecksum`, ignoring order, prices and metadata. Debounce a visible confirmation one second per burst of line changes. An ID change alone schedules no check. On `visibilitychange` reread storage directly and process missed line changes and deferred work. Replace only `cart/load` in `onNetworkStatusChange.ts` with a visibility-aware read. An agreeing confirmation skips refresh only if none is due.

`requestCartRead` marks a full read due and queues it. Skip it if an earlier read served it. `readCart` clears `isCartReadDue` on start, restores it on failure and discards its result if a newer request set it again. When shared data arrives while busy, invalidate running totals with `START_TOTALS_REFRESH` and request a read. The queue handles the fresh read without replaying a write.

### 8. Report confirmed actions only

Only the add action calls `afterAddToCart`, once with the submitted product, added units and confirming line from the write or pull. Use its amounts or the existing selected-option fallback in `prepareAddedCartItemData`. Preserve names, categories and event value conventions. Failed changes, edits, ordinary reads and tab events send no add. Call `afterRemoveFromCart` with the pre-delete line after confirmation. Remove `isAddToCartRejected`. Keep upgrade reporting on the successful edit path. Gate all GTM totals access, including shipping, payment and express events, on successful current-cart refresh evidence. `view_cart` and `begin_checkout` wait through publication of catalog-backed lines via startup, entry and idle without extra analytics requests.

## Risks / Trade-offs

- If the recovery pull also fails after a lost add response, a second click can add the item twice or give an existing plushie a second line.
- Simultaneous changes to different lines can publish incomplete lists → visible confirmation reconciles them. Magento still decides conflicting writes to the same line. No live cross-device feed is introduced.
- A closed tab loses unsent quantities → flush on storefront navigation; do not persist or replay user intent on reload.
- A failed edit may refer to a deleted plushie → keep the page and API error. A new purchase starts from the product page.
- Catalog omissions can keep totals IDs different → bound correction to one read and refresh and leave express protection in place.

## Migration Plan

Replace the merge and all in-branch callers in one release with the companion Capybara change. Stop reading and writing the old hash and ignore unscoped legacy totals. No server migration. Roll back the matching app and theme builds together.

Integrate #30060 first and preserve #37475's timing and loader contracts when those changes meet. Before shipping each other brand, migrate its cart page and affected forms. The separate Stuffed Animal Pros integration also requires `create` then `pullServerCart` for quotations and the returned prototype line for `afterAddToCart`. Budsies Education still compiles the theme. Do not retain obsolete actions for mixed builds.
