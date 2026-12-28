# Design

## Context

The app owns the `gift-card-*` contracts, catalog pricing, valuation, rates, card rendering helpers and saved-choice decoding. The Petsies theme already renders cart and checkout details, but `router/index.js` still points `gift-cards` at `pages/GiftCards.vue`. The constructor and its tests live on the theme's `origin/budsies-theme` at `8dd2b772`, including the sender-prefill and US-state fixes.

## Goals / Non-Goals

Carry over that implementation and keep the differences concentrated in the Petsies catalog, labels and presentation. Reuse the same valuation and saved card from selection to checkout. No cross-brand page framework, changes to other themes, merge safeguards, new card rendering profile, Admin changes, email work or seasonal artwork scheduler.

## Decisions

### Port the constructor, including its control dependencies

Use the Budsies `pages/GiftCardConstructor.vue`, `components/gift-card-constructor/`, their tests and the existing card fonts with their license as the starting point. Replace the old page at the existing route and keep its aliases. Delete `pages/GiftCards.vue` along with its private `components/organisms/o-gift-card-order-form.vue` and `components/interfaces/gift-card-order-form-data.interface.ts`; no other Petsies component uses them.

Bring over the optional `max` behavior of `a-custom-product-quantity` and the opt-in search fields, order preservation and deselection handling of `m-multiselect`. Without those changes the port cannot enforce five units or search by state code. Keep the Petsies control defaults for other callers. Carry over the page model used by product and checkout browser tests.

Retain the composables, `asyncData` catalog load, application services, browser-only session listeners, typed child handles, validation and shared regular/mobile submit path. Keep `SfRadio`, `SfHeading`, `SfInput`, `SfSelect`, `SfButton` and theme controls for standard interactions. Remove kit fetching, seasonal visibility and markup from the port. Christmas **delivery** still uses `backend-settings` and the existing time-zone helpers.

This reuses the supported components and services (cost rungs 1–3). Small adapters (rung 4) are necessary because the original constructor assumes one bundle price and one saved bundle code per choice. Those cannot distinguish three Forevers sizes. Rewriting the page or building a shared page engine would duplicate or generalize behavior beyond this change.

### Give each choice one priced SKU and one base shipping SKU

Use one ordered, typed Petsies product definition in `src/modules/gift-card/helpers/` shared by the theme and cart labels. Keep the existing Budsies `ConstructorProduct` and its exhaustive records scoped to those three products. Extend the coverage lookup and quantity phrases to also recognize the Petsies definitions rather than widening every Budsies record. Each row below names the bundle for photos and customization metadata, the variant for price **and saved identity**, the physical shipping item, and the eligible upgrades in display and saved order.

| Choice | Bundle | Price / `product_sku` | Shipping | Eligible upgrade SKUs |
| --- | --- | --- | --- | --- |
| Forevers 10" | `ForeversDog_bundle` | `simpleForeversDog_small` | same as price | `sneak_peek`, `weighted_plushies` |
| Forevers 16" | `ForeversDog_bundle` | `simpleForeversDog_medium` | same as price | `sneak_peek`, `toe_beans`, `weighted_plushies` |
| Forevers 24" | `ForeversDog_bundle` | `simpleForeversDog_large` | same as price | `sneak_peek`, `toe_beans`, `weighted_plushies` |
| Huggables | `petsiesHuggables_bundle` | `simplePetsiesHuggables` | same as price | `sneak_peek_huggables`, `weighted_plushies` |
| Golf Head Covers | `golfHeadCoversDog_bundle` | `simpleGolfHeadCoversDog` | same as price | `golf_cover_sneak_peek` |
| Pajamas · Short Shirt & Shorts set | `customPajamas_bundle` | `pajamas_short_set` | `pajamas_plaid` | none |
| Pet Pillows · 18" | `customPillow_bundle` | `simplePillow_large` | same as price | none |
| Pet Photo Blankets · woven 50" × 60" | `petsiesCustomCutOutBlankets_bundle` | `petsies_blankets_woven_size_50x60` | `cutOutBlankets_no_background` | none |

Dog products represent the equally priced pet types. The pajama and blanket variants have zero weight; their pattern and background carry the physical weight. Using the virtual SKU would understate shipping. Neither the representative pet nor the pattern or background is a buyer choice.

