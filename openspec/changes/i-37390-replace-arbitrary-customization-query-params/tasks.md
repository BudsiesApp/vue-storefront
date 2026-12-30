# Tasks

## 1. Query lists and legacy links

- [x] 1.1 Share comma-list parsing and formatting across customization and category helpers. Test multiple values per name, first-dot splitting, malformed entries, encoded separators and round trips with `+` and `&` in values. Keep the naming conventions documented without a catalog validator.
- [x] 1.2 Adapt the six-name design reader and add the four-name category reader. Test new-pair precedence per name, repeated old values and old names alongside new pairs for other names in both request and route inputs.
- [x] 1.3 Extend the pre-cache GET conversion. Check the actual 301 Location for a missing slash, both lists, retained `sort`, `page` and repeated unrelated values. Verify filter conversion is confined to `/c/:slug/` and the wizard link keeps `size` unchanged in the browser without conversion or redirect.

## 2. SSR output cache and redirects

- [x] 2.1 Set `allowedQueryKeys` to `page`, `customization`, `sort` and `filters`, and correct the obsolete `ignoredQueryKeys` reference in `AGENTS.md`. Test that each allowed name varies the key and render URL, tracking and unknown names share an entry and clean state, and uncached rendering uses the same split.
- [x] 2.2 Implement Storyblok preview bypass at the cache-request boundary. Test that a prefixed query reaches rendering, a preview redirect reattaches only that request's excluded credential pairs, and neither response reads or writes the cache, even with a warm public entry.
- [x] 2.3 Restore literal list commas in pre-render redirects, including slash redirects. Verify both lists also show literal commas on fresh and cached SSR redirects without changing the shared response code. Check unrelated encoding, visitor-specific forwarding, destination precedence and fragment placement.

## 3. Design forms, links and attribution

- [x] 3.1 Update `formatProductLink` for category-generated blanket and phrase-pillow links. Verify the resolved address and new-format design pair for each category through the real theme routes in `resolve-product-card-link.spec.ts`.
- [x] 3.2 Remove the unused `productDesign` prop from all 11 Petsies routes that pass it. Verify the former root attribute is absent and the form still pre-selects the design from the query.
- [x] 3.3 Update the form composable and its tests for a scalar list. Verify pre-selection on SSR and in-app navigation, case, availability, duplicate removal, limits and single-value previews. Check changing and clearing remove stale pairs and legacy keys, preserve unrelated parameters and the hash, and avoid redundant replacements.
- [x] 3.4 Pass the typed `LocalizedRoute.query` through `resolveProductCardLink`. Resolve final card and grid URLs for categories 114, 115 and 80 without landing URLs and verify explicit destinations still work.
- [x] 3.5 Update the Petsies phrase-pillow alias. Test that the path SKU overrides an incoming front design and one list retains a back design from either format.
- [x] 3.6 Update attribution fixtures to one comma-separated `customization` value. Verify shipped and fallback exclusions still omit the design while retaining campaign data and the browser URL.
- [x] 3.7 In `useSelectedOptionValueUrlQuery` and its form callers, set each URL-enabled option to its destination value, default or empty state in one synchronous step, so no watcher sees an intermediate clear. Keep entries the resulting design offers and let the existing availability logic remove the rest. Write the final catalog SKUs even when selections did not change. Exclude exact repeats and the form's own URL updates.
- [x] 3.8 Extend navigation tests with reactive routes, real form state and defaults. Go from front only to both sides via a rewrite, then Back and Forward. Assert state and final URL after each step, including a back with no default. Cover an omitted or unavailable back with a default, a design-free link, unchanged selections via legacy or lowercase links, exact repeats and a form edit or clear without a reset or extra history entry.
- [x] 3.9 Exercise the real availability watcher on the same form. Check that `Rex` and the selected Accent Color survive navigation from `phrasePetsiesILoveMommy` to `phrasePetsiesILoveDaddy` after Vue updates, then disappear from form state on `phrasePetsiesOwnDesign` when the back design does not offer Accent Color either. Returning to the earlier design need not restore them.
- [x] 3.10 Let only the latest template request update the pillow preview. Keep submission and artwork export unavailable while a selected template loads, and load a failed template again on submit. Test the late response after Back, the exported SVGs, and a failed load with a failed and a successful retry. Check the same cases in the local browser.

