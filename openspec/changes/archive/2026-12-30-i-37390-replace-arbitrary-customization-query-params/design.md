# Design

## Context

`splitPageCacheUrl` supplies both the page key and the URL seen by server-side rendering (SSR). Once it strips a name, neither the form nor the category search can use that value on the server. The browser keeps the original query, but `Category.vue` accepts the server's products on hydration and `cacheProducts` normally exits early. A missing filter on the first search can therefore mix results from different searches as the shopper scrolls.

The app owns this URL contract across server middleware, catalog and customization modules. The Petsies theme supplies the routes, category controls, Storyblok link resolution and product page lifecycle. See [the proposal](proposal.md) for scope.

## Goals / Non-Goals

- Share pair parsing and formatting across the server and browser. Keep product availability and category matching with their existing owners. No Magento lookup is needed to choose a cache key or redirect an old link.
- Keep the existing search API, filter IDs, disabled controls and browser-only inputs. Leave extra-charge `customizationValues`, password-reset rendering, feed generation and published content alone.
- The unreleased repeated `customization` parameter has no compatibility contract. Repeated **legacy** parameters remain valid. No new SKU validation, escaping convention or cache normalization by selection order or case is needed.
- While the same product form stays open, preserve entries the resulting design still offers. Restoring entries after leaving and returning, and loading placeholders that persist for disabled products, are separate investigations.

## Decisions

### Share the list format, keep the two namespaces separate

Use small pure functions in `core/helpers` for the common operations. Pass decoded values from Vue Router or `URLSearchParams`, split a single string on commas, then split each item on its first dot. Skip items missing a separator, name or value. Keep pairs in order, including multiple values for a name. Join with literal commas into one string and omit an empty list. This works with existing query libraries and avoids a second URL decoder or a custom router serializer.

| Parameter | Example | Naming convention |
| --- | --- | --- |
| `customization` | `front_design.paw,back_design.heart` or `style.first,style.second` | No commas in option or value SKUs. No dots in option SKUs. |
| `filters` | `color.12,color.15,size.34` | No commas in filter names or values. No dots in filter names. Keep option IDs and price range keys, including dots in values. |

Document these catalog conventions without adding runtime checks. Keep the existing six-name array in `customization-system` and a separate fixed list (`color`, `erin_recommends`, `price`, `size`) with the category query helper in `catalog-next`. For each list, collect the names of well-formed new pairs first. Append nonempty values of recognized legacy keys only for absent names, preserving repeated values. This precedence is decided before checking catalog availability, so direct loads and browser navigation agree without a catalog read at redirect time.

Vue Router already leaves commas readable when given a scalar. Server serializers such as `URLSearchParams.toString()` and `query-string` escape them. Restore `%2C` (case-insensitive) only in the values of parameters whose decoded name is `customization` or `filters` when constructing pre-render redirects and Magento rewrite destinations. Work on query pairs before the fragment. Preserve unrelated values and repetitions, including original encoding for raw slash redirects and request-local forwarding. A whole-URL replacement would change other inputs. Leave the shared SSR response code alone: fresh and cached redirects already receive a formatted destination, and the stripped pairs appended there cannot include either list.

### Convert known legacy input before the cache split

Extend the GET middleware registered through `afterApplicationInitialized` in `src/modules/customization-system/server.ts` to run both conversions in one pass. Use the existing storefront path check. Apply the filter conversion only for the Petsies category route shape `/c/:slug/` (also before a missing trailing slash is added), ignoring case as Vue Router does. Do not infer a category from a query name. An alias outside that path keeps its original parameters through redirect forwarding; a subsequent category request can convert them. In particular, `size` remains available to `use-creation-wizard-preselected-size` on a wizard URL.

If any applicable old key is present, remove the consumed keys, emit the merged list(s), add a missing trailing slash and return a single 301 before lookup. Keep other pairs, including `sort`, `page` and tracking. With no legacy conversion, `trailingSlashRedirect` keeps the raw suffix except for readable list separators. For in-app visits, use the same legacy readers directly in the form and category query adapter. No global browser redirect or conversion of arbitrary option names is needed.

### Keep the shared render URL aligned with the key

Extend `allowedQueryKeys` in `core/scripts/utils/page-cache-key.ts` to exactly `page`, `customization`, `sort`, `filters`. Keep the existing split on exact decoded names and preserve pair order. Use the clean URL even with output caching off. Decode only its pathname for rendering and leave the query to Vue Router: decoding the query first turns an encoded percent sign into a bare `%`, and the router then keeps the whole value encoded, encoded commas included. Keep stripped pairs request-local and append them only when sending a redirect, with destination precedence. Store and A/B group separation, cookie checks, tags, lifetime, credential exclusions and error redirects remain in the existing pipeline. Adding individual filter names here would also vary unrelated pages by wizard `size`.

