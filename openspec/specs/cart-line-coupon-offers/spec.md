# cart-line-coupon-offers Specification

## Purpose

Defines configurable coupon offers shown and applied directly from eligible cart items.

## Requirements

### Requirement: Configured cart line coupon offers
The system SHALL allow cart line coupon offers to be configured by coupon code, offer button text, and eligible product SKU list.

#### Scenario: Eligible cart line resolves a configured offer
- **WHEN** a detailed cart item matches a configured offer by `parentSku` or, when no parent SKU exists, by `sku`
- **THEN** the system MUST resolve the configured coupon code and button text for that cart item

#### Scenario: Invalid or unmatched mapping does not create an offer
- **WHEN** a cart item does not match any configured offer or a mapping is missing required fields
- **THEN** the system MUST NOT expose a cart line coupon offer for that item

### Requirement: Detailed cart shows inline coupon offers for eligible items
The detailed cart SHALL render an inline coupon offer beneath each eligible cart line item.

#### Scenario: Eligible cart item shows coupon details
- **WHEN** the detailed cart renders an item with a resolved cart line coupon offer
- **THEN** the cart page MUST show the configured promotional text, the coupon code, and an action to apply the coupon directly from that line item

#### Scenario: Ineligible cart item shows no cart coupon offer
- **WHEN** the detailed cart renders an item without a resolved cart line coupon offer
- **THEN** the cart page MUST omit the inline coupon offer for that item

### Requirement: Cart line coupon application reflects coupon state
The cart page SHALL apply configured cart line coupons through the existing cart coupon workflow and reflect the resulting coupon state in the inline offer.

#### Scenario: Customer applies an eligible coupon from the cart line
- **WHEN** no coupon is currently applied and the customer applies a cart line coupon offer
- **THEN** the system MUST dispatch the existing cart coupon application flow for the mapped coupon code
- **THEN** the cart page MUST show an applying state during processing and an applied state after successful completion

#### Scenario: Another coupon is already active
- **WHEN** a different coupon is already applied to the cart for an eligible cart line item
- **THEN** the inline cart coupon offer MUST show that another coupon is already applied
- **THEN** the cart line action MUST remain unavailable until the active coupon is removed

#### Scenario: The same coupon is already active
- **WHEN** the coupon resolved for a cart line item is already applied to the cart
- **THEN** the inline cart coupon offer MUST show the applied state for that item

### Requirement: Cart coupon interactions are blocked during conflicting cart operations
The cart SHALL disable inline coupon offers, promo code application and coupon removal during an item change, quantity delay, pull, coupon request or totals refresh.

#### Scenario: Cart mutation blocks coupon interactions
- **WHEN** Magento confirms a change and the storefront is still refreshing totals
- **THEN** the coupon controls stay disabled

#### Scenario: Coupon interactions resume after cart becomes idle
- **WHEN** the last conflicting operation ends
- **THEN** the controls resume their normal eligibility
