# Proposal

## Why

Christmas buyers need to give a complete Budsie or Selfie rather than guess a gift card amount. Before the December 22–25 peak, a dedicated constructor will price the plushies, optional upgrades and standard shipping, then purchase the existing Amasty gift card for that value.

## What Changes

- Add the Budsies-only `/gift-a-budsie/` page with Storyblok content above and below a responsive two-step constructor.
- Calculate a cents-accurate USD balance from catalog prices, quantity 1–5, a single upgrades switch and the actual shippable-country list; display selection, summary, total and action amounts in the visitor's currency without campaign discounts, and the card preview balance in USD to match the email.
- Select Amasty designs by per-plush image IDs, render live previews from indexed template geometry/styles, validate recipient details and offer Christmas Morning or Send Now delivery.
- Add one virtual gift card for product 740 with the calculated custom amount and generated coverage text through the existing cart flow. Include coverage, scheduled/immediate delivery mode and scheduled time zone in cart identity, independently of the returned date format.
- Preserve `/giftcards/`, including its current design choices, and leave cart/checkout presentation unchanged.
- Isolate provisional API/index contracts needed from #37352; render safely before those backend additions exist without claiming scheduled email delivery already works.

## Capabilities

### New Capabilities

- `gift-card-constructor`: Budsies gift configuration, shipping/amount calculation, template preview, recipient/delivery choices, cart payload and identity, and legacy-page compatibility.

### Modified Capabilities

- `cart-item-pricing`: Explicitly exclude the constructor's coverage valuation from campaign-aware displayed product pricing, without changing ordinary product or cart prices.

## Impact

- App repository: `src/modules/gift-card` types, focused helpers/composables and any required loading action; `core/modules/cart/helpers/productChecksum.ts` and related reconciliation tests.
- Theme submodule/repository `vsf-capybara` at `src/themes/petsies-capybara`: route, constructor page/components, `/giftcards/` design filtering, translations and tests.
- Existing catalog Vuex loading, currency formatting, Storyblok rendering and `cart/addItem` remain the integration boundaries. No new runtime dependency is planned.
- External prerequisites, not changes here: #37352 REST delivery/coverage support, indexed field styles, new templates and Magento configuration. Storyblok content is authored/published separately. No payment submodule, Magento repository or VSF API implementation changes are included.