Replace the single Petsies `upgradeSku` with an ordered list per variant. The Forevers bundle lists Toe Beans even for a lookup by the 10" variant, but its availability rule permits only medium and large. Huggables has no Toe Beans option. Encode those limits in the existing fixed choices. Use `toe_beans` for the gift value; the recipient chooses the color when ordering. Neither color SKUs nor unrelated bundle options are gift upgrades.

Load `am_gift_card`, unique bundle, variant and upgrade SKUs together through `product/findProducts`, sizing the query to the distinct list. Pass the row's list to `adaptCatalogItem` to resolve each option and thumbnail against that bundle's `customizations` and each price against its SKU. Keep the existing special-price and incomplete-catalog behavior. Extend `petsiesUpgradeNames` and the theme's translated gift descriptions for Toe Beans and Weighted Plush.

### Select upgrades once for the whole gift

Define the typed SKU-to-preference mapping beside `petsiesUpgradeNames` in `src/modules/gift-card/helpers/petsies-constructor-products.ts`. Map `sneak_peek`, `sneak_peek_huggables` and `golf_cover_sneak_peek` to one Sneak Peek preference, `toe_beans` to Toe Beans and `weighted_plushies` to Weighted Plush. Keep each SKU for pricing, copy and saved choices.

In the Petsies theme's `useConstructor`, replace the single `upgradesEnabled` preference with those three initially off preferences. Filter the selected variant's ordered catalog upgrades by these preferences; amount gifts have no active upgrades. Changing variants preserves hidden preferences. Eligibility depends only on the variant, independently of any memorable option.

Reuse the labeled switch and `BaseImage` in `ConstructorUpgrades` for each option. “Add our most popular upgrades” appears for two or more eligible options. Derive its checked state from whether all of them are on. It has no stored state, SKU or charge. This small change to the Petsies selection model (rung 4) lets buyers remove expensive upgrades individually, which the Budsies all-or-nothing switch cannot do.

Handle the buyer's action directly. Turning the shortcut on enables all currently eligible preferences and leaves hidden preferences untouched. Turning it off clears all three, including hidden ones. An individual switch changes only its own preference. Do not clear preferences when an individual edit or variant change merely makes the shortcut appear off.

Keep the full catalog item for the controls. Sum all eligible upgrade prices in USD cents, convert once with `formatDisplay`, and label the shortcut “Full set: {price} per plush” without a plus sign. This figure stays the same through partial selections and quantity changes. Recompute it for a different variant or currency. Use translated gift descriptions: silicone paw pads with color chosen by the recipient later, and a sewn-in weighted insert for a heavier hug. Do not equate catalog shipping weight with the insert's actual weight.

Pass a copy containing only active upgrades to `constructorValuation` with its existing upgrades flag enabled when the list is nonempty. Use that same list for the aggregate upgrade row (including while rates load), recap names and `makeBuilderChoices` codes. Sum selected per-unit cents before multiplying by quantity. The shortcut is never a separate charge.

### Rate the selected physical combination

Keep the browser-only prefetch of eight base shipping SKUs on mount and country changes for the existing 149 destinations. In `useConstructor`, derive `upgradeSku=weighted_plushies` only from the **active** list. Sneak Peek and Toe Beans are virtual. On mount, watch the active weighted request identity (base shipping SKU, country and upgrade) and dispatch `giftCard/loadShippingAndTaxRates` on demand for that combination. Switching off, choosing an ineligible product or choosing an amount must stop using the weighted result immediately, even if it is still pending.

Extend the Vuex action with optional `upgradeSku`. Append it only when present to the existing TaskQueue GET for quantities 1–5. Share one key helper between dispatch and lookup: preserve `sku:countryId` for ordinary requests and append `:weighted_plushies` for combined rates. Keep pending/loaded deduplication. Each response updates only its own entry. Use the current entry for status, cheapest method by quantity and tax rates by checkout region ID. Retain placeholders and product purchase blocking while that entry is missing, loading, failed or unshippable. Never substitute a base rate for a weighted request or vice versa.

The VSF API forwards the optional field to Magento. Magento rates `(base weight + upgrade weight) × quantity` as one shipment using store catalog weights and carrier configuration. The single-SKU estimate cannot express the combined weight, and adding separate prices would apply the carrier's weight steps twice. Checkout for the same physical bundle is the reference for standard shipping before tax.

### Keep the existing preview and cart boundaries

