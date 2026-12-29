# Proposal

## Why

Customers adding their first product can spend about 2.5 extra seconds on the product page after the server saves the item. During that wait they may open the cart and miss cross-sells.

## What Changes

- When Add to Cart creates a cart without a pending coupon, let the product page proceed to cross-sells as soon as the server accepts the item. Refresh totals in the background and apply them without a reload.
- Keep server rejection visible on the product page. Preserve the waits for pending coupons, session startup, sign-in, cart merging and checkout, and the existing behavior for connected carts.
- Cover the difference between Add and startup or merge with real cart actions and delayed API responses.

## Capabilities

### New Capabilities

- `cart-synchronization-timing`: Defines when Add to Cart can finish before totals and when synchronization must await them.

### Modified Capabilities

None.

## Impact

The change affects the Vuex cart actions in `core/modules/cart/store/actions/` and their tests. The companion #37475 change in `vsf-capybara` keeps the detailed cart's totals loader visible while the first totals are pending. Quantity changes made in that interval rely on #30060. Both use the existing cart API and require no payment-module changes.
