# Proposal

## Why

An early campaign response or update from another tab can change the banner and prices before Vue hydrates the server HTML. Vue can then discard visible Storyblok content, leave a stale timer or fail to mount, leaving links unresponsive.

## What Changes

- Keep the server campaign while the root app hydrates the layout, banner and page. Apply the latest browser result immediately after root mount, including an empty campaign from a failed request. Storyblok blocks hydrate separately, even when visible at load.
- Keep requests, action results and campaign tokens available on the current schedule, including the follow-up request when a returning customer's cart has no campaign.
- Apply subsequent changes immediately. When another tab clears storage, clear campaign data and discounts without interrupting later saves.

## Capabilities

### New Capabilities

- `promotion-platform-campaign-synchronization`: Coordinate campaign responses and cross-tab changes with root hydration, pricing and persistence.

### Modified Capabilities

None.

## Impact

The storefront app adds an `afterAppMounted` core hook and uses it in `src/modules/promotion-platform`. Existing banner presentation, price calculation, Storyblok loading and campaign selection rules still apply. The theme and payment repositories need no changes.
