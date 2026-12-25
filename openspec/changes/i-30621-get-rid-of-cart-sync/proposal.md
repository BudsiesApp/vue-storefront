# Proposal

## Why

The storefront writes the differences between a tab's cart and Magento's cart. A stale tab can delete a line added elsewhere, a missing item can disconnect the whole cart, and one rejected line can make a different add look unsuccessful.

## What Changes

- Send one write for the chosen line. For any add without a usable answer, await the single recovery pull. A matching line with at least the previous quantity plus the added units confirms success. Otherwise show the connection error. Each click is independent.
- Report other failures immediately. A change to a replaced cart shows “Your cart is no longer available. Please add your items again.” and leaves the new cart untouched.
- Show matching cached items and totals during startup. Load missing catalog details before publishing new lines. Preserve the guest cart when only a line is missing.
- Keep waiting quantities separate from confirmed items. Checkout awaits outstanding quantity writes before refreshing totals. Express payment stays blocked while a cart read or totals refresh is due.
- Share changes across tabs. Confirm changed lines when visible. Matching live totals can update payment and analytics after local refresh success. Skip redundant refreshes.
- Apply saved coupons after an add, after a page-load cart read and at checkout entry. Keep the existing refresh endpoints, payment checks, guest-to-customer merge and promotions. Report only confirmed item actions to analytics.
- **BREAKING** Remove the local/server merge, dirty flags, cart hash, `cart/sync` and related APIs. Replace `DiffLog` with a single write result and reject failed writes with `ServerError`, including removals.

## Capabilities

### New Capabilities

- `cart-browser-tabs`: Share cart data, confirm it when visible and discard stale reads.

### Modified Capabilities

- `address-form-error-handling`: Use the cart connection message for unreadable option responses while preserving Tax ID handling.
- `cart-item-synchronization`: Serialize direct requests, apply confirmed lines, flush waiting quantities and refresh totals.
- `cart-synchronization-recovery`: Restore the local copy, replace it from Magento, verify uncertain adds and recover from failed requests.
- `cart-item-pricing`: Keep first-load and checkout pricing current after removing client precedence.
- `checkout-payment-readiness`: Distinguish cached display amounts, unsent quantities and current payment totals.
- `coupon-activation`: Wait for queued cart work and use confirmed coupon state.
- `ecommerce-data-layer`: Report each confirmed add once, including one verified by a cart read, and use only successful business refreshes for cart and checkout totals.

## Impact

This affects the app's cart, checkout, reconnect call, gift card constructor, coupon, promotion and GTM integrations. Ship with the matching `i-30621-get-rid-of-cart-sync` Capybara change. The shared app serves Petsies, Budsies and Waggables and also builds with Budsies Education. Stuffed Animal Pros has a separate app and theme integration. Existing Magento, VSF API, TaskQueue and Braintree interfaces suffice.