- Read designs, open limits and metadata from the store's `am_gift_card` (740). Use `adaptGiftCardImage` and the ported preview for both unmarked exports (including 580 × 259) and the `budsies-3x2-v1` and `petsies-3x2-v1` profiles. Only the profiles use their contracted fonts, fit and glyph warnings. The Petsies profile has no rotation, no starting-size reductions and visible overflow; it still scales the card canvas, to be replaced later by field CSS carrying all required styles. Replace plain image tags throughout the port with `BaseImage` from `src/modules/budsies`, including both preview layers and picker thumbnails. Preserve the viewport's exported aspect ratio, overlay coordinates and 1x/2x sources via `fallbackSrcset`; the wrapper must not change the measured canvas.
- In `ConstructorPreviewPanel`, derive each thumbnail request's height from its width and the design's exported ratio rather than requesting a fixed 256 × 171 crop. Display it at that same exported ratio with `contain`, not the Budsies 580:387 cover crop. Apply sizing, selected borders and keyboard focus rings to the `BaseImage` root or a wrapping element. Move scoped image sizing in the upgrade rows and other ported components to those roots too; parent scoped selectors cannot target the child component's internal `img`.
- Use `makeConstructorCardOptions` and `cart/addItem`. Only product gifts add sibling `budsies_gift_card_builder_choices` via `makeBuilderChoices` with the price SKU, covered quantity, enabled upgrade SKU array and country. Magento round-trips the code and cart identity already includes it. A new size field, synthetic code or separate cart product is unnecessary. Map that SKU to a translatable quantity phrase including the variant and resolve saved upgrade codes to the corresponding catalog wording without requiring loaded page data. `m-gift-card-details` already omits upgrades in checkout.

### Adapt the artwork and product grid within the Budsies layout

Use the rendered Petsies frames for artwork, wording and section order: [desktop 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/?node-id=4166-425), [desktop 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/?node-id=4166-901), [mobile 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/?node-id=4166-1355), [mobile 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/?node-id=4166-1544). Use the Budsies layout and controls where the frames differ. Resize the hero photo, card, decorative background and three illustrations for their rendered sizes and high-density screens. Ship optimized AVIFs in theme assets as Budsies does, rather than the multi-megabyte PNG/JPEG originals.

Use Petsies typography and page-scoped colors, the existing Fera `testimonial_carousel`, `/reviews/`, `MExpandableSection` and `https://support.mypetsies.com/support/home`. Replace the drawing-based FAQ and examples with pet-photo and amount guidance. Let actual scheduling availability drive delivery promises in marketing as well as the form. Render one rating and delivery paragraph across breakpoints instead of copying the Budsies hero's shortened mobile rating and desktop-only delivery line.

Keep the two-column radio grid with four choices per group, stacked on mobile. Use the same translated text on both layouts and product-neutral wording where a control serves different kinds of gifts.

## Risks / Trade-offs

- The current Petsies open maximum is $1,000. Five Forevers 10" cost $995 before shipping and taxes, and three Forevers 24" already cost $1,107. Buyers can therefore complete both steps before Magento refuses the add. Keep the estimate intact and show the existing rejection. Only Other amount validates against the indexed limits. Raising the maximum is a Magento Admin change outside this work.
- Toe Beans and Weighted Plush add two distinct products to the original 18-product request. Keep the full records: a smaller projection for photos and upgrade metadata could leave incomplete bundles in the shared product store for later navigation.
- The representative variants, saved phrases and country snapshot are maintained with the storefront. If pet-type pricing, shipping weights or product options diverge, revisit the mapping. Live prices and rates remain catalog and Magento data.
- Loading combined rates on demand adds a wait on the first weighted selection per SKU and country, avoiding four extra requests for buyers who never choose Weighted Plush. Quantity changes use the same response.
- Release the Magento estimate extension, then the VSF API pass-through, then the app and Petsies theme together. An older proxy drops `upgradeSku`. Keep ordinary callers compatible, including the Budsies, Education and Waggables themes paired by CI.

### Judge printable characters per field font

Magento exports one `font_family` per field, and the faces differ in coverage (La Belle Aurore has no Cyrillic, Playfair Display has no U+01FD). The preview keeps one generated character list per non-Montserrat face, and the Montserrat list serves every Montserrat face and any family it does not know. The page passes each field's family from the selected design to the form, so the form's note and the preview's boxes use the same rule (cost rung 3: extend the existing helper by a family argument).

Magento also positions each face's text by the face's own baseline: Dompdf places the first baseline of a line differently for faces with other ascent and descent, so `CardFormat` carries a baseline shift per family, with Montserrat's value unchanged. A face that is shipped but has no shift would print displaced from the preview.
