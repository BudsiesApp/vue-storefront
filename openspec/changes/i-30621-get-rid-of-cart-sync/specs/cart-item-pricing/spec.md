# Spec Delta

## MODIFIED Requirements

### Requirement: Cart item prices follow server price rule changes on the first load

When a cart price rule that affects a cart item is enabled or disabled on the server, the storefront SHALL show the cart item's recalculated price once the first cart totals recalculation of the page load completes, without requiring an additional page load. This SHALL also apply on checkout entry after submitting waiting quantities. Until that recalculation completes, the storefront MAY show the previously stored item price.

#### Scenario: Rule enabled before a page load
- **WHEN** a cart price rule that discounts a cart item by 10% is enabled and the customer opens the cart page once
- **THEN** after the cart totals are recalculated, the cart item shows the discounted price
- **AND** the cart item's discount matches the discount in the cart totals

#### Scenario: Rule disabled before a page load
- **WHEN** a cart price rule that discounted a cart item is disabled and the customer opens the cart page once
- **THEN** after the cart totals are recalculated, the cart item shows its price without that discount

#### Scenario: Checkout entry with changed pricing
- **WHEN** the item pricing changed on the server and the customer enters checkout
- **THEN** after the cart totals are recalculated, the checkout shows the recalculated item prices
