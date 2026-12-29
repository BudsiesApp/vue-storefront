# checkout-payment-readiness Specification

## Purpose

Cart and checkout payment starts only from valid, successfully applied totals for the current quote. On the cart page, express wallet buttons stay visible but inactive while cart edits or a totals refresh can still change the grand total, and the existing totals retry offers the way back after totals are missing or a refresh fails.

## Requirements

### Requirement: Payment uses confirmed totals for the current quote
Standard and express checkout SHALL require usable, successfully applied totals for the current quote at payment start and final submission. Missing totals SHALL offer a retry without waiting for analytics or consuming a payment nonce or session ID. Standard checkout SHALL NOT allow placing the order while a quantity is waiting or a cart request runs.

#### Scenario: Stored amounts on reload
- **WHEN** stored totals match the cart ID, all item IDs and quantities
- **THEN** the storefront can display them during startup but they cannot authorize payment
- **AND** mismatched stored totals are ignored

#### Scenario: Totals become unavailable during payment
- **WHEN** final submission lacks valid totals for the current quote
- **THEN** the shopper can retry without placing an order or losing the payment nonce or session ID

### Requirement: Express payment waits for cart changes and matching totals
On Petsies, Budsies, Waggables and Stuffed Animal Pros, cart express payment SHALL also require matching item IDs and quantities, no pending quantity, no outstanding or failed totals refresh and no active connection, item, coupon or totals work. The block covers PayPal, Pay Later, Apple Pay, Google Pay and a configured Amazon Pay button. It SHALL preserve the buttons' placement and size, show them as disabled and prevent pointer, keyboard and wallet activation without replay, extra messages or spinners.

#### Scenario: A quantity is waiting or a cart change is in progress
- **WHEN** a quantity changes, a write or pull starts, or a coupon changes
- **THEN** express payment stays inactive through the quantity delay, requests, methods preparation and application of corresponding totals
- **AND** the payment check adds no wait to editing or navigation and leaves standard checkout entry available

#### Scenario: The cart or its contents change
- **WHEN** guest and customer carts are merging, or applied totals in any tab have an extra item, a missing item or a different quantity
- **THEN** express payment stays inactive until the connection settles and current totals match the cart
- **AND** a replacement quote cannot use the previous quote's totals

#### Scenario: A pull fails after reorder
- **WHEN** Magento accepts a reorder but the cart pull fails
- **THEN** the stored lines remain visible and express payment stays blocked until a later refresh confirms the amounts

#### Scenario: Failed refresh
- **WHEN** a refresh fails or returns unusable totals
- **THEN** express payment remains blocked even with earlier same-quote totals and the existing “Order totals are unavailable. Refresh totals to continue.” retry appears
- **AND** analytics retains its same-quote fallback and standard checkout keeps its existing policy

#### Scenario: No totals request
- **WHEN** a refresh ends without requesting totals
- **THEN** the previous totals and failure state remain unchanged, and a quantity mismatch alone adds no retry

#### Scenario: Refresh totals after a failed request
- **WHEN** the shopper uses “Refresh totals” after pending quantities and active cart work settle
- **THEN** one refresh runs even if earlier quantities differ, and another failure leaves the retry available
- **AND** a successful manual or ordinary refresh restores eligible buttons once work settles and totals match, without a reload or automatic retry

#### Scenario: Refreshes overlap
- **WHEN** a newer refresh starts or the quote changes during methods preparation or a totals request
- **THEN** the obsolete refresh sends no further totals request and cannot replace current totals or failure state
- **AND** express payment waits for all active refreshes to settle

#### Scenario: Payment becomes available
- **WHEN** the shopper activates a wallet after the cart becomes ready
- **THEN** the first request uses the updated grand total and no blocked activation is replayed
- **AND** an already accepted PayPal or Pay Later click and open-wallet shipping callbacks keep their existing behavior