Keep the configured `_storyblok` prefix check at the cache-request boundary: render preview queries with protected credentials excluded, skip reads and writes even on a warm public URL, and forward only that request's excluded pairs on preview redirects. Keep `customization` in the shipped and fallback attribution exclusions alongside `product_design`; capture allowed campaign parameters from the browser.

### Adapt the category query once for every search

Expand the list and legacy inputs into the existing map of filter names to IDs. Share this conversion between `loadCategoryProducts` and `category-next/getCurrentFiltersFrom`. Pass only category filter entries and the separate `sort` to `getFiltersFromQuery`; keep system keys out of the list and `page` in the pagination code.

Match links against the unfiltered destination category. `loadAvailableFiltersFrom` narrows other filters after a filtered search, so the stored map can omit a valid size after a color selection, including after hydration or a return visit. In `loadCategoryProducts`, keep the initial map load. If a previously stored map lacks any requested ID for a configured filter, call the existing `loadCategoryFilters` once for that category and read the refreshed map before matching. A complete match costs no extra search. Ignore unknown names and values still absent after that lookup using the existing variant and price-range matching. Keep this asynchronous work out of getters. Pass the destination category's map explicitly because the current route can still be the previous category during navigation.

Keep all candidate price IDs in link order through legacy conversion, `readCategorySelection` and the map refresh. Only the matcher knows which ranges exist. In `getFiltersFromQuery`, stop matching `price` after the first available ID, as the price control is single-select. Leave price out when none match and keep all matches for multi-select filters. Availability means the range exists in the category, even if it gives zero results. Do not rewrite the address to drop extra ranges.

This gives `getCurrentFiltersFrom` and the scroll getter `getCurrentSearchQuery` the same single range. `buildFilterProductsQuery` writes all supplied price bounds into one object, so passing several ranges can mix an upper bound of 50 with a lower bound of 150. Pass only the chosen range to both the search builder and product configuration. The search API stays unchanged.

For `switchSearchFilters`, expand the current category query, reuse `changeFilterQuery` for toggles, single-choice filters and sort, then write one list and separate sort into a copy of the route query. Remove `page` on each filter or sort change so the new results start on page one. `resetSearchFilters` removes `filters` and `page` while preserving `sort`. Both actions remove consumed legacy names and keep unrelated parameters. Leave the controls disabled in committed code. Direct links and legacy redirects still honor an explicit `page`.

In `Category.vue`, distinguish a filter or sort change on the same slug from a page-only change. Compare the category inputs, including legacy values, independently of tracking. On a selection or page change, reload the products and total with the incoming route and its page. This replaces previously appended products even on page one. Other query changes keep the shown products. Remove the `sortOrder` watcher, which would fetch a second time. Use the existing recoverable loading and navigation-abort handling for an already displayed category. Retain the category lookup, rewrite, missing-category and failed-load paths on entry and slug changes.

Keep one product list that starts at the requested page. `loadCategoryProducts` takes the page, reads the total from the first page's search, then searches the requested page only when it is in range. It commits the filters, total, offset and products after both searches succeed, so a failure leaves the shown category unchanged and needs no restoring. Desktop shows the first `THEME_PAGE_SIZE` items of the list. Mobile shows the whole list and continues scrolling from its offset. This replaces the separate page list and `fetchPageProducts`, which mobile ignored. Page changes repeat the first page's search, which the browser query cache usually answers.

The empty-category message removes the element that triggers infinite scrolling. `useIntersectionObservable` watches the element reference and observes each replacement.

In `loadMoreCategoryProducts`, capture the current `state.products` array before awaiting the search. If the array has been replaced when the response arrives, discard that response before committing either search statistics or appended products. `CATEGORY_SET_PRODUCTS` replaces the array on a new search or reset and `CATEGORY_ADD_PRODUCTS` appends in place. This distinguishes a superseded scroll load without a new request counter or cancellation mechanism.

### Preserve design selections through each producer

Use the list reader and writer in `use-selected-option-value-url-query.ts`. Keep `showInUrlQuery`, exact option matching, case-insensitive value lookup, availability, deduplication by ID and limits in URL order. Keep a single result scalar for the preview. SSR reads without writing the route.

