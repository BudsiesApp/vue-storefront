# Proposal

## Why

Petsies and Budsies maintain separate copies of the gift card purchase flow. Changing the initial selection and Next behavior in #37509 took two implementations and two sets of regression tests. The next change to a shared step should take one.

## What Changes

- Move the Petsies two-step form and format-aware preview into VueStorefront's `gift-card` module as the base for both stores. Share calculations, navigation, validation and cart submission. Remove the duplicate implementations from both themes.
- Give each theme a configuration for its products, labels, display choices and optional sections. Use one setting for the entire memorial feature. Keep the two upgrade selection rules, weighted shipping and seasonal promotion where they differ.
- Give Other amount the same numeric keypad and whole-dollar validation on both stores. Petsies gains the mobile keypad. Both stores accept entries such as `50.00` based on their value within the configured limits.
- Keep marketing content, assets and brand styling in `vsf-capybara`. Apart from Other amount entry, preserve each storefront's current `/giftcards/` experience on mobile and desktop, including its values and cart data.
- Run the same component scenarios against both configurations. Keep tests that read shipped fonts in the two themes that supply them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: Other amount requests a numeric keypad on mobile and uses one value-based validation rule on Petsies and Budsies. The summary shows the accepted value before Add to Cart.

`gift-card-preview-rendering`, `gift-card-page-presentation` and `gift-card-cart-presentation` remain unchanged. The theme specs `petsies-memorial-gifts` and `gift-card-design-images` stay as written: they describe the presentation and image loading buyers receive from the assembled storefront. The app supplies the shared controls and preload logic; each theme still selects and styles its experience.

## Impact

The app owns the shared implementation in `src/modules/gift-card`. The Petsies and Budsies branches of `vsf-capybara` consume it. Education, Bulk Orders and Waggables keep the constructor deleted during the normal upstream port. This change contributes no file changes to those themes. No Magento, VSF API, payment, cart format, dependency or data changes are required.
