# Tasks

Tests under `core/` don't run in CI. Run them with `yarn test:unit:core`.

## 1. Cart store

- [x] 1.1 Build the save request of `syncTotals` and `fetchTotals` in one helper, with the virtual-cart rule, leaving out the billing address before the Billing step. Verify in `totals-refresh-requests.spec.ts` that a virtual cart is saved without a method and without the stored shipping address, with only the country as its shipping address, that the `billingAddress` key is left out before the Billing step and sent from Billing on.
- [x] 1.2 Call `syncPaymentMethods` from `pullMethods` only for a cart with physical items and no available shipping method, and remove its save branch. Verify in `totals-refresh-requests.spec.ts` that a refresh sends one lookup and one save and applies the payment methods from the save, and that a cart without a method still loads its payment methods.
- [x] 1.3 Return the response task from `overrideServerTotals`, `fetchTotals` and `syncTotals`. Verify the value for a success, an error response, offline, a refresh superseded before and after its request was sent, and a replaced cart, and that a network failure still throws.
- [x] 1.4 Add the helper that builds the address part of the lookup context. Verify with unit tests: region ID, region text, region ID 0, city case, US ZIP+4 and a non-US postcode.
- [x] 1.5 Record the lookup context in `syncShippingMethods`, update its cart part when `syncTotals` applies totals, and add `cart/isShippingMethodsLookupOutdated`. Verify in `totals-refresh-requests.spec.ts`: a running, successful, failed and superseded lookup; a changed address, quantity and coupon; totals received from another tab; a failed save; and a lookup that starts after a failed save.

## 2. Checkout page and mixins

- [x] 2.1 Change how `Checkout.js` opens and how it handles `checkout-before-shippingMethods` and `checkout-after-shippingMethodChanged` (design decision 4). Update `src/modules/google-tag-manager/test/unit/checkout-entry-flow.spec.ts` and verify: one save when methods are loaded, also after an unsent quantity change with a waiting coupon; one lookup and one save when they aren't loaded or the lookup failed; no lookup for a virtual cart; no wait for running cart work unless a coupon is waiting; `cart/waitForIdle` ends only after the opening save, also while the payment details are being prepared, and after a failed opening; one lookup when Shipping opens after a change sent on opening; and that the page records whether the Billing step is still ahead.
- [x] 2.2 In `Shipping.ts`, stop the refresh on mount, remove the `$route.hash` watcher, copy the account's `extension_attributes` into the default address, and keep a usable checkout result for the same address. Verify in `Shipping.spec.ts`, including a usable account result with an unusable one in checkout.
- [x] 2.3 In `Payment.ts`, keep a usable checkout result for the same default address and remove the unused `changeCountry()`. Verify in `Payment.spec.ts`, including a usable account result with an unusable one in checkout.
- [x] 2.4 In `Checkout.js`, write only the payment method from Review to the store in `onPaymentMethodChanged`, and read the order's payment method from the store. The order's contact details and addresses come from the page's own data, as before the change. Verify in the `Checkout` spec that the order and the store keep a billing address that differs from Review's form, and that the order has a payment method that a refresh replaced.
- [x] 2.5 In `Checkout.js`, open steps as design decision 9 describes. Verify in the `Checkout` spec: Edit from Review to Shipping goes back one entry at a time, doesn't open Billing, and opens Shipping when its URL is reached, also with a `#main-content` entry in between; a second press within 500 ms does nothing, also not when the 500 ms are over, and a later one goes back again; a later step adds an entry; a URL that names a later step calls `$router.go(-1)` and leaves the open step active; a URL that names an earlier step opens it without another navigation; and a URL without a hash replaces the entry with Contact.

## 3. Address validation

- [x] 3.1 Treat a region ID of 0 as none in `address-hash-generator.ts`. Verify that a region ID of 0 and no region ID give the same hash.
- [x] 3.2 Add `reuseLastResult` to `useAddressValidation`, off by default. Verify in `use-address-validation.spec.ts` each scenario of "Checkout steps reuse a usable validation result", a stored account result, and that the default still validates every time.

## 4. Theme

