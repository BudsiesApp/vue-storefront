# Tasks

## 1. Customization format and compatibility

- [x] 1.1 Add the shared pair helper and separate legacy-name list. Test repeated values, first-dot splitting, malformed entries and new-pair precedence for mixed links.
- [x] 1.2 Update the form query composable to read the new and legacy formats and write current selections only. Test case-insensitive matching, duplicate and excess values in URL order, stale-pair and legacy-key removal, and unrelated query preservation.
- [x] 1.3 Add and test the pre-render legacy HTTP 301, covering conversion before cache lookup, a missing trailing slash, repeated values and unrelated query preservation.

## 2. SSR output cache and redirects

- [x] 2.1 Switch shared SSR URL and key generation to the `page`/`customization` allowlist. Update the cache tests for allowed-value differences, repeat order, non-allowlisted key reuse, clean SSR and raw query forwarding on fresh and cached redirects.
- [x] 2.2 Implement Storyblok preview bypass at the cache-request boundary. Test that a prefixed query reaches rendering, a preview redirect reattaches only that request's excluded credential pairs, and neither response reads or writes the cache, even with a warm public entry.
- [x] 2.3 Preserve the raw query in the regular trailing-slash redirect. Verify a 301 keeps all repeated customization pairs and unrelated encoded pairs unchanged.
- [x] 2.4 Share Magento rewrite destination construction between the SSR fallback and the browser route guard. Cache only the indexed target in browser route data and merge the current query in the guard on each visit. Test pathname normalization, merge precedence across both formats, and two visits to the same rewrite with different selections.

## 3. Link producers and attribution

- [x] 3.1 Update `formatProductLink` for category-generated blanket and phrase-pillow links. Extend the existing tests to verify the route and new-format design pair for each category.
- [x] 3.2 Update the Petsies phrase-pillow alias in `vsf-capybara`. Verify the path SKU wins for the front design and an incoming back design is preserved in the target URL as a new pair.
- [x] 3.3 Remove the unused `productDesign` prop from all 11 Petsies routes that pass it. Verify the former root attribute is absent and the form still pre-selects the design from the query.
- [x] 3.4 Add `customization` to the shipped and fallback sensitive-query lists. Verify fresh attribution omits repeated customization values while retaining allowed campaign data.

## 4. Storefront integration

- [x] 4.1 In the development browser, inspect a customization page opened through a new-format URL and a legacy design link or query-bearing Magento rewrite. Verify the selected design, then change a selection and inspect the resulting URL; confirm no hydration or navigation error.
- [x] 4.2 Run `yarn test:unit:maintained` and `yarn test:unit:core` to verify the module, theme and core regression coverage.
