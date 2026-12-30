# Proposal

## Why

Checkout sends the same address to the server again and again: a guest who goes from opening checkout to Review causes 5 shipping-method lookups and 10 address saves. Failed saves are hidden, so a shopper can reach Review with an address Magento rejected, and Affirm can read an old billing address. A cart with only gift cards never saves its billing address before the order, so Affirm checkout fails.

The order can also differ from Review. A shopper who edits Shipping and returns with the browser's Back button sees the new ZIP on Review, but the order gets the old one. A shopper who leaves checkout through a link and returns with Back can reach Review again, but the order then fails because it has no shipping address.

## What Changes

- A totals refresh sends one lookup and one save instead of one lookup and two saves. This also applies to the cart page.
- Checkout looks up shipping methods only when the country, state, city or ZIP really changed, when the cart or coupon changed, or when the last lookup or save failed.
- Opening checkout sends one save. It sends a lookup first only when no shipping methods are loaded.
- Choosing another shipping method sends one save. Changing the billing country sends nothing.
- Continue to payment always saves the shipping address, and Go to review always saves both addresses. Continue to payment looks up the shipping methods first when the last lookup is outdated. Checkout moves on only after the save succeeds. A failure is shown next to the button, and the same button retries. The error mentions the address only when Magento rejected it.
- When Go to review fails only because the shipping method no longer exists, checkout still moves to Review.
- Saves made while opening checkout and on Shipping leave out the billing address, so a billing address Magento rejects cannot block Shipping.
- A cart with only gift cards saves its billing address on Go to review.
- On Review, the payment method selector is disabled during the whole totals refresh.
- Each step opens only with the button of the step before it. Browser Back goes one step to the left, also after Edit. Edit returns to its step as if the shopper had pressed Back. Browser Forward doesn't open a later step. When a shopper leaves checkout and returns, it opens on Contact and they continue through each step again.
- Shipping and Billing reuse the last usable address validation result while the address is the same, including the result stored with a customer's default address.

## Capabilities

### New Capabilities

- `checkout-address-saving`: when checkout looks up shipping methods and saves addresses, what the shopper sees when a save fails, and which details the order uses.
- `checkout-address-validation`: when the Shipping and Billing steps validate an address and when they reuse an earlier result.

### Modified Capabilities

- `checkout-step-availability`: a step opens only with the button of the step before it. Edit and browser Back go to earlier steps, and browser Forward opens none.
- `checkout-shipping-method-availability`: Continue to payment no longer needs a new lookup when the last one is still current, and it also requires a successful save. Leaving the ZIP field or changing the country starts a lookup only when one is needed.

## Impact

- App: cart store (`totalsActions`, `methodsActions`, state, getters), checkout store (whether Billing is still ahead), `core/pages/Checkout.js`, the `Shipping` and `Payment` checkout mixins, the address hash generator and `src/modules/address` validation.
- Theme (`src/themes/petsies-capybara`): the `Checkout` page, `o-shipping`, `o-billing-address`, `o-confirm-order`, the "Skip to Content" link of the default layout, one new composable and one new translation.
- Petsies, Budsies, Waggables and Stuffed Animal Pros share this code. Nothing is brand-specific.
- No changes to the VSF API, Magento, express checkout, or the account and order address forms.
