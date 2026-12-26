# Proposal

## Why

Catalog errors now reach their callers. A failed product read can make an accepted Magento operation look unsuccessful, cause a later cart edit to delete a line, or interrupt navigation and purchase reporting.

## What Changes

- Keep accepted operations successful when catalog details cannot be refreshed. Protect Magento lines skipped because their product lookup failed until the cart can show them again.
- Complete failed in-site product navigation through the existing error page, including Waggables gift cards. Ignore failures from superseded visits.
- Report confirmed purchases without an extra product search.
- Keep the latest campaign text and coupon links usable without missing prices and retain the last valid variant on error.
- Let later form loads request rush options after a failure. Keep a failed wizard draft available for the next visit until the customer chooses a product. That choice can replace the draft, even for the same product.

## Capabilities

### New Capabilities

- `promotional-text-directives`: Render current browser campaign content with available prices.
- `product-variant-selection`: Preserve a valid selection when a change fails.
- `customization-draft-restoration`: Finish a failed restore and protect the draft until an explicit product choice.

### Modified Capabilities

- `cart-synchronization-recovery`: Distinguish product refresh and import failures from cart changes and removals.
- `route-lookup-failure-propagation`: Handle product data failures during browser navigation.
- `ecommerce-data-layer`: Keep purchase reporting independent of catalog availability.

## Impact

Changes are in the UI app's cart, catalog and rush option actions, browser router, Google Tag Manager listener, text directives and draft preservation. The companion theme supplies the wizard's explicit selection signal, page presentation and server-rendered cache opt-outs. Search rejection, API contracts, category behavior and the payment module stay unchanged.
