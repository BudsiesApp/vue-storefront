# Tasks

## 1. App rate adapter

- [x] 1.1 Adapt Magento's regional list by region ID alongside the existing country rates and quantity prices. Extend the gift-card adapter and action fixtures and run their unit tests for distinct rates, zero shipping or both zero, malformed rates, empty non-US lists and reuse by SKU/country.

## 2. Budsies theme

- [ ] 2.1 Wire the optional state selector into the page and selection component using checkout's US options and the country field's interaction pattern. Verify in constructor tests that “I don't know” appears first above all regions and is selected by default, including during SSR. Cover distinct same-code destinations, country changes and amount gifts.
- [ ] 2.2 Keep the choice in `useConstructor` and feed the active rate pair to the existing valuation. Extend theme valuation and payload tests for the [worked examples](specs/gift-card-constructor/spec.md), selection during loading, product switches including upgrades and commission, and the rounded USD amount without a saved state. Check state changes send no requests.
- [ ] 2.3 Include a chosen state with the country in the step 2 recap. Verify both back paths retain the choice and the recap drops it when inapplicable. Run `yarn update-i18n-files` and check new strings in the Budsies theme translations.

## 3. Combined checks

- [ ] 3.1 With the paired app and theme branches, run the related constructor tests, lint, type checks and applicable project checks in the UI container. Strictly validate this change and verify no submodule pointer is staged.
- [ ] 3.2 Inspect local Budsies `/giftcards/` in a browser at desktop and mobile widths. Check keyboard operation, list positioning, long region names, the updated hint, summary, preview, fixed bar and editable recap for clipping or stale values.
