# Design

## Context

`splitPageCacheUrl` derives both the page-cache key and the URL given to the SSR renderer. The response pipeline reattaches stripped query pairs from the current request when sending a redirect. Category pagination and customization selections affect first paint; Storyblok previews need their editor query to resolve unpublished stories. Regular browser-side inputs such as promo codes and artwork already have a path to the live browser URL.

The customization form's existing query composable runs for all customization layouts. Magento rewrite targets are indexed as URLs, but the current fallback treats the whole target as a pathname and can append a slash to a query value.

## Goals / Non-Goals

- Keep one query format for selections across SSR, the browser, and generated storefront links. Reuse the current form-state, routing, and output-cache machinery.
- Keep compatibility at the two legacy entry points: full page requests and in-app navigation. Existing Magento and Storyblok data, the extra-charge `customizationValues` format and external link inventories are outside the change.

## Decisions

### Put the format and compatibility rules at the URL boundary

Use a small browser-independent helper in `src/modules/customization-system/helpers/` to read and build pairs and convert old parameters. Keep the six legacy names together in a separate array used by the conversion and the browser fallback. Split each decoded value on its first dot, discarding entries with a missing separator or an empty side. For mixed links, a well-formed new pair takes precedence for its option. The format is readable and the existing router supports repeated keys and literal dots without a new parser or schema.

Adapt `use-selected-option-value-url-query.ts` at its existing read and write points. Only options flagged `showInUrlQuery` and their available values participate. Resolve value SKUs case-insensitively, deduplicate resolved value IDs in URL order, and apply the option's selection limit. Keep a single selection as a scalar so the design preview receives the value shape it expects. On browser writes, build a fresh list using catalog SKUs in customization order, remove recognized legacy keys, and preserve unrelated query entries and the fragment. Compare the resulting query by value so repeated pairs do not trigger a no-op router replacement. Reading during SSR must apply selections without issuing a client-style URL update.

### Convert legacy page requests before shared caching

Register the 301 in `src/modules/customization-system/server.ts` through `afterApplicationInitialized`. Run it before rendering for GET requests carrying a recognized legacy name. Use the actual request path and query, remove old keys, encode the new pairs, retain unrelated pairs, and add the trailing slash in the same hop. The browser fallback still covers navigation without an HTTP request, including rewrites resolved by the client router. Keeping legacy names significant in core would extend the cache policy beyond the fixed format.

Change the ordinary trailing-slash redirect in `core/scripts/server.ts` to append the raw query suffix to the normalized pathname. Re-serializing `req.query` with `qs` changes repeats into indexed keys that Vue Router does not read as `customization`.

### Keep the shared render URL aligned with the cache key

Replace the blocklist in `core/scripts/utils/page-cache-key.ts` with a code-owned allowlist for exact decoded `page` and `customization` names. Preserve relative order of allowed pairs and retain stripped pairs in their original encoding. Encode the store, complete clean URL and A/B group independently in the cache key so their boundaries cannot collide. Keep normal SSR using this split even when output caching is disabled. The existing per-request redirect append step preserves visitor-specific query data with destination precedence. Store and A/B key dimensions, cookie checks, tags and TTL stay in the current pipeline.

Detect any decoded query name starting with the configured `_storyblok` prefix at the same cache-request boundary. Add the prefix to server defaults and the shipped configuration. For previews, bypass both reads and writes and render the original preview query with existing credential exclusions still applied. Reuse the redirect append step with only those excluded credentials as the request's stripped set. This keeps preview-only inputs available to SSR without giving preview output a reusable entry, even when a normal response for the path is warm.

### Share destination construction between server and browser rewrites

The SSR fallback builds the redirect destination from the indexed target and the clean request query. The URL dispatcher caches browser route data by pathname, so `get-url-rewrite-route-data.function.ts` stores only the indexed target as `targetPath`, including the target's own query. The theme's `url-rewrite` guard calls the same destination builder with the current navigation's query each time the rewrite is followed.

Split target pathname, query and fragment before slash normalization. Keep the destination query as supplied. Merge design pairs separately by option SKU across new and legacy formats: retain destination values and add request selections for options absent from the destination. An early legacy conversion on a full page load therefore gives the same selections as in-app navigation. For ordinary parameters, add request pairs only for names absent from the destination. Continue to record redirects for the server using the current request-services path and retain the configured rewrite status. A rewrite destination with legacy keys can then go through the full-page converter or be read directly by the browser form.

### Update producers and existing filtering

Have `formatProductLink` emit the new pair for the blanket and phrase-pillow category branches. Update the Petsies alias that derives a front design from the path: replace any incoming front-design pair with the path SKU and forward other selections, including a legacy back design on client-only navigation. Use the existing sensitive-query filter and add `customization` to both shipped and fallback lists alongside `product_design`.

Remove `productDesign: route.query.product_design` from the 11 Petsies routes. `CustomizableProduct.vue` does not declare or forward it, so it only falls through as an attribute on the page root. Components, mixins, styles, scripts and tests in the app and both themes have no consumer for that prop or attribute. The form reads design selections from the route query.

## Risks / Trade-offs

- Different ordering or case of otherwise equivalent selections can still make separate cache entries. Keep incoming pair order; a catalog lookup or extra canonicalization in the cache layer would add complexity without being needed to remove tracking-based fragmentation.
- Compatibility only covers the six shipped legacy names. Leave that list in use until historical links are migrated; unknown keys can still reach the browser but are not interpreted as legacy choices.
- The fixed query policy narrows what SSR can see. The category filter/sort UI is currently disabled and the URL dispatcher for `childSku` is disabled; enabled server-rendered query features would need an explicit cache-policy decision.
- Existing category links with filter or sort parameters now show the unfiltered category in its default sort order.

## Migration Plan

Roll out the VSF app with the Petsies theme changes using the existing release cache namespace. Budsies receives the theme changes through the regular `petsies-theme` → `budsies-theme` merge. Resolve the conflicting phrase-pillow alias hunk with the same query behavior while retaining the Budsies route and SKU prefix. Shared routes lose `productDesign` through the merge; unused props on Budsies-only routes may stay.

Until that merge, the old Budsies alias emits legacy keys. The new VSF can read those destination links through the 301 on full loads and the form fallback on in-app navigation. Pair the Budsies app rollout with the theme merge: the old alias would otherwise discard an incoming back design once the new app rewrites it to `customization`. Both brands' aliases emit the new format after the merge.

Deploy the separate Magento product feed change after the storefront can read the new format.
