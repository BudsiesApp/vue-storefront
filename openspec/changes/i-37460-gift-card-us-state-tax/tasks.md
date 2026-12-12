# Tasks

## 1. App rate adapter

- [x] 1.1 Adapt Magento's regional list by region ID alongside the existing country rates and quantity prices. Extend the gift-card adapter and action fixtures and run their unit tests for distinct rates, zero shipping or both zero, malformed rates, empty non-US lists and reuse by SKU/country.

## 2. Budsies theme

- [x] 2.1 Wire the optional state selector into the page and selection component using checkout's US options and the country field's interaction pattern. Verify in constructor tests that “I don't know” appears first above all regions and is selected by default, including during SSR. Cover distinct same-code destinations, country changes and amount gifts.
- [x] 2.2 Keep the choice in `useConstructor` and feed the active rate pair to the existing valuation. Extend theme valuation and payload tests for the [worked examples](specs/gift-card-constructor/spec.md), selection during loading, product switches including upgrades and commission, and the rounded USD amount without a saved state. Check state changes send no requests.
- [x] 2.3 Include a chosen state with the country in the step 2 recap. Verify both back paths retain the choice and the recap drops it when inapplicable. Run `yarn update-i18n-files` and check new strings in the Budsies theme translations.

## 3. Combined checks

- [x] 3.1 With the paired app and theme branches, run the related constructor tests, lint, type checks and applicable project checks in the UI container. Strictly validate this change and verify no submodule pointer is staged.
- [x] 3.2 Inspect local Budsies `/giftcards/` in a browser at desktop and mobile widths. Check keyboard operation, list positioning, long region names, the updated hint, summary, preview, fixed bar and editable recap for clipping or stale values.

## 4. Searchable destinations in the Budsies theme

- [ ] 4.1 Add opt-in supplied order, `search-change` filtering by name or code and independent deselection control to `MMultiselect`. Test the real control with `ny`, all `AE` matches and clearing or dismissing a query. Assert the visible selection and closed combobox input value are both `New York`. Verify default consumers retain their sorting, name search, required behavior and autofill.
- [ ] 4.2 Replace the two destination controls in `ConstructorSelection.vue`, carry state codes through `useConstructor` and preserve the existing models, labels and page-local styling. Verify country has `aria-required="true"`, state does not, and reselecting a state cannot clear it. Adapt the constructor test helpers and SSR tests to check the selected country and first/default “I don't know” before and after hydration. Keep the time-zone tests on `SfSelect`.
- [ ] 4.3 Cover partial mixed-case names in both fields, listed choices only, dismissal, country changes and valuation after state selection in constructor tests. Verify typing does not change the estimate or request rates. Run the affected theme and app tests, lint and type checks with the paired branches and strictly validate this change.
- [ ] 4.4 Inspect both fields on local Budsies `/giftcards/` at desktop and mobile widths. Check existing styling, accessible labels, long names, focus on open, arrows, Enter, Escape, touch selection, list positioning and mobile scroll lock and release. Compare with checkout's keyboard and mobile behavior.
