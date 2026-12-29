# Design

## Context

The app's `gift-card-constructor` contract includes the Petsies selection and personalization requirements introduced by #37479. The shared app supplies catalog adapters, labels, image adaptation and cart identity; the Petsies theme owns the page interaction. `getProductOptions` explicitly lists fields to send, and `createCartItemForUpdate` strips gift options on quantity updates.

## Goals / Non-Goals

Reuse the current SKU query, valuation, gift card cart line and design data. Keep the Petsies decision local to the constructor. Avoid new rate calculations, a second customization engine or a new cart endpoint.

## Decisions

### Resolve memorial options from the current product

The [Petsies storefront mockup](../../../src/themes/petsies-capybara/openspec/changes/i-37487-petsies-memorial-gift-cards/mockups/memorial-gift-card-page.html) places one optional question before both paths. The answer belongs to the whole card. Only the calculated path uses it to extend the existing upgrade list.

Extend `petsies-constructor-products.ts` with exactly two ordered memorial candidates, distinct preferences and translatable names: `memory_pocket` (Memory Pocket), then `heartbeat_insert` (Heartbeat Sound Insert). Append the two distinct SKUs to `petsiesConstructorSkus()` for the existing query. Forevers offers both after Weighted Plush without a size restriction. Huggables offers Sneak Peek, Weighted Plush and, after Yes, Heartbeat Sound Insert. The other four products offer neither keepsake. Keep all existing regular lists and size restrictions. Do not add Voice Recorder or Huggables Faux Fur or make the two keepsakes mutually exclusive.

Keep the ordinary product adapter usable without the two extra options. On Yes for a calculated gift, append only the selected bundle's enabled matching options to its regular list in candidate order. Use the existing customization values for thumbnails and SKU prices for regular/special pricing, including zero. Retain the constructor's incomplete-catalog behavior for a required price, without treating an unoffered option as a missing required SKU. An unconditional pair in every product definition would make valid products unavailable.

The theme filters the resulting eligible list by selected preferences. Existing `constructorValuation` and `makeBuilderChoices` consume only active upgrades; the shortcut uses the whole eligible list. `petsiesUpgradeNames` also supplies saved cart labels without another catalog request. Only Weighted Plush selects a combined shipping rate.

### Keep the two signals separate

Carry optional boolean `is_memorial` from `GiftCardImage` through `adaptGiftCardImage` as `isMemorial` without changing the array order. An absent flag is unmarked. The Petsies theme derives the automatic selection from its picker order until the buyer explicitly picks a design. Both previews and the existing cart image field use the resulting ID. Whether the buyer picked it stays local to the page.

Type `budsies_gift_card_memorial_answer` as an optional `'yes' | 'no' | 'unanswered'` on product option extension attributes. It is a sibling of `am_giftcard_options` and `budsies_gift_card_builder_choices`. The latter remains product-only; the image flag cannot stand for an answer because every design is always selectable.

Include the answer in `src/modules/shared/helpers/get-product-options.function.ts` for new lines and in the Amasty branch of `productChecksum` for local and returned cards. Omit the identity member for absent data to preserve existing checksums. On an existing item, remove the field with the other gift options in `createCartItemForUpdate` so a quantity change cannot replace the saved options. Leave `productsEquals` using the existing checksum. The VSF API forwards the cart item and catalog data without a gift-card field mapping; no proxy changes are needed.

This uses existing helpers (cost rung 2) with small additions (rung 4) where the fixed SKU list, field projection and checksum would otherwise lose the requested data.

## Risks / Trade-offs

- The regular list is variant-specific while neither memorial option currently has a size rule. If the catalog later restricts a keepsake by size, update the variant mapping as for Toe Beans.
- With no manual pick, Yes previews A1 in either season. No returns to Magento's first design: A3 Snowfall in December or B3 Turquoise after the January reorder. Derive these defaults from order and flags alone. Keep an interleaved fixture to exercise stable ordering beyond this particular assignment.
- Two modified Petsies requirements originate in the active #37479 change. Sync/archive that change before this one so the replacements apply to their original blocks.

## Migration Plan

Release Magento answer support and publish the #37481 images with their flags in the December assignment order from Magento's `gift-card-storefront-template-data` change before the coordinated app and Petsies theme release. Pin the companion theme revision. If the page is withdrawn, retain shared cart handling and Magento support for answers already in carts.
