# Tasks

## 1. Capture the existing behavior

- [ ] 1.1 Capture or reuse matching mobile and desktop screenshots for both production-equivalent `/giftcards/` pages, including #37509. Record the selections for a preset, Other amount and a product calculation so the same states can be compared after extraction.
- [ ] 1.2 Bring the two page test fixtures into `src/modules/gift-card/test/unit`. Isolate store, clock, events and cart dispatch per test. Verify the fixtures represent both catalogs, their rate responses and expected cart options without reading another checkout's theme files.

## 2. Share selection and valuation

- [ ] 2.1 Define the two typed configurations and shared catalog loader using the existing product helpers. Assert the eight Petsies variants and three Budsies products load with the correct prices, groups, labels, shipping and builder SKUs, and that only Budsies loads the kit.
- [ ] 2.2 Move selection, amount validation, navigation and both Next actions into the shared form and composables. Run one parameterized component suite with both configurations for empty selection, presets, inclusive whole-dollar limits, invalid Other input, product switching, missing catalog data and unavailable calculations. Assert the scroll or focus target and resulting step from both actions.
- [ ] 2.3 Share quantity, destination search, rates, valuation, summary and recap. Retain the component cases for country and US state changes, rate loading and failure, switching to an amount, currency conversion and restoration of choices. Assert the displayed breakdown and USD value against the existing worked examples.
- [ ] 2.4 Connect individual Petsies preferences and the full-set switch to the active upgrades. Verify switching variants, clearing hidden preferences and adding/removing Weighted Plush request and use the correct rates, including the $600 to $540 example in `gift-card-constructor`.
- [ ] 2.5 Connect the Budsies grouped switch and combined shipping and tax display. Verify the two-upgraded-Budsies example totals $470, commission suppresses upgrades and returning to a plush restores the preference.

## 3. Share personalization, preview and submission

- [ ] 3.1 Move the picker, preview, image preload and glyph handling into the module. Retain the preview, fitting, unsupported-character and image tests for both formats, including responsive sizing, preload order and manual selection. Carry forward any preview changes already merged from #37485.
- [ ] 3.2 Gate memorial behavior with one setting. Exercise unanswered, Yes, No, eligible keepsakes, clearing preferences, design priority and manual picks on Petsies. Verify Budsies omits the question, keeps catalog order and applies no memorial behavior.
- [ ] 3.3 Share personal fields, sender prefill, email destination, delivery and field validation. Run both configurations through Back and Edit and assert retained inputs, design, live preview, value and schedule. Preserve immediate, chosen-date and Christmas cutoff cases, including Petsies' recipient-zone check.
- [ ] 3.4 Route both Add to Cart actions through the same submission. Compare full dispatched options against existing expectations for all three gift paths on each brand, including builder choices only for products, Petsies' three memorial values and absence of the key on Budsies. Verify the pending lock, rejection handling and successful navigation.

## 4. Integrate the themes

- [ ] 4.1 Replace both theme pages with the shared constructor, route data hooks and theme marketing slots. Keep brand styling, translations and assets local. Retain page-level tests for configuration selection, metadata, SSR, hydration, browser-only events and marketing, including the Budsies kit's season and step visibility.
- [ ] 4.2 Remove the migrated components, composables and duplicate tests from both themes. Verify that only the module implements common validation and navigation and that both configurations run in one maintained Jest invocation.
- [ ] 4.3 Check the normal downstream port against Education, Waggables and Bulk Orders. Verify the constructor stays absent, existing routes and gift card consumers stay intact and the paired app/theme builds still work without new storefront configuration. Use the Bulk Orders app branch with the shared app change for its check.

## 5. Check the integrated pages

- [ ] 5.1 Run the maintained unit tests, lint and build with the paired app and theme revisions. Confirm the selected themes include both Petsies and Budsies and account for downstream builds omitted by companion PR selection.
- [ ] 5.2 Inspect both storefronts in the development browser once on mobile and desktop. Repeat the three baseline selections, personalize, preview, choose delivery and use Back and Edit. Compare screenshots side by side for both steps, including summary, controls, fixed bar and marketing. Verify visually equivalent pages and unchanged choices and values.
