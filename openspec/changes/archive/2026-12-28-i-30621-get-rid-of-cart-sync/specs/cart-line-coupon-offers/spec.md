# Spec Delta

## MODIFIED Requirements

### Requirement: Cart coupon interactions are blocked during conflicting cart operations
The cart SHALL disable inline coupon offers, promo code application and coupon removal during an item change, quantity delay, pull, coupon request or totals refresh.

#### Scenario: Cart mutation blocks coupon interactions
- **WHEN** Magento confirms a change and the storefront is still refreshing totals
- **THEN** the coupon controls stay disabled

#### Scenario: Coupon interactions resume after cart becomes idle
- **WHEN** the last conflicting operation ends
- **THEN** the controls resume their normal eligibility
