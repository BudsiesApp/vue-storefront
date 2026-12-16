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

### Give each choice one priced SKU and one shipping SKU

Use one ordered, typed Petsies product definition in `src/modules/gift-card/helpers/` shared by the theme and cart labels. Keep the existing Budsies `ConstructorProduct` and its exhaustive records scoped to those three products. Extend the coverage lookup and quantity phrases to also recognize the Petsies definitions rather than widening every Budsies record. Each row below names the bundle for photos and customization metadata, the variant for price **and saved identity**, the physical shipping item, and the optional upgrade.

| Choice | Bundle | Price / `product_sku` | Shipping | Upgrade |
| --- | --- | --- | --- | --- |
| Forevers 10" | `ForeversDog_bundle` | `simpleForeversDog_small` | same as price | `sneak_peek` |
| Forevers 16" | `ForeversDog_bundle` | `simpleForeversDog_medium` | same as price | `sneak_peek` |
| Forevers 24" | `ForeversDog_bundle` | `simpleForeversDog_large` | same as price | `sneak_peek` |
| Golf Head Covers | `golfHeadCoversDog_bundle` | `simpleGolfHeadCoversDog` | same as price | `golf_cover_sneak_peek` |
| Huggables | `petsiesHuggables_bundle` | `simplePetsiesHuggables` | same as price | `sneak_peek_huggables` |
| Pajamas · Short Shirt & Shorts set | `customPajamas_bundle` | `pajamas_short_set` | `pajamas_plaid` | none |
| Pet Pillows · 18" | `customPillow_bundle` | `simplePillow_large` | same as price | none |
| Pet Photo Blankets · woven 50" × 60" | `petsiesCustomCutOutBlankets_bundle` | `petsies_blankets_woven_size_50x60` | `cutOutBlankets_no_background` | none |

Dog products represent the equally priced pet types. The pajama and blanket variants have zero weight; their pattern and background carry the physical weight. Magento estimates the supplied SKU's weight times quantity. Using the virtual SKU would understate shipping. Neither the representative pet nor the pattern or background is a buyer choice.

Load `am_gift_card`, unique bundle, variant and upgrade SKUs together through `product/findProducts`, sizing the query to the distinct list. Use `getCatalogPrice` on the actual priced item and upgrade, not a bundle minimum or a campaign discount. Reuse the upgrade option lookup against the bundle's `customizations` for its name and thumbnail. Adapt the catalog inputs once into the existing `ConstructorCatalogItem` shape so `constructorValuation` and the breakdown consume the same prices. Keep the gift descriptions translatable and specific to the three different services. Derive the active upgrade list from the selected row and remembered switch; no upgrade means an empty list even if the previous switch was on.

### Keep the existing rates, preview and cart boundaries

- Reuse `shippingCountries`: Petsies has the same 149 destinations as the existing snapshot. On mount and country changes dispatch `giftCard/loadShippingAndTaxRates` per shipping SKU. The Vuex action already requests quantities 1–5 via TaskQueue and reuses pending/loaded entries. Read by selected shipping SKU and country and use the checkout region ID for the two tax rates. No static rates, extra cache or retry loop.
- Read designs, open limits and metadata from the store's `am_gift_card` (740). Use `adaptGiftCardImage` and the ported preview for both unmarked exports (including 580 × 259) and the `budsies-3x2-v1` and `petsies-3x2-v1` profiles. Only the profiles use their contracted fonts, fit and glyph warnings. The Petsies profile has no rotation, no starting-size reductions and visible overflow; it still scales the card canvas, to be replaced later by field CSS carrying all required styles. Replace plain image tags throughout the port with `BaseImage` from `src/modules/budsies`, including both preview layers and picker thumbnails. Preserve the viewport's exported aspect ratio, overlay coordinates and 1x/2x sources via `fallbackSrcset`; the wrapper must not change the measured canvas.
- In `ConstructorPreviewPanel`, derive each thumbnail request's height from its width and the design's exported ratio rather than requesting a fixed 256 × 171 crop. Display it at that same exported ratio with `contain`, not the Budsies 580:387 cover crop. Apply sizing, selected borders and keyboard focus rings to the `BaseImage` root or a wrapping element. Move scoped image sizing in the upgrade rows and other ported components to those roots too; parent scoped selectors cannot target the child component's internal `img`.
- Use `makeConstructorCardOptions` and `cart/addItem`. Only product gifts add sibling `budsies_gift_card_builder_choices` via `makeBuilderChoices` with the price SKU, covered quantity, enabled upgrade SKU array and country. Magento round-trips the code and cart identity already includes it. A new size field, synthetic code or separate cart product is unnecessary. Map that SKU to a translatable quantity phrase including the variant and resolve saved upgrade codes to the corresponding catalog wording without requiring loaded page data. `m-gift-card-details` already omits upgrades in checkout.

