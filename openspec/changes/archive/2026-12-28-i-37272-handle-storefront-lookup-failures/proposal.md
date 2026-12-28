# Proposal

## Why

Catalog errors now reach their callers. A failed product read can make an accepted Magento operation look unsuccessful, cause a later cart edit to delete a line, or interrupt navigation and purchase reporting.

## What Changes

- Keep accepted operations successful when catalog details cannot be refreshed. Show a Magento line whose product lookup failed, or whose product search does not find, with the data Magento sent. A later cart update adds the product details when they are available.
- After Magento rejects an update of a cart item, return the item to the quantity and choices Magento last accepted.
- Complete failed in-site product navigation through the existing error page, including Waggables gift cards. Ignore failures from superseded visits.
- Report confirmed purchases without an extra product search.
- Keep the latest campaign text and coupon links usable without missing prices and retain the last valid variant on error.
- Let later form loads request rush options after a failure. If wizard restoration fails, keep the draft until the customer or a link selects a product. That selection may replace the draft, even for the same product.

## Capabilities

### New Capabilities

- `promotional-text-directives`: Render current browser campaign content with available prices.
- `product-variant-selection`: Preserve a valid selection when a change fails.
- `customization-draft-restoration`: Finish a failed restore and resume normal draft saving and cleanup.

### Modified Capabilities

- `cart-synchronization-recovery`: Keep accepted changes when a product refresh fails, show items without product details, and return a rejected change to the accepted state.
- `route-lookup-failure-propagation`: Handle product data failures during browser navigation.
- `ecommerce-data-layer`: Keep purchase reporting independent of catalog availability.

## Impact

Changes are in the UI app's cart, catalog and rush option actions, browser router, Google Tag Manager listener, text directives and draft preservation. The companion theme handles page presentation and server-rendered cache opt-outs. Search rejection, API contracts, category behavior and the payment module stay unchanged.
