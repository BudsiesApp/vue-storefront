# Proposal

## Why

Christmas buyers need to give a complete Budsie or Selfie rather than guess a gift card amount. Before the December 22–25 peak, a dedicated constructor will cover the plushies, optional upgrades, standard shipping and the destination country's highest applicable taxes in a whole-dollar Amasty gift card, so the recipient does not pay extra.

## What Changes

- Replace the Budsies gift card form at `/giftcards/` with a responsive two-step constructor between Storyblok content above and below it. Its texts, section order and step 1/step 2 summary content follow the interim mockup under the [page requirement and agreed exceptions](specs/gift-card-constructor/spec.md#requirement-dedicated-responsive-constructor-page); colors, typography and prices follow the theme's established components and variables.
- Calculate a whole-USD balance from rounded-up catalog unit prices, quantity 1–5, a single upgrades switch, shipping and the independent maximum goods/shipping tax rates. Exclude campaign discounts. Show whole amounts without cents in USD; in other currencies convert the rounded USD amounts and format normally with cents, without rounding up again. Convert the USD total directly so it matches the cart, accepting minor-unit display gaps between rows or per-unit lines and totals. Preserve the emailed card's USD formatting in the preview and send the unchanged USD value to the cart.
- Replace the hard-coded shipping rates with Magento's store-scoped `shipping-and-tax-rates` endpoint through an uncached VSF API pass-through. Its response is `{ goods_tax_rate, shipping_tax_rate, shipping_rates }`. Use matching shipping-and-tax names in the storefront, documentation and local Magento stub. Keep the 149-country list and coverage phrases. Load both plushes' rates in the browser after mount and on country changes only; distinguish loading, unshippable, failed and loaded summaries, and permit Next only with catalog and rates ready.
- Show tax only as a step 1 “Tax” row without a detail line, hidden at zero. Keep tax wording out of the balance note, coverage sentence, preview, step 2 summary and cart payload text.
- Offer the Amasty designs assigned to product 740 for the store view, render live previews from indexed template geometry/styles, validate recipient details and offer delivery choices according to the [constructor requirements](specs/gift-card-constructor/spec.md#requirement-christmas-or-immediate-delivery).
- Add one virtual gift card for product 740 with the calculated custom amount and the buyer's builder choices (`budsies_gift_card_builder_choices`: plush bundle SKU, quantity, upgrade SKUs, shipping country) through the existing cart flow; the coverage sentence is shown on the page only. Include builder choices and scheduled/immediate delivery mode in cart identity, independently of the returned date format; the scheduled time zone does not participate in identity.
- Leave cart/checkout presentation unchanged.
- Align with #37352 through the [API and settings boundary](design.md#6-keep-scheduling-settings-and-confirmed-names-at-the-gift-card-boundary), reusing SSR-loaded settings and supporting the backend rollout gap.

## Capabilities

### New Capabilities

- `gift-card-constructor`: Budsies gift configuration, Magento shipping and tax rates, whole-USD valuation and currency display, template preview, recipient/delivery choices, cart payload and identity.

### Modified Capabilities

- `cart-item-pricing`: Explicitly exclude the constructor's coverage valuation from campaign-aware displayed product pricing, without changing ordinary product or cart prices.

## Impact

- App repository: `src/modules/gift-card` types, focused helpers/composables and any required loading action; `core/modules/cart/helpers/productChecksum.ts` and related reconciliation tests.
- Theme submodule/repository `vsf-capybara` at `src/themes/petsies-capybara`: route, constructor page/components, translations and tests.
- Companion repository `vue-storefront-api`: GET `/api/ext/budsies/shipping-and-tax-rates` in the `budsies` extension, forwarding the existing store context and query to Magento without validation or caching.
- Existing catalog Vuex loading, backend settings, currency formatting, Storyblok rendering and `cart/addItem` remain the integration boundaries. No new runtime dependency is planned.
- External prerequisites, not production Magento implementation here: #37352 REST delivery and builder-choices support, indexed field styles, new templates and Magento configuration, plus GET `/V1/budsies/shipping-and-tax-rates` with maximum tax rates and `shipping_rates`. Release with or after that endpoint; there is no hard-coded fallback. Storyblok content is authored/published separately. No payment-submodule changes are included.
