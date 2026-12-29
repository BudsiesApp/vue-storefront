# Design

## Context

`splitPageCacheUrl` supplies both the page key and the URL seen by server-side rendering (SSR). Once it strips a name, neither the form nor the category search can use that value on the server. The browser keeps the original query, but `Category.vue` accepts the server's products on hydration and `cacheProducts` normally exits early. A missing filter on the first search can therefore mix results from different searches as the shopper scrolls.

The app owns this URL contract across server middleware, catalog and customization modules. The Petsies theme supplies the routes, category controls, Storyblok link resolution and product page lifecycle. See [the proposal](proposal.md) for scope.

## Goals / Non-Goals

- Share pair parsing and formatting across the server and browser. Keep product availability and category matching with their existing owners. No Magento lookup is needed to choose a cache key or redirect an old link.
- Keep the existing search API, filter IDs, disabled controls and browser-only inputs. Leave extra-charge `customizationValues`, password-reset rendering, feed generation and published content alone.
- The unreleased repeated `customization` parameter has no compatibility contract. Repeated **legacy** parameters remain valid. No new SKU validation, escaping convention or cache normalization by selection order or case is needed.

## Decisions

### Share the list format, keep the two namespaces separate

Use small pure functions in `core/helpers` for the common operations. Pass decoded values from Vue Router or `URLSearchParams`, split a single string on commas, then split each item on its first dot. Skip items missing a separator, name or value. Keep pairs in order, including multiple values for a name. Join with literal commas into one string and omit an empty list. This works with existing query libraries and avoids a second URL decoder or a custom router serializer.

| Parameter | Example | Naming convention |
| --- | --- | --- |
| `customization` | `front_design.paw,back_design.heart` or `style.first,style.second` | No commas in option or value SKUs. No dots in option SKUs. |
| `filters` | `color.12,color.15,size.34` | No commas in filter names or values. No dots in filter names. Keep option IDs and price range keys, including dots in values. |

Document these catalog conventions without adding runtime checks. Keep the existing six-name array in `customization-system` and a separate fixed list (`color`, `erin_recommends`, `price`, `size`) with the category query helper in `catalog-next`. For each list, collect the names of well-formed new pairs first. Append nonempty values of recognized legacy keys only for absent names, preserving repeated values. This precedence is decided before checking catalog availability, so direct loads and browser navigation agree without a catalog read at redirect time.

Vue Router already leaves commas readable when given a scalar. Server serializers such as `URLSearchParams.toString()` and `query-string` escape them. At URL output, restore `%2C` (case-insensitive) only inside `customization` and `filters` values, including values inherited by redirects. Work on query pairs before the fragment. Preserve unrelated values and repetitions, including original encoding for raw slash redirects and request-local forwarding. A whole-URL replacement would change other inputs. Reuse this rule in pre-render redirects, rewrite destinations and the shared SSR redirect path for fresh and cached responses.

### Convert known legacy input before the cache split

Extend the GET middleware registered through `afterApplicationInitialized` in `src/modules/customization-system/server.ts` to run both conversions in one pass. Use the existing storefront path check. Apply the filter conversion only for the Petsies category route shape `/c/:slug/` (also before a missing trailing slash is added). Do not infer a category from a query name. An alias outside that path keeps its original parameters through redirect forwarding; a subsequent category request can convert them. In particular, `size` remains available to `use-creation-wizard-preselected-size` on a wizard URL.

If any applicable old key is present, remove the consumed keys, emit the merged list(s), add a missing trailing slash and return a single 301 before lookup. Keep other pairs, including `sort`, `page` and tracking. With no legacy conversion, `trailingSlashRedirect` keeps the raw suffix except for readable list separators. For in-app visits, use the same legacy readers directly in the form and category query adapter. No global browser redirect or conversion of arbitrary option names is needed.

### Keep the shared render URL aligned with the key

Extend `allowedQueryKeys` in `core/scripts/utils/page-cache-key.ts` to exactly `page`, `customization`, `sort`, `filters`. Keep the existing split on exact decoded names and preserve pair order. Use the clean URL even with output caching off. Keep stripped pairs request-local and append them only when sending a redirect, with destination precedence. Store and A/B group separation, cookie checks, tags, lifetime, credential exclusions and error redirects remain in the existing pipeline. Adding individual filter names here would also vary unrelated pages by wizard `size`.

Keep the configured `_storyblok` prefix check at the cache-request boundary: render preview queries with protected credentials excluded, skip reads and writes even on a warm public URL, and forward only that request's excluded pairs on preview redirects. Keep `customization` in the shipped and fallback attribution exclusions alongside `product_design`; capture allowed campaign parameters from the browser.

### Adapt the category query once for every search