### Adapt the artwork and product grid within the Budsies layout

Use the rendered Petsies frames for artwork, wording and section order: [desktop 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/?node-id=4166-425), [desktop 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/?node-id=4166-901), [mobile 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/?node-id=4166-1355), [mobile 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/?node-id=4166-1544). Use the Budsies layout and controls where the frames differ. Resize the hero photo, card, decorative background and three illustrations for their rendered sizes and high-density screens. Ship optimized AVIFs in theme assets as Budsies does, rather than the multi-megabyte PNG/JPEG originals.

Use Petsies typography and page-scoped colors, the existing Fera `testimonial_carousel`, `/reviews/`, `MExpandableSection` and `https://support.mypetsies.com/support/home`. Replace the drawing-based FAQ and examples with pet-photo and amount guidance. Let actual scheduling availability drive delivery promises in marketing as well as the form. Render one rating and delivery paragraph across breakpoints instead of copying the Budsies hero's shortened mobile rating and desktop-only delivery line.

Keep the two-column radio grid, spanning Huggables and Pet Photo Blankets across the odd final row of each group as Budsies does for Specialty Commission. Stack on mobile. This keeps all eight choices visible without a carousel, secondary selector or additional state. Use the same translated text on both layouts and product-neutral wording where a control serves different kinds of gifts.

## Risks / Trade-offs

- The current Petsies open maximum is $1,000. Five Forevers 10" cost $995 before shipping and taxes, and three Forevers 24" already cost $1,107. Buyers can therefore complete both steps before Magento refuses the add. Keep the estimate intact and show the existing rejection. Only Other amount validates against the indexed limits. Raising the maximum is a Magento Admin change outside this work.
- The 18 catalog products add about 463 KB of JSON (55 KB compressed) to the initial page state, compared with about 132 KB (19 KB compressed) for eight on Budsies. Keep the full records: a smaller projection for photos and upgrade metadata could leave incomplete bundles in the shared product store for later navigation.
- The representative variants, saved phrases and country snapshot are maintained with the storefront. If pet-type pricing, shipping weights or product options diverge, revisit the mapping. Live prices and rates remain catalog and Magento data.
- Eight shipping SKUs mean eight requests per new country. Reusing the existing prefetch and deduplication keeps product changes immediate without a new backend batch API.
- The app and Petsies theme need to ship together. The app's CI also pairs it with Budsies, Education and Waggables themes and `optimuspro` payment; keeping the existing helper signatures usable avoids unrelated changes there. No payment, cache, VSF API or Magento repository changes are needed.

### Judge printable characters per field font

Magento exports one `font_family` per field, and the faces differ in coverage (La Belle Aurore has no Cyrillic, Playfair Display has no U+01FD). The preview keeps one generated character list per non-Montserrat face, and the Montserrat list serves every Montserrat face and any family it does not know. The page passes each field's family from the selected design to the form, so the form's note and the preview's boxes use the same rule (cost rung 3: extend the existing helper by a family argument).

Magento also positions each face's text by the face's own baseline: Dompdf places the first baseline of a line differently for faces with other ascent and descent, so `CardFormat` carries a baseline shift per family, with Montserrat's value unchanged. A face that is shipped but has no shift would print displaced from the preview.
