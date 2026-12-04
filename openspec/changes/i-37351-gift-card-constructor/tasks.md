# Tasks

## 1. Catalog inputs and exact valuation

- [x] 1.1 Hard-code `CustomBudsie1_bundle` and `CustomSelfie_bundle` in the constructor component's plush-option mapping and add the typed catalog adapter, loading those bundles, all configured upgrade products/prices and product 740 through existing Vuex actions; verify fixtures read each bundle's catalog base price directly and both upgrade entries' catalog names, descriptions, images and product prices, without discovering/loading a separate simple-product base. Give `sneak_peek` an embedded option price of 89.00 and product price of 69.00 and assert 69.00 is used; when that product or its catalog-price entry is missing, verify valuation/submission stays unavailable rather than falling back to 89.00, with failure feedback after the load completes.
- [x] 1.2 Implement catalog-only pricing and integer-USD-cent valuation with display-only currency conversion; verify unit tests cover USD 468.90, 145.90 and 222.90, regular/special/zero-special prices, reloaded catalog values, ignored campaign prices and unchanged USD values after currency changes.
- [x] 1.3 Add the single shipping-data provider with the full table and exact 149-country snapshot in design.md; verify tests cover every plush/quantity/US-or-international combination and equality of the country set, with no Other entry or upgrade weight effect.

## 2. Personalization and external contract helpers

- [x] 2.1 Extend `GiftCardImage`/`AmGiftCardOptions` and add a single provisional API/index adapter for coverage option `am_giftcard_covers`, coverage element and optional field CSS; verify typed fixtures with and without the #37352 fields are accepted without spreading external names into page components.
- [x] 2.2 Implement the localized coverage sentence helper using the single country-phrase map beside the shipping countries; verify all 15 article-bearing country overrides listed in design.md, unchanged labels for other countries, singular/plural quantities 1–5, each plush, upgrades on/off and the exact two-Budsie US example produce one value shared by preview and payload.
- [x] 2.3 Generate the time-zone select snapshot from Magento's accepted source values and implement post-mount browser-zone normalization; verify all option values belong to that source, the Calcutta/Kolkata alias, America/New_York fallback and independence from shipping country.
- [x] 2.4 Implement delivery serialization and the one-card virtual custom-amount payload builder; verify Christmas produces `12/25/YYYY`, scheduling and the selected accepted zone, Send Now removes stale schedule fields, cart quantity is 1 and USD cents/personalization/coverage are preserved.

## 3. Stable Amasty cart identity

- [x] 3.1 Add the format-agnostic delivery/coverage identity normalizer and wire it into the Amasty checksum branch; verify a nonempty date or enabled flag establishes scheduled identity, only its marker/zone and nonempty coverage are added, and absent/disabled flags with no date retain legacy identity, without parsing or hashing dates.
- [x] 3.2 Normalize the effective amount to two-decimal precision and canonical number-string form and extend core checksum/equality tests; verify `468.9`, `"468.90"` and `"468.9000"` match, whole-dollar legacy hashes stay unchanged, and differences in schedule mode, scheduled zone or coverage compare unequal while equivalent numeric/string/empty optional representations compare equal.
- [x] 3.3 Add focused first-sync reconciliation tests through the existing cart merge/update entry points before a local server line ID exists; verify a returned scheduled card with matching zone/coverage, any nonempty date format and no scheduling flag remains one line, equivalent cents amounts match and distinct cards remain separate after returned-option replacement.

## 4. Indexed-template preview and design policies

- [x] 4.1 Add the constructor's indexed-template adapter and responsive preview component using registered dimensions, field geometry, Amasty box semantics and optional CSS; verify component tests use differing registered/bitmap sizes and assert positions, styles, live text, USD balance and code placeholder, including a non-USD visitor whose summary/actions convert but preview balance does not.
- [x] 4.2 Implement the required missing-style/coverage-field preview behavior and text-only personal rendering; verify older indexed fixtures render without throwing, coverage stays visible outside the image when its field is absent and markup-like personal input remains inert text.
- [x] 4.3 Implement configured-per-plush/assigned-product design intersection and default/retained selection; verify tests use different per-plush lists so filtering is proved even though the initial production lists are identical.
- [x] 4.4 Apply the plain `[4, 6, 7, 8, 9]` allowlist in this Budsies theme branch's `GiftCards.vue` Amasty mapping without a runtime brand check; verify an expanded product image fixture does not add legacy choices and the non-Amasty fallback remains unchanged.

## 5. Constructor page and form

- [x] 5.1 Add the lazy Budsies-only `/gift-a-budsie/` route and page shell with `gift_a_budsie_page_top`/`gift_a_budsie_page_bottom` block stories; verify route/render tests show the two slots around the constructor without menu or `/giftcards/` changes.
- [x] 5.2 Implement the page-owned two-step composable, gift-selection controls, catalog upgrade cards and live itemized summary; verify component tests enforce only quantity 1–5, default upgrades off, correct recalculation and no open-amount-maximum gating.
- [x] 5.3 Implement design choice, preview, required recipient/sender fields, 240-character message/counter, delivery controls and back/forward summary; verify field-level validation blocks submission, both steps retain choices and no sender email or mobile sticky bar is rendered.
- [x] 5.4 Reuse the legacy client-only sender prefill with session/login/logout subscriptions and cleanup; verify auth getters are the boundary and each event assigns the current persisted full name, empty after logout, without manual-edit/source tracking.
- [x] 5.5 Wire valid submission to `cart/addItem` with normal submitting/notification handling and success-only cart navigation; verify tests assert exact options, one submission while pending and visible failure with retained inputs on rejection.

## 6. SSR, content and localization integration

- [x] 6.1 Integrate Storyblok readiness with both active story slugs and the page data key; verify a focused readiness test waits for rendered content and still completes for missing stories without remounting story components.
- [x] 6.2 Verify server render and first hydration use matching defaults with browser zone and sender initialized only after mount; check for browser-global access errors and hydration mismatches.
- [x] 6.3 Add translation keys for constructor controls, validation and coverage wording and run `yarn update-i18n-files` in the UI container; verify the theme's generated translation changes are limited to the intended new text.
- [x] 6.4 Route any new Storyblok-owned asset output through the public asset helpers; verify new sinks have regression coverage for rewritten Storyblok origins and unchanged unrelated URLs, or confirm the page introduces no new sinks by reusing existing story renderers only.

## 7. Implementation checks

- [x] 7.1 Run focused app/theme constructor tests and `yarn test:unit:maintained` in the UI container; verify passing results or identify exact failing tests without claiming incomplete backend checks passed.
- [x] 7.2 Run `yarn test:unit:core` separately in the UI container for checksum/reconciliation changes, plus `yarn type-check`, lint of changed source files and the applicable app/theme build; verify results for each because maintained CI excludes core tests.
- [x] 7.3 Inspect the implemented page in a browser at desktop and mobile widths against the interim mockup with the stated exclusions; verify both steps, summaries, long message, preview scaling, labels, keyboard-accessible inputs and nonsticky actions are usable, and inspect console/hydration errors.
