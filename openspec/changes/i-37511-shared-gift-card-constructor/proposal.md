# Proposal

## Why

Petsies and Budsies maintain separate copies of the gift card purchase flow. Changing the initial selection and Next behavior in #37509 took two implementations and two sets of regression tests. The next change to a shared step should take one.

## What Changes

- Move the common two-step form, preview, calculations, navigation, validation and cart submission into the existing VueStorefront `gift-card` module. Remove the duplicate implementations from both themes.
- Give each theme a configuration for its products, labels, display choices and optional sections. Use one setting for the entire memorial feature. Keep the two upgrade selection rules, weighted shipping and seasonal promotion where they differ.
- Keep marketing content, assets and brand styling in `vsf-capybara`. Preserve each storefront's current `/giftcards/` experience on mobile and desktop, including its values and cart data.
- Run the same component scenarios against both configurations and retain focused tests for the differences.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This refactor preserves `gift-card-constructor`, `gift-card-preview-rendering`, `gift-card-page-presentation`, `gift-card-cart-presentation` and the theme's `gift-card-design-images` contract. There is no behavior delta.

## Impact

The app owns the shared implementation in `src/modules/gift-card`. The Petsies and Budsies branches of `vsf-capybara` consume it. Education, Bulk Orders and Waggables keep their existing routes and behavior without adopting the constructor. No Magento, VSF API, payment, cart format, dependency or data changes are required.