Keep `formatProductLink`'s single-pair results for categories 114, 115 and 80. Type `LocalizedRoute.query` using Vue Router's query type and pass it through `resolveProductCardLink` when constructing a location. This repairs both Storyblok producers without changing explicit landing URLs, strings or `fullPath` handling. For `/p/phrasePetsies…/`, use the path SKU for `front_design` and join it with all other incoming selections in either format. The form reads the query directly; keep the obsolete `productDesign` route prop removed.

### Apply each destination to the open form

Handle a confirmed change of `useRoute().fullPath` while the same product form stays mounted. Read the resolved query after alias and rewrite processing, including legacy names. Back and Forward follow the same path. An exact duplicate produces no navigation. Distinguish the form's own `router.replace` from incoming navigation so editing or clearing a selection does not reapply defaults. Keep initial selection and product changes separate from this reset.

`mergeCustomizationState` leaves omitted values in place, and `removeUnavailableOptionValues` keeps them if they are still valid. In one synchronous step, clear every URL-enabled option with `updateCustomizationOptionValue`, merge the matched IDs and fill the options still empty from `getDefaultValue`. Starting from empty options makes availability depend on the destination alone, as on a fresh load. An option with neither a match nor a default stays empty.

Do not await inside that step: watchers must only see the result. Name depends on the front design: the availability watcher would erase the name during that gap even when both designs offer it. With the destination selections in place, let `removeUnavailableOptionValues` remove only entries the resulting design no longer offers, just as for a manual change. Keep the photo, name and other available entries. No storage for restoring removed entries is needed. Keep the form mounted so the preview and add-to-cart data use the same updated state.

Once availability and defaults have settled, run the browser URL writer even if `selectedPairsList` did not change. Watching that list alone misses a legacy link to the current design or a rewrite with different SKU case. Use the same writer for form edits: rebuild one list in customization order with catalog SKUs, omit an empty list, remove old keys and preserve unrelated parameters and the hash. Compare the list and old-key presence before replacing the current history entry. Avoid writing intermediate selections back over the incoming URL or adding a history entry that would break Back and Forward.

### Load each pillow design once for both preview sizes

In `phrase-pillow-form-preview.vue`, the two large `MLivePreview` instances own their sides' SVGs, loading and failure states. Keep the latest-request check for the SVG, derived fields and loading state. Each small preview renders its side's content and state at its own size. Flip changes only the view. This removes the independent requests and the need to track which small preview is mounted. Export from the large previews. Keep the unfocused large front measurable with `visibility` so the name fits at its large size.

Use the existing loading overlay in both sizes for the translated failure text and a `type="button"` retry control. Clear the failed side's old SVG and show the failure immediately, independently of the other side. Route the button to the large preview's template load. A retry has no submission lock, cart action or notification. A new selection follows the usual load path.

In the large front preview, `MBackgroundEditor` sets `pointer-events: none` on `._preview-container` so the shopper can drag the photo through the design. Set `pointer-events: auto` on the retry button alone so it receives clicks and taps while the rest of the overlay still allows dragging.

Croppie replaces the image before `bind()` resolves. In `MBackgroundEditor`, run one fit at a time. If the photo or its area changes during a fit, repeat with the latest photo and area when that fit settles, even if it failed. Keep Add to Cart and export disabled throughout. Clear the busy flag on exit and only report a successful final fit as assigned.

### Compare the artwork with the form once, when upload ends

In `phrase-pillow-form.vue`, use the two large previews' loading and failure states and the editor's fitting state to disable Add to Cart and prevent unfinished exports. Keep the existing `isDisabled` lock from click through `finally`, including keyboard movement and zoom. Links, history and Flip remain available.

Validate the fields normally. When preparing the artwork, capture the front and back SKUs, name, accent color and crop coordinates by value. The lock prevents photo replacement and every design keeps the photo field. Navigation can still reset the crop or clear the name or accent color. Croppie's `get().points` captures position and zoom, so generate the full-size JPEG only once, for the front SVG.

When both uploads finish, return before starting a cart request if the shopper left. Otherwise compare the captured inputs with the current values once, before applying either file. Read the actual crop coordinates independently of the fitting flag. Focus, navigation history and preview readiness do not affect this comparison.

On mismatch, keep the resolved design and original photo and show the neutral reminder. On a match, apply both files with `updateCustomizationOptionValue` and start the cart request without an intervening await. Use the translated preparation message without exception text for preparation and upload failures. Keep cart errors separate.

### Resolve rewrites per visit and clear products only on departure

