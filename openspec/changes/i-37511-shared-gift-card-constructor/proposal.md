# Proposal

## Why

Changing the initial selection and Next behavior in #37509 took two implementations and two sets of regression tests. A shared form still leaves two layouts to maintain if theme styles depend on its internal markup. A developer should be able to change a step or its layout once and test it on both storefronts.

## What Changes

- Move the Petsies two-step form and format-aware preview into VueStorefront's `gift-card` module as the base for both stores. Share calculations, navigation, validation and cart submission. Remove the duplicate implementations from both themes.
- Give each theme a configuration for its products, labels, summary breakdown and optional sections. Use one setting for the entire memorial feature. Keep the two upgrade selection rules, weighted shipping and seasonal promotion where they differ.
- Give Other amount the same numeric keypad and whole-dollar validation on both stores. Petsies gains the mobile keypad. Both stores accept entries such as `50.00` based on their value within the configured limits.
- Share one responsive layout. Budsies adopts the shared product grid and price spacing, section dividers, mobile fixed bar and button sizing. A lone product such as Specialty Commission fills its row.
- Keep brand colors, typography, marketing, the Budsies Creativity Kit, fonts and artwork in `vsf-capybara`. Themes supply brand settings on the outer page. Apart from Other amount entry, preserve buyer behavior, choices, messages, values and cart data on mobile and desktop. Limit visual changes to the shared layout.
- Run the same component scenarios against both configurations. Keep tests that read shipped fonts in the two themes that supply them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: Other amount requests a numeric keypad on mobile and uses one value-based validation rule on Petsies and Budsies. The summary shows the accepted value before Add to Cart.
- `gift-card-page-presentation`: Both storefronts use the same responsive constructor layout and size design thumbnails in proportion to the artwork. Each retains its brand colors, typography and content.

`gift-card-preview-rendering` and `gift-card-cart-presentation` remain unchanged. The theme specs `petsies-memorial-gifts` and `gift-card-design-images` stay as written. The app supplies the shared controls and preload logic.

## Impact

The app owns the shared implementation in `src/modules/gift-card`. The Petsies and Budsies branches of `vsf-capybara` consume it. Education, Bulk Orders and Waggables keep the constructor deleted during the normal upstream port. This change contributes no file changes to those themes. No Magento, VSF API, payment, cart format, dependency or data changes are required.
