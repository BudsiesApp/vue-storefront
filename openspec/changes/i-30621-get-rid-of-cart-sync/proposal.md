# Proposal

## Why

Comparing a stale browser cart with Magento can turn one shopper action into changes to unrelated lines. Magento already returns the saved line, so the storefront can update just that line.

## What Changes

- **BREAKING** Replace `cart/sync`, item marks, the cart hash and `DiffLog` with direct item actions and read-only pulls.
- Apply each confirmed change locally and refresh totals. Keep waiting quantities separate until Magento answers.
- Restore the stored cart on startup, share changes through the existing storage listener and recover from a lost response with one pull.

## Capabilities

### New Capabilities

- `cart-browser-tabs`: Share confirmed cart data while keeping pending quantities in the originating tab.

### Modified Capabilities

- `cart-item-synchronization`: Update individual lines and send waiting quantities in sequence.
- `cart-synchronization-recovery`: Load server lines with product data and distinguish rejection, a missing cart and a lost response.
- `cart-item-pricing`: Refresh prices on checkout entry after quantity changes.
- `checkout-payment-readiness`: Keep express payment blocked until current amounts are confirmed.
- `coupon-activation`, `cart-line-coupon-offers`, `storyblok-coupon-offers`: Coordinate coupon requests with cart changes and totals.
- `order-history-item-reorder-feedback`: Disable Re-order during cart updates and waiting quantities.
- `address-form-error-handling`: Use the cart error message for unreadable option responses.
- `ecommerce-data-layer`: Report confirmed actions and wait for cart and checkout work to settle.

## Impact

Release the app and matching Capybara change together. Magento, the VSF API and payment integrations keep their existing interfaces.
