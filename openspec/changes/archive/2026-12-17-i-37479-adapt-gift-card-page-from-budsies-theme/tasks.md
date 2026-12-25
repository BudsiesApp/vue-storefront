# Tasks

## 1. Catalog and saved choices

- [x] 1.1 Add the eight ordered Petsies definitions and adapt bundle, variant and upgrade inputs to the existing catalog and valuation helpers. Extend catalog tests to show different Forevers prices from one bundle, special-price selection, product-specific Sneak Peek and unavailable required prices.
- [x] 1.2 Extend saved coverage decoding and translated quantity phrases for the variant SKUs in `design.md`. Verify with gift-card details tests that restored variants retain their size, quantity and country, with the right upgrade in cart only and no Covers on amount gifts.

## 2. Carry over the constructor

- [x] 2.1 Port the Budsies page, components, composables, preview fonts/license and relevant fixtures to the Petsies theme. Keep `gift-cards` and redirects, remove the kit and old page-story loads, and delete `GiftCards.vue`, `o-gift-card-order-form.vue` and `gift-card-order-form-data.interface.ts`. Check for stale imports and verify the SSR fixture renders the constructor with gift-card metadata and no browser-only requests.
- [x] 2.2 Bring over the opt-in quantity cap and multiselect behavior. Verify the fifth increment cannot exceed five, state search matches codes, and dismissing a search keeps the prior destination with the existing control and destination tests.
- [x] 2.3 Load the Petsies card, bundles, variants and upgrades via `product/findProducts`; connect both radio groups, quantity, eligible switch and amounts to the ported selection state. Adapt selection tests for the eight choices, default selection, retained preferences and valid amounts independent of product failures.
- [x] 2.4 Connect physical shipping SKUs to the existing rates action and use one valuation for the summary, recap, preview, fixed actions and submission. Verify the worked two-unit estimate, pajama and blanket shipping keys, state changes, unavailable rates and exact amount-only values with the ported tests.
- [x] 2.5 Wire assigned designs, personal fields and Petsies delivery settings into the shared submit flow. Verify the active email, 240-character limit, sender edits, immediate and configured schedules, variant choices versus amount-only payloads, single-card quantity and retained inputs on rejection in page tests.

## 3. Petsies presentation

- [x] 3.1 Apply Petsies typography and page-scoped colors to the Budsies controls and two-column/stacked layout. Replace plain image tags with `BaseImage` and move sizing and state styles to its root or wrapper. Request and display uncropped picker thumbnails at each design's ratio. Verify preview tests cover wide unmarked Petsies cards and the existing profiled format, complete design titles and live fields.
- [x] 3.2 Resize and encode the Petsies hero and How it works assets as optimized AVIFs. Add the common desktop/mobile copy including the full rating and delivery paragraph, site reviews, FAQ and support destination. Update product, quantity, upgrade, amount, message and delivery guidance on both steps. Verify section tests show the Petsies story and links without drawing, kit or unavailable scheduling promises.
- [x] 3.3 Run `yarn update-i18n-files` and check `resource/i18n/en-US.csv` for the new phrases, including dynamic variant and coverage labels; keep the translation diff scoped to the change.

## 4. Integration checks

- [x] 4.1 Adapt the gift-card browser page model and its product and checkout test callers to the new flow. Check that callers use the new fields, actions and available delivery options instead of the old form and physical-card selectors.
- [x] 4.2 Run the affected maintained Jest suites for the module, theme constructor, shared controls and cart presentation, and lint changed TypeScript and Vue files. Resolve failures introduced by the port.
- [x] 4.3 Inspect both steps in a browser at desktop and mobile widths against the linked frames and Budsies layout. Check all eight cards, upgrade images, long labels, active email and error placement, preview scaling and live value. Confirm complete 580 × 259 picker thumbnails, visible selection and keyboard focus, hero and illustration crops, identical wording and access to content above the fixed bar. Correct any clipping, layout shifts or misleading copy.

## 5. Card fonts

- [x] 5.1 Ship `PlayfairDisplaySemiBold`, `MontserratRegular` and `LaBelleAuroreRegular` (static OFL faces, WOFF2 made from the TTFs Magento prints with) beside the existing card fonts with their licenses; add them to the preview's `@font-face` rules and to `cardFamilies`. Verify the WOFF2 character maps and advances in the text-fit spec.
- [x] 5.2 Make the preview's missing-character boxes and the form's unsupported-character note follow each field's own face, with a per-face character list generated from Dompdf's metrics. Verify preview, charset and note specs with a design that uses the three faces.
- [x] 5.3 Use the Playfair Display project's own static SemiBold file for the preview and Magento. Bundle the three faces in Magento with their licenses, add the families to `CardFonts::FACES`, and give `CardFormat` a baseline shift per face. Verify with the module's unit tests and by comparing Magento's rendered card with the preview for each Petsies design.

## 6. Individual Petsies upgrades

- [x] 6.1 Replace the product's single `upgradeSku` with the ordered lists in `design.md`, update `petsiesConstructorSkus`, `adaptPetsiesConstructorProduct` and `petsiesUpgradeNames`, and define the SKU-to-preference mapping beside the names. Extend catalog and gift-card details tests for size eligibility, SKU prices, missing eligible data and restored multi-upgrade coverage in cart only.
- [x] 6.2 In the Petsies page, `ConstructorSelection`, `ConstructorUpgrades` and `useConstructor`, replace the single flag with individual preferences and a derived “Add our most popular upgrades” switch. Show each price, thumbnail and translated description. Update fixtures and selection tests for initial off, partial edits, one or no eligible upgrades and preference retention across sizes, products, amounts and steps. Test that shortcut off on Huggables clears hidden Toe Beans, shortcut on at 10" does not preselect Toe Beans at 16" or 24", and an individual edit preserves other preferences.
- [x] 6.3 Feed one ordered active list into valuation, the aggregate row, recap and `makeBuilderChoices`. Extend page tests for the two-unit partial example with combined and restored base shipping, stable codes regardless of selection order, hidden upgrades and amount-only submission. Replace single-switch assumptions in existing page tests.
- [x] 6.4 Run `yarn update-i18n-files`, check the scoped translations, lint changed files and run affected gift-card module, theme constructor and cart suites, including the existing Budsies valuation cases.
- [x] 6.5 Inspect desktop and mobile in a browser. Check keyboard focus, per-unit prices, wrapped labels and the shortcut on Forevers and Huggables, the lone Golf switch, and the summary, preview and recap after removing one upgrade and changing size.
- [x] 6.6 Translate the paw pad and weighted insert descriptions and the shortcut's full set price per plush. Verify full vs selected totals across partial edits, quantity, eligibility and currency changes and inspect the label at both widths.

## 7. Combined shipping for Weighted Plush

- [x] 7.1 Extend `giftCard/loadShippingAndTaxRates` and its shared key helper for optional `upgradeSku`. Test the exact base and combined URLs, separate pending/loaded entries, reuse and out-of-order results, including the original Budsies request.
- [x] 7.2 In `useConstructor` request and read combined rates only for active Weighted Plush. Exercise individual and shortcut toggles, switching back before the response, changing product and country, quantity 1–5, state taxes, unavailable methods and failure without fallback. Verify no additional requests for virtual upgrades or quantity changes.
- [x] 7.3 With the companion Magento and VSF API changes running locally, inspect the browser requests and amounts for one and two weighted Forevers and two weighted Huggables, then remove Weighted Plush. Compare displayed USD shipping with the corresponding physical bundles' local checkout shipping before tax under the same conditions. Check the rounded value on both steps, preview and mobile bar.