- [x] 4.1 Add `helpers/use-checkout-address-save.ts` with its spec. Verify that it waits for running work, chooses between a lookup with a save and only a save, and returns the result and error text for every row of the table in design decision 6 (the default text for a lost cart, which nobody sees), including a 500 with a technical message. Add "The selected shipping method is no longer available. Press Continue to payment to load the current methods." with `yarn update-i18n-files`. It is the only new text in `en-US.csv`.
- [x] 4.2 Use the composable and `reuseLastResult` in `o-shipping.vue`, check the lookup when the step opens, handle `address-autocompleted`, show the save error, and store nothing when the step closes, also from the blur of the removed ZIP field. Verify in `o-shipping.spec.ts`: requests for each trigger with and without a real change, a change made by address validation, a failed save with a retry, a missing method with its own text, a failed lookup without a save error, another shipping method chosen during the save, an invalid billing address in the store, leaving during the wait and during the save, and no write when the step closes after its stored address was cleared, with an edited ZIP field.
- [x] 4.3 Use the composable and `reuseLastResult` in `o-billing-address.vue`, add the submission guards, remove the country change handler, and move to Review only after the save. Add `o-billing-address.spec.ts` and verify: one save without a lookup, a failed save with a retry, a missing method that moves to Review, a payment method replaced by the response, the locked fields and button, and leaving during validation and during the save.
- [x] 4.4 Disable the payment method selector in `o-confirm-order.vue` during the whole refresh. Verify in `o-confirm-order.spec.ts`.
- [x] 4.5 In `payment-affirm`, send the billing address as the shipping address of a cart without physical items when the checkout object has none. Verify with a unit test.
- [x] 4.6 In `pages/Checkout.vue`, replace the history entry when the cart changes to or from only gift cards, and do nothing when a placed order empties the cart. Verify in `pages/Checkout.events.spec.ts`, on a page that opens with only gift cards in the cart: a placed order that empties the cart keeps the step, and a physical item opens Contact with a replaced entry. In `e2e-tests/tests/checkout/checkout.spec.ts`, let the test about an unavailable Shipping step continue to Billing before the cart changes, so that Back still reaches the Shipping entry.
- [x] 4.7 In `layouts/Default.vue`, make "Skip to Content" focus and scroll to the content without adding a history entry. Verify in the browser that the link moves the focus and adds no entry, and that Back after using the link on Shipping and continuing to Billing opens Shipping.
- [x] 4.8 When the success page closes on a cart with items, replace the history entry with Contact. Verify in `pages/Checkout.events.spec.ts`, and in the browser with a cart refilled in another tab.
- [x] 4.9 Keep checkout's usable validation result for the default address when its validated location is the same, however its region is written. Verify in `Shipping.spec.ts`, and in the browser by ticking the default address again on Shipping and Billing.
- [x] 4.10 In `Checkout.js`, show the lost connection notice only while Review is open. Verify in the browser.

## 5. Checks

- [x] 5.1 Run `yarn test:unit:maintained`, `yarn test:unit:core`, `yarn lint` and `yarn type-check`. Verify that they pass, or record failures that also occur without the change.
- [x] 5.2 In the local storefront, go from opening checkout to Review as a new guest and as a customer with a default address. Verify in the network panel that the lookups and saves match the specs.
- [x] 5.3 Block `/api/cart/shipping-information` in the browser and submit Shipping and Billing, then use a first name with "@" on each step. Verify the error next to the button at desktop and mobile widths, its announcement as an alert, the disabled button and locked fields during a save, and a successful retry.
- [x] 5.4 Verify in the browser that a coupon and a gift card code on Review, a gift-card-only cart, and quantity and coupon changes on the cart page send the expected requests and show correct totals.
- [ ] 5.5 In the local storefront, verify what depends on real browser history and the real order. Use the browser's own buttons where a step says Back or Forward:
  - As a guest with a separate billing address, go to Review and press Back until the cart opens.
  - On Review, choose Edit shipping, change the ZIP, leave the field, press Forward, then Back, and continue to Review. Shipping keeps the new ZIP each time. Place the order, and check its addresses, contact details and total against Review.
  - Change the ZIP on Shipping, leave the field and press Back. After Continue on Contact, Shipping shows the new ZIP and looks up its methods.
  - On Review, double-click Edit contact, and check that Contact opens. Go to Review again, use "Skip to Content" with the keyboard and choose Edit shipping.
  - In Chrome, open Affirm on Review, close its window and choose Edit shipping. Shipping opens with one press. If it takes more, report the number. If Affirm's window doesn't load, report this check as not done. The other tasks don't wait for the result.
  - With only gift cards in the cart, place an order and press Back on the success page: the cart opens.
  - Leave Review through a link, press Back, continue through each step and place the order. Then do the same with only gift cards in the cart. Also press Back twice right after returning: the cart opens.
  - On Review, replace the physical item with a gift card in another tab, then press Back until the cart opens. Repeat with a gift card on Review and a physical item added in another tab.
