# Design

## Context

`core/lib/search.ts` rejects a failed request for every caller. A successful empty result has a different meaning. The cart merges server lines before refreshing product details and totals, so a failed refresh says nothing about whether Magento accepted a change. The router's progress indicator finishes in `afterEach`, which does not run when a guard aborts with an error.

## Goals / Non-Goals

**Goals:** Handle each rejection where its effect is known. Keep existing Vuex actions, route outcomes, translations and event payloads.

**Non-Goals:** No changes to search coalescing, API behavior, successful misses outside the cart, category timing, automatic retries, checkout entry, cross-tab storage or customer-facing copy.

**Compatibility:** Retain the API's `catalog-search-api` contract on OpenSearch 3.9.0: the Petsies photo-pillows mapping with name included and ID excluded resolves category 80; null/empty or omitted field filters succeed without `FetchSourceContext` deprecations; excluding all nine category fields returns hits with empty `_source`. Keep failed URL and Storyblok resolution distinct from a genuine 404. Keep failed category loads distinct from an empty category, including hydration, requested pages and subsequent paging.

## Decisions

### Keep cart import and refresh separate

In `mergeActions.ts`, handle only the rejected product batch in `updateItemsProductData`. Log it, continue with known products and leave lines without dictionary entries untouched in `updateClientItemProductData`. Wrapping the entire merge would also hide write or totals errors. Keep the existing stock checks and foreground/background wait policy.

`getProductVariant` builds the line from the Magento item itself: SKU, name, type, quantity, IDs and selected options. Product details are put over it when the lookup finds them. A failed lookup and a product that a successful search does not find therefore take the same path, for every product type. The existing `cart-prepare-item-product` event adds the thumbnail, customer choices and item totals, which supply the price. The line then takes the normal add path, still marked as a server import so it is not reported as an add to cart. It has the Magento item ID like any other line, so quantity changes, removals and repeated adds need no special handling and the cart keeps no list of such items.

Three details make such a line behave normally:

- An extra charge or a post-checkout upgrade has a fixed quantity, which the cart page recognizes by the catalog field `is_alteration_product`. The budsies module sets it from the Magento item: Magento sends a plushie ID and a required `flow` for a custom product, but only a plushie ID for a charge or an upgrade. This needs no list of SKUs and no theme change.
- `getCustomizationSystemThumbnail` normally finds the uploaded photo through the product's customization list. Without that list it uses the first uploaded file in the customer's choices, which is recognized by its ID and URL. PDF files are skipped, because the upload field accepts them too.
- `updateItemsProductData` already refreshes every line after a merge, so the details arrive on the next cart update after recovery. `updateClientItemProductData` returns a copy instead of writing to the store item: a field added directly to it, such as `customizations`, would not be reactive and the page would not show it.

Hiding the item was rejected. The customer could pay for an item they could not see, or a later cart change could delete it from Magento. Hiding also made the cart track hidden items and decide whether a repeated add means more of the product or a replacement.

### Return a rejected line to the Magento item

When Magento rejects an update of a line it already has, `processUpdateServerItemResponse` sets the line's quantity from the Magento item it was compared with and applies that item through the existing `updateClientItem`, which restores the choices. This replaces `restoreQuantity` and the `prev_qty` field. They restored only the quantity, so rejected choices stayed on the page and the next change sent them again. A line without `prev_qty` was removed instead, inside a sync that waited for itself.

A timeout counts as a rejection, as before. Magento may have saved the change, and the next cart load shows what it holds.

### Finish the active browser visit

In `core/client-entry.ts` handle top-level `asyncData` rejection in `beforeResolve`. Both standard products and Waggables gift cards use this path. Log the failure. If `router.history.pending === to`, call `next({ name: 'error' })` once so normal `afterEach` finishes progress. Otherwise call `next()` once: Vue Router cancels the superseded attempt without resetting the newer URL. Keep successful component decisions, initial hydration and SSR unchanged.

Vue Router 3 sets `pending` before duplicate detection and before the asynchronous URL guard registered during `createApp`. A global hook installed in client entry would miss both a duplicate click and a destination still being mapped. Reuse the pending-route check already used for mounting here; keep this version-specific access confined to client entry.

### Remove unnecessary dependencies and contain optional failures

- `EventBusListener` prepares order items before the unused SKU search. Remove the search and its private helper, retaining confirmation, order-history enrichment and the existing purchase push. Catching the unused search would still delay reporting.
- In `use-text-directives`, recover only from browser product-fetch rejection. Omit unavailable product prices before constructing rich-text price components. Give each composable instance a counter incremented for every processing call, including text needing no lookup. Only the latest call may publish parts, reset coupon data or clear the processing flag in `finally`. This prevents a late success or failure from reinstating an old campaign. Preserve fixed values, unrelated statistics and SSR behavior.
- In `filterChangedProduct`, catch the failed variant request before applying a configuration or changing the URL. Use the translated danger notification and return without selecting the attempted variant. Ignore a response, successful or failed, once another product or none is current. The page refreshes stock only after a variant is selected, because the retained product's stock is already loaded. Keep the existing warning for an unavailable combination returned successfully.

### Release the shared rush request on settlement

`budsies/loadProductsRushAddons` stores one in-flight promise used by both form loaders and the wizard. Clear it with `SET_RUSH_ADDONS_LOADING_PROMISE` in `finally` on the shared request, keeping the loaded flag success-only. Preserve concurrent sharing and propagate rejection to the original callers. The next customer action can then start a fresh request in the same tab; no automatic retry runs.

### Preserve the draft when the pre-merge lookup rejects

In `use-customization-state-preservation`, keep the existing restoration ID check so a stale rejection cannot release a newer restore. If the current pre-merge callback rejects, log the failure, set `canUpdateState.value = true` and return before merging data, restoring the step or removing the draft. An explicit `false` still removes an invalid draft.

This settles restoration and resumes normal saving and cleanup. The watcher writes only when the customization state, product or step changes. Releasing it alone leaves the stored draft intact, so leaving or reloading with no product selected allows the next visit to try restoration again. The existing watcher handles selections made by the customer or by a link.

## Risks / Trade-offs

- An item shown without product details lacks its "Customizations" list, its size or color label and, unless Magento sent an image or an uploaded photo, its picture → accepted. A line of a product with sizes or colors is refreshed by its variant SKU, so its label can stay missing when search does not return that variant. No notice or checkout-specific retry is added.
- The wizard stores one draft per plushie type → after a failed restore, a product selected by the customer or preselected by a link may replace saved photos and answers, even for the same product. This allows new work to save normally.
- Pending route identity depends on Vue Router 3 internals → keep the check local and cover a second address still resolving and a duplicate click in the router test.
- The general browser guard also handles a rejected disabled-product load → it reaches the existing error page. Successful absences and parent redirects stay on their existing paths.

## Migration Plan

Keep the API and UI releases close together. Merge the main changes before the two brand-only theme changes. Deliver the shared UI to Budsies and Waggables only with the merged category fixes; include the Budsies Pals Kit change in the Budsies rollout. Apply the Bulk Orders quote change, including optional stories, before exposing that brand to shared search rejections. CI selects companion branches by issue and target, so check the actual brand combinations. No data migration is needed. Roll back paired UI and theme versions together, keeping the cart fixes paired.
