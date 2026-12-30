# cart-synchronization-timing Specification

## Purpose

Let customers proceed to cross-sells after a successful item save while preserving the totals waits needed for coupons and checkout.

## Requirements

### Requirement: First Add to Cart can finish before totals

When a shopper's Add to Cart creates the server cart on the initial attempt and no coupon is pending, the storefront SHALL await the item write and proceed to cross-sells on acceptance without waiting for the methods and totals refresh. It SHALL apply the refreshed totals in the background without adding the item again. A quantity change made with the detailed cart's quantity selector around this first refresh MUST NOT leave the settled cart showing a quantity or total that differs from the server's.

#### Scenario: Cart creation succeeds before the item is saved
- **WHEN** a shopper adds their first product with no pending coupon and the new cart exists but the item write is pending
- **THEN** the product page waits for the write result

#### Scenario: The server accepts the item while totals are delayed
- **WHEN** the server confirms the first item was saved on the normal no-coupon path and the totals response is held back
- **THEN** Add to Cart completes and the shopper reaches cross-sells while totals are still pending
- **AND** when the response arrives the cart shows the saved item once with the updated totals without a page reload

#### Scenario: The server rejects the first item
- **WHEN** the server rejects the item write during the first Add to Cart
- **THEN** the shopper stays on the product page and sees the error

### Requirement: Coupon and existing-cart additions retain their timing

The storefront SHALL finish pending-coupon processing and its required totals refreshes before navigating on the first add. It SHALL preserve the existing wait policy when adding to an already connected cart.

#### Scenario: A coupon was saved before cart creation
- **WHEN** Add to Cart creates a cart with a pending coupon
- **THEN** the initial totals refresh finishes before the store attempts the coupon
- **AND** the shopper proceeds only after coupon processing finishes, including the updated totals if the coupon is applied

#### Scenario: The cart already exists
- **WHEN** a shopper adds an item to an existing cart
- **THEN** an accepted add without a pending coupon still completes without waiting for totals
- **AND** an add that retries a pending coupon still waits for the required refresh and coupon processing

### Requirement: Startup and sign-in wait for their own cart totals

Session startup, sign-in, cart merging and checkout SHALL retain their existing synchronization waits. Importing server items SHALL NOT allow these operations to finish early.

#### Scenario: Session startup refreshes a populated cart
- **WHEN** startup synchronizes a guest or signed-in cart and its totals are pending
- **THEN** the session does not announce startup completion until that refresh settles

#### Scenario: Email-link sign-in merges carts during checkout
- **WHEN** a shopper signs in by email link during checkout with items in both guest and customer carts
- **THEN** sign-in waits for startup synchronization and the merge waits for the merged cart's totals
- **AND** checkout continues with the merged items and correct totals instead of redirecting to the cart
