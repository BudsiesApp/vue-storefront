# Design

## Context

`core/lib/search.ts` rejects a failed request for every caller. A successful empty result has a different meaning. The cart merges server lines before refreshing product details and totals, so a failed refresh says nothing about whether Magento accepted a change. The router's progress indicator finishes in `afterEach`, which does not run when a guard aborts with an error.

## Goals / Non-Goals

**Goals:** Handle each rejection where its effect is known. Keep existing Vuex actions, route outcomes, translations and event payloads.

**Non-Goals:** No changes to search coalescing, API behavior, successful misses, category timing, automatic retries, checkout entry, cross-tab storage or customer-facing copy.

**Compatibility:** Retain the API's `catalog-search-api` contract on OpenSearch 3.9.0: the Petsies photo-pillows mapping with name included and ID excluded resolves category 80; null/empty or omitted field filters succeed without `FetchSourceContext` deprecations; excluding all nine category fields returns hits with empty `_source`. Keep failed URL and Storyblok resolution distinct from a genuine 404. Keep failed category loads distinct from an empty category, including hydration, requested pages and subsequent paging.

## Decisions

### Keep cart import and refresh separate

In `mergeActions.ts`, handle only the rejected product batch in `updateItemsProductData`. Log it, continue with known products and leave lines without dictionary entries untouched in `updateClientItemProductData`. Wrapping the entire merge would also hide write or totals errors. Keep the existing stock checks and foreground/background wait policy.

`getProductVariant` must propagate failed option and single-product lookups to `mergeServerItem`. Handle successful missing options or products explicitly, preserving the existing distinction between absent simple products and lines constructible from server options. An empty search result alone does not establish an import failure.

For an actual failed lookup, record the Magento item ID in the current cart's in-memory Vuex state using a synchronous mutation. A missing browser line normally means deletion during a client-authoritative merge. For a recorded ID, take the existing server-import path instead, even in that merge. Keep protection through repeated failures until the line is imported or reconciled with a visible match. Clear it on cart replacement or disconnect, preserving it when the same cart is assigned again. Leave dry runs read-only. SKU alone cannot distinguish differently configured lines. Suppressing all deletions would undo customer removals. Ship both cart changes together.

### Finish the active browser visit

In `core/client-entry.ts` handle top-level `asyncData` rejection in `beforeResolve`. Both standard products and Waggables gift cards use this path. Log the failure. If `router.history.pending === to`, call `next({ name: 'error' })` once so normal `afterEach` finishes progress. Otherwise call `next()` once: Vue Router cancels the superseded attempt without resetting the newer URL. Keep successful component decisions, initial hydration and SSR unchanged.

Vue Router 3 sets `pending` before duplicate detection and before the asynchronous URL guard registered during `createApp`. A global hook installed in client entry would miss both a duplicate click and a destination still being mapped. Reuse the pending-route check already used for mounting here; keep this version-specific access confined to client entry.

### Remove unnecessary dependencies and contain optional failures

- `EventBusListener` prepares order items before the unused SKU search. Remove the search and its private helper, retaining confirmation, order-history enrichment and the existing purchase push. Catching the unused search would still delay reporting.
- In `use-text-directives`, recover only from browser product-fetch rejection. Omit unavailable product prices before constructing rich-text price components. Give each composable instance a counter incremented for every processing call, including text needing no lookup. Only the latest call may publish parts, reset coupon data or clear the processing flag in `finally`. This prevents a late success or failure from reinstating an old campaign. Preserve fixed values, unrelated statistics and SSR behavior.
- In `filterChangedProduct`, catch the failed variant request before applying a configuration or changing the URL. Use the translated danger notification and return without selecting the attempted variant. The page can still check stock for the retained product. Keep the existing warning for an unavailable combination returned successfully.

### Release the shared rush request on settlement

`budsies/loadProductsRushAddons` stores one in-flight promise used by both form loaders and the wizard. Clear it with `SET_RUSH_ADDONS_LOADING_PROMISE` in `finally` on the shared request, keeping the loaded flag success-only. Preserve concurrent sharing and propagate rejection to the original callers. The next customer action can then start a fresh request in the same tab; no automatic retry runs.

### Preserve the draft when the pre-merge lookup rejects

In `use-customization-state-preservation`, distinguish rejection of the pre-merge callback from explicit `false`, which removes an invalid draft. For the current restoration only, log the rejection and skip merge, step restoration and removal. Separate `restorationSettled` from permission to write: a failed restore is settled but the watcher and wizard cleanup must leave that draft untouched. Reset this protection for each new restoration and retain the existing restoration ID check.

Expose a small action to resume saving after a successful customer choice for the affected draft. The theme calls it from the product chooser's button callback only. Automatic preselection also calls `setProductType`, so neither the shared setter nor a change in SKU, step or customization data proves a choice. Leaving or reloading without a choice keeps the saved state for the next visit's normal restore.

## Risks / Trade-offs

- A skipped item can remain billable while invisible → accepted until a later cart change or reload imports it. No notice, checkout-specific retry or cross-tab protection is added.
- The wizard stores one draft per plushie type → choosing even the same product after a failed restore may replace saved photos and answers with a fresh start. Only the customer's own selection permits this loss; page preselection does not.
- Pending route identity depends on Vue Router 3 internals → keep the check local and cover a second address still resolving and a duplicate click in the router test.
- The general browser guard also handles a rejected disabled-product load → it reaches the existing error page. Successful absences and parent redirects stay on their existing paths.

## Migration Plan

Keep the API and UI releases close together. Merge the main changes before the two brand-only theme changes. Deliver the shared UI to Budsies and Waggables only with the merged category fixes; include the Budsies Pals Kit change in the Budsies rollout. Apply the Bulk Orders quote change, including optional stories, before exposing that brand to shared search rejections. CI selects companion branches by issue and target, so check the actual brand combinations. No data migration is needed. Roll back paired UI and theme versions together, keeping the cart fixes paired.
