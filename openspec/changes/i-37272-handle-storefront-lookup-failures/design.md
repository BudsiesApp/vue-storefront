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

In `core/client-entry.ts` handle top-level `asyncData` rejection in `beforeResolve`. Both the standard product page and Waggables gift cards use this path. Log the failure and call `next({ name: 'error' })` once for the active attempt so normal `afterEach` finishes progress. Track the latest destination by route object identity in a browser `beforeEach` hook registered before asynchronous route resolution; a superseded guard must yield to router cancellation without redirecting or stopping the newer visit. Comparing URLs alone cannot distinguish two visits to the same URL. Keep successful component decisions, initial hydration and SSR unchanged.

### Remove unnecessary dependencies and contain optional failures

- `EventBusListener` prepares order items before the unused SKU search. Remove the search and its private helper, retaining confirmation, order-history enrichment and the existing purchase push. Catching the unused search would still delay reporting.
- In `use-text-directives`, recover only from browser product-fetch rejection. Continue processing the current parts, omitting product-dependent price parts without a product before constructing rich-text price components. Keep banner coupon processing, fixed values, unrelated statistics and SSR behavior. Keeping old processed parts would carry an earlier offer forward.
- In `filterChangedProduct`, catch the failed variant request before applying a configuration or changing the URL. Use the existing translated danger notification and return without selecting the attempted variant. Keep the existing warning for an unavailable combination returned successfully.

### Preserve the draft when the pre-merge lookup rejects

In `use-customization-state-preservation`, distinguish rejection of the pre-merge callback from its explicit `false` result, which removes an invalid draft. For the current restoration only, log the rejection, skip merge, step restoration and removal, and release `restorationSettled`. Keep initialization changes from writing an empty draft; resume normal preservation on subsequent edits. Reuse the restoration ID check so a previous key cannot release a newer restore. The wizard already clears its product spinner and supports manual selection.

## Risks / Trade-offs

- A skipped item can remain billable while invisible → accepted until a later cart change or reload imports it. No notice, checkout-specific retry or cross-tab protection is added.
- The general browser guard also handles a rejected disabled-product load → it reaches the existing error page. Successful absences and parent redirects stay on their existing paths.

## Migration Plan

Keep the API and UI releases close together. Merge the main changes before the two brand-only theme changes. Deliver the shared UI to Budsies and Waggables only with the merged category fixes; include the Budsies Pals Kit change in the Budsies rollout. Apply the Bulk Orders quote change, including optional stories, before exposing that brand to shared search rejections. CI selects companion branches by issue and target, so check the actual brand combinations. No data migration is needed. Roll back paired UI and theme versions together, keeping the cart fixes paired.
