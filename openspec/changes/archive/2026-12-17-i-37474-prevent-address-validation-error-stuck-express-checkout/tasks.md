# Tasks

## 1. Start validation at payment success

- [x] 1.1 In `src/themes/petsies-capybara/components/checkout/express-checkout-buttons.vue`, finish authorization after saving customer and checkout details. Start validation directly in `onPaymentSuccess` inside the placement guard. Extend `express-checkout-buttons.spec.ts` to verify authorization returns without validation, the wallet need not await the success listener and submission waits for the decision.

## 2. Handle validation and payment outcomes

- [x] 2.1 In `src/modules/address/composables/use-address-validation.ts`, await `handleValidationResult` inside the existing `validateAddress` try block. Verify that when the edited-address recheck returns `ERROR`, the original check resolves to `true`, the unit is retained and the address is marked unverified.
- [x] 2.2 Keep the express validation catch, call `completeValidation()` in `finally` and prepare the order once from the resulting Vuex addresses. In a browser, simulate PayPal approval and inspect the submitted order payload for matching and distinct billing addresses and for prompt dismissal. Keep the existing Braintree and Amazon totals and payment-data tests passing.
- [x] 2.3 Stop progress on payment errors before notification suppression. Verify the ordinary and suppressed error paths release the overlay, preserve the appropriate message and allow retry.

## 3. Check the combined flow

- [x] 3.1 Run `yarn test:unit:maintained --runInBand express-checkout-buttons src/modules/address` and ESLint on changed TypeScript and Vue files. Resolve new failures.
- [x] 3.2 Verify that PayPal Express Checkout works in the actual payment window. The accepted real-window check covers PayPal only; Apple Pay, Google Pay and Amazon Pay were not tested in their own windows.
