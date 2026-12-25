# Spec Delta

## MODIFIED Requirements

### Requirement: Pending coupon is applied from the existing cart connection flow
After a change or pull successfully refreshes a nonempty cart, the storefront SHALL try the saved code through the existing coupon flow if no coupon is active or being processed. It SHALL clear the saved code on success and preserve the existing interaction safeguards.

#### Scenario: Product addition creates a server cart after the coupon was saved
- **WHEN** the first add creates a cart and fresh totals show no coupon
- **THEN** the storefront tries the saved code once and refreshes totals on successful application

#### Scenario: Customer login creates or connects a server cart
- **WHEN** login loads a nonempty cart and fresh totals show no coupon
- **THEN** the storefront tries the saved code once and clears it on success

#### Scenario: Server cart is not created or connected
- **WHEN** no usable server cart exists
- **THEN** the code remains pending without a coupon request

#### Scenario: Pending coupon does not apply after cart connection
- **WHEN** Magento rejects the saved code
- **THEN** the code remains pending without a separate retry schedule

#### Scenario: A different coupon is active when the cart is connected
- **WHEN** refreshed totals already show a different code
- **THEN** the active coupon stays in place