In `loadUrlRewrite`, compare the normalized request and target **pathnames** before storing the target. A matching pathname means no rewrite, even with a query or fragment: Magento looks up only the path and would return the same redirect again. Keep the original suffix for other targets. Retain `resolveUrlRewrite`'s distinction between no match, a recorded server redirect and a browser route, and propagate lookup failures. Reuse the endpoint mock in `load-url-rewrite.spec.ts` for the action cases so CI needs no local configuration.

Cache only the indexed target in browser route data. Call `buildUrlRewriteDestination` with each visit's query from the theme guard and category fallback, and with the clean query for SSR. Split the target path, query and fragment before slash normalization. Read both design lists independently, including legacy keys. Keep the target's pairs first, then all visitor pairs for options absent from the target. Remove both sources' design keys and emit the merged list once, even for an old Magento target. Merge ordinary pairs by name with target precedence, keeping repeats and placing the fragment last. Preserve the configured 301/302 and request-services redirect handling. Merging raw `customization` strings by key would discard nonconflicting options.

Clear the current product after navigation is confirmed and before the next page initializes. A leave guard runs even for a rewrite that ultimately returns to the current URL, where Vue Router skips `beforeRouteUpdate`. Destruction is too late: the next page may already have used the old product, especially when `OrderItemCustomize` opens the same SKU or the wizard reads the current product during setup.

Register one browser `router.afterEach` hook for the lifetime of `CustomizableProduct.vue` and unregister it on teardown. Compare the confirmed destination's matched page component with the current page component. Commit `PRODUCT_UNSET_CURRENT` only when leaving that component, even if the destination uses the same SKU. Duplicate or aborted navigations never run the hook. Registering per leave attempt would leave callbacks pending after a duplicate. Leave design updates on a reused form to the query composable and retain the loader's SKU-change and superseded-error handling. The leave guard only marks the departure, so that the loader ignores a failure while the shopper is leaving. Remove any restore logic used solely to undo an early clear.

## Risks / Trade-offs

- Equivalent selections in different orders, case or encodings can occupy different entries. Preserve input order because it affects selection limits; the cache only needs to eliminate differences in excluded parameters.
- The page key joins the clean URL and the encoded A/B group with a colon. A hand-written link whose last value ends in `:<group>` can share an entry with that group's page for the link without the ending. This already applied to every kept parameter, and the effect is a page without the pre-selected design or with another A/B variant until the entry expires.
- Legacy support is limited to the six design names and four category names. Keep both lists indefinitely until an explicit compatibility change. Other historic option keys will not pre-select a design.
- A same-path rewrite cannot add a default query. Ignoring it follows the existing self-rewrite rule and avoids another redirect state or loop counter.
- A long name can appear at different sizes in the small pillow preview and across screen widths. The artwork uses the size shown in the shopper's own large front preview. Matching name sizes across previews or devices is outside this change.
- Wizard links keep `size` unchanged. The wizard can still select small for `size=medium` or `size=large`, as it did before this change. Correcting that selection is separate work.
- Overlapping category loads may show products for the wrong selection if a shopper follows a second filter link before the first finishes or scrolls on mobile while a `page=2` link loads. The scroll check only discards a response when another search has already replaced the list. This risk is accepted while the controls are disabled. **Fix overlapping loads before enabling filter and sort controls for customers.**

## Migration Plan

Release the app and matching Petsies theme together using the normal release cache namespace. Revert them together if needed; the previous version cannot read new list links. Leave existing Magento rewrites and Storyblok content in place. Existing feed links use the legacy design conversion until Magento feed generation changes in [#37567](https://redmine.gorbunov.studio/issues/37567) after storefront support ships.

Release each brand's matching theme changes together with the new app code. All four other themes must pass `updateCustomizationOptionValue` as the seventh argument to `useSelectedOptionValueUrlQuery` in every product form that calls it. `yarn type-check` includes these Vue files even when the router never mounts them.

Propagate the Petsies theme changes through the regular branch merges for the brands that share the `petsies-theme` app branch:

- **Budsies:** category page, Magento rewrites, product form navigation and departure, pillow artwork submission and preview recovery, Storyblok product links and `/p/phraseBudsies…/` aliases.
- **Waggables:** update the four product form calls, the active category page and Magento rewrites in both the router and category fallback. No active route mounts `CustomizableProduct`, so no product form departure change is needed.
- **Budsies Education:** update the four product form calls. Its active routes use neither those forms nor the category page or Magento rewrite guard. Verify the build and Storyblok pages.

**Bulk Orders** has its own `bulkorders-theme` app and theme branches. Merge them separately from the other brands and release them together. Include both product form calls, product form departure and Magento rewrites. There are no category pages.