## 4. Magento rewrites and product navigation

- [x] 4.1 Compare normalized pathnames in `loadUrlRewrite` and move the two `actions.spec.ts` cases into the suite with the endpoint mock. Verify the tests are independent of local config, same-path targets with or without a query yield no rewrite, other query suffixes survive, and failures still reject.
- [x] 4.2 Merge designs once in `buildUrlRewriteDestination` for SSR, the browser guard and category fallback. Test mixed formats, conflicting and independent options within one visitor list, target repetitions, ordinary query precedence, literal commas, fragments, configured redirect status and distinct visits to a cached route.
- [x] 4.3 Clear the product in a page-scoped `afterEach` only on confirmed departure to another component, before its setup. Unregister on teardown. Test a duplicate rewrite followed by a query change, Back to `OrderItemCustomize` with the same SKU, and a fresh wizard without the old product. Keep required-load failure and supersession coverage passing.
- [x] 4.4 Inspect a local product form opened from a generated link and a legacy link or rewrite. Check the visible selections and preview, edit a selection, and inspect the final browser URL and navigation behavior.
- [x] 4.5 In the local browser, follow `/p/phrasePetsiesFoundPaw/?back_design=phrasePetsiesBackPr3` then `/p/phrasePetsiesFoundPaw/` without leaving the form. Check the default back, Back and Forward, a design-free link, and preservation of the photo and name where still offered. Compare controls, preview and URL, then reload to verify the design. Repeat a legacy sock link and a lowercase rewrite to check catalog spelling even when the design stays the same.

## 5. Category products and controls

- [x] 5.1 Share category query expansion between the load action and getter. Refresh the unfiltered category map once if a requested ID is missing from a stored map. Test `color.12` then `size.99` when that color excluded size 99, and no refresh on a complete match. Cover repeated colors, price ranges, unknown names and values, old links and separate sorting.
- [x] 5.2 Update `Category.vue` for changed filters or sorting on the same slug and use the destination category's map for paged loads. Compare filters and sort on initial, numbered-page and scroll searches. Check refreshed products and totals after hydration and return visits, page-only changes, recoverable failures, missing categories and rewrites.
- [x] 5.3 Adapt category toggle, sort and clear actions. Starting each on `page=3`, verify `page` is removed, page one is shown and unrelated parameters survive. Check one nonempty `filters` list, no legacy keys, separate `sort` and preservation of `sort` when clearing filters.
- [x] 5.4 Discard a superseded `loadMoreCategoryProducts` response before either commit. Resolve a pending scroll search after replacing the product list and verify the new products, total and offset remain intact; verify an ordinary scroll still appends.
- [x] 5.5 Temporarily enable the controls in the local theme. Inspect the URL and first page after filter, sort and clear actions and check sorting survives clearing. Restore the disabled state and verify it in the diff.
- [x] 5.6 In `getFiltersFromQuery`, match only the first available price range in link order after legacy precedence and any category map refresh. Keep repeated colors and other filters intact. Preserve candidate order through the legacy 301 without adding a redirect to trim prices.
- [x] 5.7 Test `filters` and repeated legacy `price` through the matcher and real `buildFilterProductsQuery`. Check both orders, missing first or all ranges, disjoint and open-ended ranges, mixed-format precedence and repeated colors. Compare actual bounds and configuration with the single-range link on initial, numbered-page and scroll searches, including after hydration.
- [x] 5.8 In the local browser, compare `/c/photo-pillows-designs/?filters=price.0.0-50.0,price.50.0-100.0` and `?price=0.0-50.0&price=50.0-100.0` with the first range alone. Verify matching products and totals on full loads and in-app, then reverse the ranges and compare again.

## 6. App and theme integration

- [x] 6.1 Check the app points to the matching Petsies theme revision, both branches include `petsies-theme` without conflicts and the payment submodule is unchanged by this work.
- [ ] 6.2 Check changed files with lint, run `yarn type-check`, `yarn test:unit:maintained`, `yarn test:unit:core` and `yarn build` with the companion theme. Resolve regressions against the base; the two rewrite cases must pass in the maintained suite. Verify both PRs' required CI checks on the paired branches before merge.
