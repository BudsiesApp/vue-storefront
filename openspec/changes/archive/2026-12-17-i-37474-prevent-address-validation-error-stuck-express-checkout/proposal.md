# Proposal

## Why

PayPal can cover the storefront’s address prompt while its approval callback waits for the customer to answer that very prompt. Customers have to close PayPal manually to reach it, even though checkout can already finish once they answer.

## What Changes

- Start address validation in the payment-success step for PayPal, Apple Pay, Google Pay and Amazon Pay. Their windows can close automatically without waiting for the check or a customer response.
- Keep the existing “Processing order…” overlay covering the page until order confirmation or an error, with any address prompt accessible above it. Preserve both PayPal unit-number choices and the suggested-address choice in the same checkout.
- If validation code fails, mark the affected address unverified and continue the order with the current address, including any applied unit number.
- Remove the processing overlay when reporting a payment error so the customer can retry.

## Capabilities

### New Capabilities

- `express-checkout-address-validation`: Orders payment completion, address checks and submission in express checkout, including recovery from validation and payment errors.

### Modified Capabilities

None.

## Impact

The cart integration in `src/themes/petsies-capybara` coordinates the existing payment callbacks, address checks, Vuex order preparation and progress events. `src/modules/address` owns the validation result and the promise for an edited-address recheck.
