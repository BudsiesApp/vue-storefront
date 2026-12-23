# Proposal

## Why

The campaign title in the top promotion banner is a native link, so a storefront path reloads the whole page. Other storefront links to the same pages, including the promotional image banner, open without a reload.

## What Changes

- A campaign title linked to a storefront path opens that page without a page reload.
- A campaign title linked to a full web address keeps opening exactly that address.
- Both still open in the same tab, and the look of the title does not change.
- Links in the banner description stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `promotion-platform-regular-banner`: The campaign title link opens a storefront path without a page reload.

## Impact

The change affects `src/modules/promotion-platform/components/Banner.vue` and its component test. All five storefronts use this component. Magento and the campaign data need no changes. The promotional image banner belongs to the theme repository, where its handling of full web addresses is fixed separately.
