# Proposal

## Why

Christmas buyers need to give a complete Budsie or Selfie rather than guess a gift card amount. Before the December 22–25 peak, a dedicated constructor will price the plushies, optional upgrades and standard shipping, then purchase the existing Amasty gift card for that value.

## What Changes

- Replace the Budsies gift card form at `/giftcards/` with a responsive two-step constructor between Storyblok content above and below it. Its texts, section order and step 1/step 2 summary content follow the interim mockup under the [page requirement and agreed exceptions](specs/gift-card-constructor/spec.md#requirement-dedicated-responsive-constructor-page); colors, typography and prices follow the theme's established components and variables.
- Calculate a cents-accurate USD balance from catalog prices, quantity 1–5, a single upgrades switch and the actual shippable-country list; display selection, summary, total and action amounts in the visitor's currency without campaign discounts, and the card preview balance in USD to match the email.
- Offer the Amasty designs assigned to product 740 for the store view, render live previews from indexed template geometry/styles, validate recipient details and offer delivery choices according to the [constructor requirements](specs/gift-card-constructor/spec.md#requirement-christmas-or-immediate-delivery).
- Add one virtual gift card for product 740 with the calculated custom amount and generated coverage text through the existing cart flow. Include coverage, scheduled/immediate delivery mode and scheduled time zone in cart identity, independently of the returned date format.
- Leave cart/checkout presentation unchanged.
- Align with #37352 through the [API and settings boundary](design.md#6-keep-scheduling-settings-and-confirmed-names-at-the-gift-card-boundary), reusing SSR-loaded settings and supporting the backend rollout gap.

## Capabilities

### New Capabilities

- `gift-card-constructor`: Budsies gift configuration, shipping/amount calculation, template preview, recipient/delivery choices, cart payload and identity.

### Modified Capabilities

- `cart-item-pricing`: Explicitly exclude the constructor's coverage valuation from campaign-aware displayed product pricing, without changing ordinary product or cart prices.

## Impact

- App repository: `src/modules/gift-card` types, focused helpers/composables and any required loading action; `core/modules/cart/helpers/productChecksum.ts` and related reconciliation tests.
- Theme submodule/repository `vsf-capybara` at `src/themes/petsies-capybara`: route, constructor page/components, translations and tests.
- Existing catalog Vuex loading, backend settings, currency formatting, Storyblok rendering and `cart/addItem` remain the integration boundaries. No new runtime dependency is planned.
- External prerequisites, not changes here: #37352 REST delivery/coverage support, indexed field styles, new templates and Magento configuration. Storyblok content is authored/published separately. No payment submodule, Magento repository or VSF API implementation changes are included.
