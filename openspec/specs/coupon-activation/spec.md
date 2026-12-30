# coupon-activation Specification

## Purpose
TBD: Update Purpose after archive.

## Requirements

### Requirement: Initial URL coupon activation is client-only
The storefront SHALL process the initial `coupon_code` query parameter through the public browser coupon activation API after client initialization. It SHALL read the parameter from Vue Router's current route query, support URL-encoded values, and submit a decoded code once during the initial router-ready callback.

#### Scenario: Campaign URL activates a coupon
- **WHEN** a customer loads a storefront URL containing `coupon_code=<encoded-code>` outside SSR
- **THEN** the system MUST wait for user session startup when it is not yet complete
- **THEN** the system MUST read the decoded query value from Vue Router's current route
- **THEN** the system MUST invoke the public browser coupon activation API after client initialization

#### Scenario: URL coupon is rendered on the server
- **WHEN** the server renders a URL containing `coupon_code`
- **THEN** the system MUST NOT persist a pending coupon, call Magento, or otherwise mutate cart state during SSR

### Requirement: Coupon URLs do not fragment SSR page cache entries
The SSR cache-key generator SHALL ignore the `coupon_code` query parameter when generating a page cache key.

#### Scenario: Cache key is generated for campaign URLs
- **WHEN** the server generates cache keys for otherwise identical storefront URLs with and without different `coupon_code` values
- **THEN** the cache keys MUST be identical after other cache-key rules are applied

### Requirement: Browser coupon activation waits for the current cart
After client initialization, the storefront SHALL add `applyCoupon(couponCode: string)` to the existing `window.budsies` namespace outside Storyblok preview. It SHALL trim the code, wait for session startup and active cart work, then resolve a single `status` using the resulting cart. SSR and preview SHALL cause no coupon changes.

#### Scenario: Cart work is still in progress
- **WHEN** a request arrives during connection, an item change, a pull, coupon processing or a totals refresh
- **THEN** the API waits for that work to settle before deciding whether to save or apply the code

#### Scenario: The cart has no items or no server ID
- **WHEN** a nonempty code arrives
- **THEN** the API persists it without calling Magento, returns `saved` and tells the shopper it will apply automatically

#### Scenario: The cart has an active coupon
- **WHEN** the requested code matches or differs from the active code
- **THEN** the API preserves the coupon without a replacement request and returns `already-applied` for a match or `conflict` with the existing localized error for a different code

#### Scenario: Magento accepts the code
- **WHEN** a populated, connected cart has no coupon and the request succeeds
- **THEN** the API returns `applied` after the existing coupon and totals flow

#### Scenario: The code cannot be applied
- **WHEN** the code is blank, preview is active, cart interaction is blocked at activation or Magento rejects the code
- **THEN** the API returns `rejected` without reporting a saved or applied coupon
