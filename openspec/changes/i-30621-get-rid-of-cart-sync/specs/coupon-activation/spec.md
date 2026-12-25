# Spec Delta

## REMOVED Requirements

### Requirement: Public browser coupon activation API
**Reason**: The previous contract prescribed how overlapping item requests and reconnects were serialized inside coupon activation.
**Migration**: Keep the same public method and outcomes. Evaluate the cart after active work settles.

## ADDED Requirements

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
