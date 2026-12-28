# Proposal

## Why

Comparing a stale browser cart with Magento can turn one shopper action into changes to unrelated lines. Magento already returns the saved line, so the storefront can update just that line.

## What Changes

- **BREAKING** Replace `cart/sync`, item marks, the cart hash and `DiffLog` with direct item actions and read-only pulls.
- Apply each confirmed change locally and refresh totals. Repeat a pull if a confirmed change overtakes it.
- Recover missing lines and lost responses with one pull. An add confirmed this way succeeds as usual.

## Capabilities

### New Capabilities

- `cart-browser-tabs`: Share confirmed cart data while keeping pending quantities in the originating tab.

### Modified Capabilities

- `cart-item-synchronization`: Update individual lines, check item IDs against totals and end the production spot countdown only on confirmed custom adds.
- `cart-synchronization-recovery`: Load current lines and handle failed requests.
- `alteration-form-cart-update`: Block submissions while the cart is busy or quantities are pending.
- `cart-item-pricing`: Refresh prices on checkout entry after quantity changes.
- `checkout-payment-readiness`: Keep express payment blocked until current amounts are confirmed.
- `coupon-activation`, `cart-line-coupon-offers`, `storyblok-coupon-offers`: Coordinate coupon requests with cart changes and totals.
- `order-history-item-reorder-feedback`: Disable Re-order during cart updates and waiting quantities.
- `address-form-error-handling`: Use the cart error message for unreadable option responses.
- `ecommerce-data-layer`: Report confirmed actions and wait for cart and checkout work to settle.

## Impact

Release the app and matching Capybara change together. Magento, the VSF API and payment integrations keep their existing interfaces.
