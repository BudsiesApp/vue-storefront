# Design

## Context

`ExpressCheckoutButtons` supplies one `onExpressCheckoutAuthorized` callback to all four wallets. It currently waits for validation, including a possible human decision. Each provider waits for that callback. The cart already has a separate `success` listener for order placement.

`useAddressValidation` already treats an `ERROR` verdict or a rejected provider request as unverified. Its `validateAddress` returns the promise from `handleValidationResult` without awaiting it, so a later rejection can escape the provider catch. In an edited-address recheck the async selection listener awaits that promise before resolving the original check. If it rejects, the EventBus reports the error but the original check stays pending.

## Goals / Non-Goals

**Goals:** Run one sequence in the cart's `express-checkout-buttons.vue` and reuse the address module's existing validation and unverified status.

**Non-Goals:** Changes specific to regular checkout, prompt content, interactive verdicts, dismissal behavior, wallet shipping quotes, tax calculations or the shipping-tax decline. Handling prompt loading, opening or rendering failures, adding a validation time limit and retrying payment are out of scope.

## Decisions

### Start validation directly in `onPaymentSuccess`

Keep the progress start, customer update, phone formatting and checkout mutations in `onExpressCheckoutAuthorized`. Return as soon as these complete. Leave shipping-method and totals updates during wallet interaction in `onShippingDetailsChanged`; those are distinct from address validation.

Move validation directly into `onPaymentSuccess`, after acquiring `isPlacing` and before `prepareOrderData`. Hold that guard through validation and submission, releasing it in `finally`. The success event is the boundary. Vue calls the listener synchronously but does not await its promise, so the first asynchronous address check gives control back to the wallet without an extra browser task:

- PayPal and Amazon Pay emit from inside `onApprove` and `onCompleteCheckout`. Returning control lets those promises settle and the SDKs dismiss their windows without waiting for validation.
- Apple Pay can call `completePayment(STATUS_SUCCESS)` immediately after emitting success.
- Google Pay already emits after `loadPaymentData` resolves and the response is tokenized.

### Continue with the affected address marked unverified

In `use-address-validation.ts`, use `return await handleValidationResult(result, addressRef)` inside the existing `validateAddress` try block. A rejection during result processing then reaches the same catch as a failed provider call. The catch marks the current address unverified and returns `true`. A unit edit is already applied before the recheck calls `validateAddress` again, so the same recovery keeps the unit and lets the original check finish.

Keep the existing express catch around the address work to log any escaping error and continue order preparation. Call `completeValidation()` once in `finally`. The shared validator owns the validation status.

### Reuse the current address and order paths

Retain the writable Vuex address refs, compare addresses before edits, validate shipping first, then copy its latest value to matching billing or check distinct billing separately. Only `CONFIRM` and `CONFIRM_ADD_SUBPREMISES` are interactive. Dismissing a prompt still proceeds with the original address. Keep the existing modified-address recheck: it applies the unit before revalidation, and order preparation already serializes the street and apartment. The provider may normalize both into a single street line.

Prepare the order from the resulting store state, preserving the current-quote totals check and consuming the nonce or Amazon session only for a prepared order. Payment, totals and order failures must never enter the address fallback.

### Stop progress on payment errors

Keep the existing “Processing order…” overlay covering the page behind the address modal (z-index 1002 above the loader's 1001). Preserve the overlay's keyboard behavior. The order flow stops progress on completion or order failure.

Emit `notification-progress-stop` in the express `PAYMENT_ERROR_EVENT` handler before checking `hideNotification`. This applies to every payment error, including another wallet failing to load. The flag suppresses the generic message when a more specific warning, such as missing totals, is provided. The existing loader releases its scroll lock on stop.

## Risks / Trade-offs

- **SDK dismissal timing:** A request can start while the window is disappearing. Verify that the wallet closes automatically and the customer can answer the prompt without closing it manually. No SDK timing measurement or delay is needed.
- **Shared forms:** Regular address forms receive the same error recovery. Awaiting the result also keeps `isValidating` true while the prompt is open, so forms using it to disable submission stay disabled until the decision. Both effects are acceptable.
