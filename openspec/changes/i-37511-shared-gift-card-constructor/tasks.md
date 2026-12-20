# Tasks

## 1. Capture the existing behavior

- [ ] 1.1 Capture or reuse mobile and desktop screenshots of both `/giftcards/` pages on the production revision including #37509. Include preset buttons, Other input, Email it to me checkbox, delivery date, amount and date errors, preview backgrounds and thumbnails. Record a preset, a custom amount and a product calculation (Petsies Yes, Budsies grouped upgrades), including the expected cart amount and details from that revision in development with matching catalog and rate inputs.
- [ ] 1.2 Extract the common page test fixtures into `src/modules/gift-card/test/unit`. Isolate store, clock, events and cart dispatch per test. Verify both catalogs, rate responses and expected cart options work without reading theme fonts, artwork or translation files. Keep the translation CSV loader in theme tests.

## 2. Share selection and valuation

- [ ] 2.1 Define the two typed configurations and shared catalog loader using the existing product helpers. Assert the eight Petsies variants and three Budsies products load with the correct prices, groups, labels, shipping and builder SKUs, and that only Budsies loads the kit.
- [ ] 2.2 Extract Petsies' selection, `SfButton` choices, `SfInput` amount, validation, navigation and both Next actions into the shared form and composables. Run one parameterized component suite with both configurations for empty selection, presets, inclusive whole-dollar limits, invalid Other input, product switching, missing catalog data and unavailable calculations. Assert the scroll or focus target and resulting step from both actions.
- [ ] 2.3 Share quantity, destination search, rates, valuation, summary and recap. Retain the component cases for country and US state changes, rate loading and failure, switching to an amount, currency conversion and restoration of choices. Assert the displayed breakdown and USD value against the existing worked examples.
- [ ] 2.4 Connect individual Petsies preferences and the full-set switch to the active upgrades. Verify switching variants, clearing hidden preferences and adding/removing Weighted Plush request and use the correct rates, including the $600 to $540 example in `gift-card-constructor`.
- [ ] 2.5 Connect the Budsies grouped switch and combined shipping and tax display. Verify the two-upgraded-Budsies example totals $470, commission suppresses upgrades and returning to a plush restores the preference.

## 3. Share personalization, preview and submission

- [ ] 3.1 Extract Petsies' picker, `BaseImage` preview, preload and font-aware glyph handling. Keep `components/gift-card-constructor/card-text-fit.spec.ts` in each selling theme, import the shared helpers and verify glyph coverage and fitting against that theme's shipped fonts. In the app, run asset-independent unsupported-character, manual selection and preload tests for both formats. Verify identical rendered and preloaded image URLs, including Budsies' 256 × 171 and Petsies' wide 256 × 114 thumbnails and both background densities. Carry forward any preview changes already merged from #37485.
- [ ] 3.2 Gate memorial behavior with one setting. Exercise unanswered, Yes, No, eligible keepsakes, clearing preferences, design priority and manual picks on Petsies. Verify Budsies omits the question, keeps catalog order and applies no memorial behavior.
- [ ] 3.3 Share Petsies' personal fields, sender prefill, `SfCheckbox` email choice, `SfInput` date, delivery and validation. Run both configurations through Back and Edit and assert retained inputs, design, live preview, value and schedule. Preserve active-email validation, date feedback, immediate, chosen-date and Christmas cutoff cases, including Petsies' recipient-zone check.
- [ ] 3.4 Route both Add to Cart actions through the same submission. Compare full dispatched options against existing expectations for all three gift paths on each brand, including builder choices only for products, Petsies' three memorial values and absence of the key on Budsies. Verify the pending lock, rejection handling and successful navigation.

## 4. Integrate the themes

- [ ] 4.1 Replace both theme pages with the shared constructor, route data hooks and theme marketing slots. Keep brand styling, translations and assets local. Adapt Budsies' accent, input, checkbox, error and image styles to the shared markup. Retain page-level tests for configuration selection, metadata, SSR, hydration, browser-only events and marketing, including the Budsies kit's season and step visibility.
- [ ] 4.2 Remove the migrated components, composables and duplicate flow tests from both themes, keeping their font and page integration tests. Verify that only the module implements common validation and navigation and that both configurations run in one maintained Jest invocation.
- [ ] 4.3 Compare the Petsies theme diff to the Education, Waggables and Bulk Orders trees. Verify it only modifies or deletes existing constructor paths already absent downstream, so keeping their deletions leaves zero downstream file changes. Run `yarn test:unit:maintained`, `yarn type-check` and `yarn build` once with the Bulk Orders theme and its app branch including this change. Verify all three pass without gift card fonts or other constructor assets in the theme.

## 5. Check the integrated pages

- [ ] 5.1 Run the maintained unit tests, lint and build with the paired app and theme revisions. Confirm the checks cover both Petsies and Budsies and pass.
- [ ] 5.2 Inspect both storefronts in development on mobile and desktop. Repeat all three selections, personalize, preview, choose delivery and use Back and Edit. Compare both steps side by side with 1.1 for equivalent preset buttons, Other input, Email it to me checkbox, date input, amount and date error space, preview backgrounds, thumbnails, summary, fixed bar and marketing. Verify unchanged choices and values. Once per storefront, use Add to Cart for the calculated gift (Petsies with memorial Yes, Budsies with grouped upgrades). Confirm the cart opens with one gift card line matching the summary and production baseline for amount, product, quantity, upgrades, destination, personalization and delivery. Check the cart data for `budsies_gift_card_memorial_answer: "yes"` on Petsies and its absence on Budsies. Stop before checkout; make no purchase.
