# Proposal

## Why

Shoppers see a promotion at the top of the storefront but cannot follow its title to the page Marketing chose. Magento can supply that destination separately from the title text.

## What Changes

- Make the entire title a same-tab link when the selected campaign supplies `countdown.title_url`, with or without a timer.
- Underline the link and keep the configured banner text color. Keep the existing plain title for campaigns without a destination, including older cached responses.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `promotion-platform-regular-banner`: Support linked titles wherever the shared top banner appears, for default, campaign-link and cart selections.

## Impact

The change affects the Promotion Platform `CountdownBanner` type, `Banner.vue` and its component tests. Petsies, Budsies, Budsies Education, Waggables and Bulk Orders use this component. The VSF API, theme repositories and campaign selection logic need no changes.
