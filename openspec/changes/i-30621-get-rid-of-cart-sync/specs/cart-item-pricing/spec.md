# Spec Delta

## MODIFIED Requirements

### Requirement: Cart item prices follow server price rule changes on the first load

The first totals refresh on page load or checkout entry SHALL show the effect of enabling or disabling a cart price rule. Until then the storefront MAY show stored prices.

#### Scenario: Rule enabled before a page load
- **WHEN** a cart price rule that discounts a cart item by 10% is enabled and the customer opens the cart page once
- **THEN** after the cart totals are recalculated, the cart item shows the discounted price
- **AND** the cart item's discount matches the discount in the cart totals

#### Scenario: Rule disabled before a page load
- **WHEN** a cart price rule that discounted a cart item is disabled and the customer opens the cart page once
- **THEN** after the cart totals are recalculated, the cart item shows its price without that discount

#### Scenario: Checkout entry with changed pricing
- **WHEN** pricing has changed and the customer enters checkout with a waiting quantity
- **THEN** after the cart totals are recalculated, the checkout shows the recalculated item prices