At `category-next/getCurrentFiltersFrom`, expand the list and legacy inputs into the existing map of filter names to IDs. Pass only category filter entries and the separate `sort` to `getFiltersFromQuery`; keep `page` in the pagination code. Match against the destination category's available filters, excluding system keys from the list. Reuse the current variant matching and price-range handling to ignore unavailable names and values. For `fetchPageProducts` during navigation, use the destination category's filter map explicitly: the current route can still be the previous category. The initial search, current-filter getters, page loads and `loadMoreCategoryProducts` then use the same interpretation.

For `switchSearchFilters`, expand the current category query, reuse `changeFilterQuery` for toggles, single-choice filters and sort, then write one list and separate sort into a copy of the route query. Remove the consumed legacy names. `resetSearchFilters` must remove the category selection fields from that copy instead of pushing an empty query. Keep unrelated parameters throughout. Leave the theme's controls disabled in committed code.

In `Category.vue`, distinguish a filter or sort change on the same slug from a page-only change. Compare the category inputs, including legacy values, independently of tracking. On a selection change, reload the base products and total with the incoming route, then use its page if requested. This replaces previously appended products even on page one. Keep page-only navigation on `updatePage` and avoid a second fetch from the `sortOrder` watcher. Use the existing recoverable loading and navigation-abort handling for an already displayed category. Retain the category lookup, rewrite, missing-category and failed-load paths on entry and slug changes.

### Preserve design selections through each producer

Use the list reader and writer in `use-selected-option-value-url-query.ts`. Keep `showInUrlQuery`, exact option matching, case-insensitive value lookup, availability, deduplication by ID and limits in URL order. Keep a single result scalar for the preview. On browser changes, rebuild from current catalog SKUs in customization order, removing stale selections and old keys while retaining unrelated parameters and the hash. Compare the resulting scalar and old-key presence before replacing the route. SSR reads without writing the route.

Keep `formatProductLink`'s single-pair results for categories 114, 115 and 80. Type `LocalizedRoute.query` using Vue Router's query type and pass it through `resolveProductCardLink` when constructing a location. This repairs both Storyblok producers without changing explicit landing URLs, strings or `fullPath` handling. For `/p/phrasePetsies…/`, use the path SKU for `front_design` and join it with all other incoming selections in either format. The form reads the query directly; keep the obsolete `productDesign` route prop removed.

### Resolve rewrites per visit and clear products only on departure

In `loadUrlRewrite`, compare the normalized request and target **pathnames** before storing the target. A matching pathname means no rewrite, even with a query or fragment: Magento looks up only the path and would return the same redirect again. Keep the original suffix for other targets. Retain `resolveUrlRewrite`'s distinction between no match, a recorded server redirect and a browser route, and propagate lookup failures. Reuse the endpoint mock in `load-url-rewrite.spec.ts` for the action cases so CI needs no local configuration.

Cache only the indexed target in browser route data. Call `buildUrlRewriteDestination` with each visit's query from the theme guard and category fallback, and with the clean query for SSR. Split the target path, query and fragment before slash normalization. Read both design lists independently, including legacy keys. Keep the target's pairs first, then all visitor pairs for options absent from the target. Remove both sources' design keys and emit the merged list once, even for an old Magento target. Merge ordinary pairs by name with target precedence, keeping repeats and placing the fragment last. Preserve the configured 301/302 and request-services redirect handling. Merging raw `customization` strings by key would discard nonconflicting options.

Vue Router can cancel a duplicate destination without calling `beforeRouteUpdate`. In `CustomizableProduct.vue`, defer `PRODUCT_UNSET_CURRENT` to actual component departure (the destruction hook, clearing only the departing page's product). Keep the active form mounted through intermediate route guards. Retain the loader's protection against superseded failures and actual SKU changes. A reused page can apply a changed query through its existing watcher; an identical destination needs no reload or compensating restore. Remove restore logic that only undoes an early clear if it becomes redundant.

## Risks / Trade-offs

- Equivalent selections in different orders, case or encodings can occupy different entries. Preserve input order because it affects selection limits; the cache only needs to eliminate differences in excluded parameters.
- Legacy support is limited to the six design names and four category names. Keep both lists indefinitely until an explicit compatibility change. Other historic option keys will not pre-select a design.
- A same-path rewrite cannot add a default query. Ignoring it follows the existing self-rewrite rule and avoids another redirect state or loop counter.

## Migration Plan

Release the app and matching Petsies theme together using the normal release cache namespace. Revert them together if needed; the previous version cannot read new list links. Leave existing Magento rewrites and Storyblok content in place. Change Magento feed generation only after storefront support ships. Budsies and Waggables each need the corresponding theme changes through their regular merges before using the new app behavior.
