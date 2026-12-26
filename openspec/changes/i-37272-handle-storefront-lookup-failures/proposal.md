# Proposal

## Why

Catalog errors now reach their callers. A failed product read can make an accepted Magento operation look unsuccessful, cause a later cart edit to delete a line, or interrupt navigation and purchase reporting.

## What Changes

- Keep accepted operations successful when catalog details cannot be refreshed. Protect lines skipped during a failed import until the cart can show them again.
- Complete failed in-site product navigation through the existing error page, including Waggables gift cards. Ignore failures from superseded visits.
- Report confirmed purchases without an extra product search.
- Keep campaign text and coupon links usable without missing prices, retain the last valid variant on error and let the creation wizard recover from a failed draft lookup.

## Capabilities

### New Capabilities

- `promotional-text-directives`: Render current browser campaign content with available prices.
- `product-variant-selection`: Preserve a valid selection when a change fails.
- `customization-draft-restoration`: Settle a failed wizard restore without losing saved work.

### Modified Capabilities

- `cart-synchronization-recovery`: Distinguish product refresh and import failures from cart changes and removals.
- `route-lookup-failure-propagation`: Handle product data failures during browser navigation.
- `ecommerce-data-layer`: Keep purchase reporting independent of catalog availability.

## Impact

Changes are in the UI app's cart and catalog modules, browser router, Google Tag Manager listener, text directives and draft preservation. The companion theme changes own page presentation and server-rendered cache opt-outs. Search rejection, API contracts, category behavior and the payment module stay unchanged.
