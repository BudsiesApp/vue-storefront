# Design

## Context

See `proposal.md` for the motivation and the specs for the behaviour. These facts shape the approach:

- `cart/syncTotals` calls `pullMethods`, which runs `syncShippingMethods` (lookup) and `syncPaymentMethods` (a save, used only for its payment methods). It then calls `overrideServerTotals` (a second save, used for the totals and the payment methods). `cart/fetchTotals` is a save without a lookup.
- Refreshes are numbered by `totalsRefreshId`. Only the latest applies its result. A chain that was superseded during its lookup sends no save.
- `syncShippingMethods` numbers its lookups. A failed lookup clears the methods and sets the error flag.
- `state.checkout.shippingMethods` starts with an offline method from the config, so a non-empty list doesn't mean the methods are loaded. Methods from a lookup have `is_server_method: true`.
- All address triggers on Shipping go through `changeCountry()` in `o-shipping`. It writes the displayed address to the store and emits `checkout-before-shippingMethods`, which `Checkout.js` answers with a forced `syncTotals`.
- Magento validates both addresses in every save. It checks the shipping method only after it has stored them, and answers 404 when the method doesn't exist. It skips that check for a cart without physical items.
- `itemsAfterPlatformTotals` and `platformTotals` are mirrored to other tabs through `localStorage`.
- `Checkout.js` builds the order from its own `personalDetails`, `shipping` and `payment`, set when a step's button succeeds, while Review shows the checkout store. The two match when the shopper reaches Review through all buttons. Today Back, Forward and Edit can open Review or Billing without them.
- `activateSection()` marks a step as active and then changes the URL. It adds a history entry for every step, also for Edit. `activateHashSection()` opens whatever step the URL names after Back or Forward.
- `Checkout.js` always opens on Contact, also when the shopper returns to it from another page.
- The Billing form edits a copy of the stored billing address, so typing doesn't change the store. The Shipping form is written to the store when the shopper leaves the ZIP field, changes the country or presses the button.

## Goals / Non-Goals

**Goals:**

- Use the existing actions, refresh numbering and `cart/waitForIdle`.
- Decide in one place whether a lookup is outdated.
- Open a step only with the button of the step before it, so that Review, the server cart and the order can't differ.

**Non-Goals:**

- New endpoints, or separate actions for shipping and billing.
- Cancelling or queueing background saves.
- Changing what express checkout, the cart page buttons or the account and order address forms do.

## Decisions

### 1. The refresh takes payment methods from its save

`pullMethods` calls `syncPaymentMethods` only when a cart with physical items has no available shipping method after the lookup. In all other cases `overrideServerTotals` already applies the payment methods from the save. `syncPaymentMethods` then never has a shipping method, so its save branch is removed and it only requests the payment methods.

`syncTotals` and `fetchTotals` build the same request today. They share one helper, which also sets `hasShippingInformation` for a virtual cart, without a carrier and method.

For a virtual cart, the helper builds the shipping address from the default shipping details and the current country, not from the stored address. Magento validates the shipping address of these carts too, and the shopper has no Shipping step to fix an address left from an earlier cart. Magento accepts this save, as it does before the shopper enters any address.

Magento stores no shipping address for a virtual quote, so its Affirm checkout object has no `shipping`, and Affirm rejects the checkout (400, `missing_fields: ["name"]`) although the billing address is saved. For a virtual cart, `payment-affirm` sends the object's billing address as `shipping` too.

`Checkout.js` records in the checkout store whether the Billing step is still ahead (Contact or Shipping). The helper then leaves out the billing address of every refresh, whatever started it: opening checkout, a Shipping trigger, a coupon in the sidebar, a gift card or a retry. The store can hold a billing address that Magento rejected, and these steps cannot edit it. Billing, Review, the cart page and express checkout send the billing address.

A failed lookup clears the methods, and a save without a method is only a totals read. A submitted address must reach Magento, so when the composable saves without a lookup, it passes `requiresSave` to `fetchTotals`: the helper then always sends the POST, without a carrier and method when none is loaded. After a lookup, `syncTotals` saves only when there is a method, and Shipping stays when there is none. Magento stores the addresses and answers 404 that the method is missing.

*Alternative:* always leave out the billing address except on Go to review. A coupon on Review would then replace the saved billing address with the shipping one.

### 2. The save's response is the return value

`overrideServerTotals`, `fetchTotals` and `syncTotals` resolve with the response task, or `undefined` when no request was sent (offline, or superseded or replaced before it) or when the cart was replaced while it ran. A refresh that is superseded after its request was sent still returns its response, although it doesn't apply it. Otherwise a shipping method chosen during Continue to payment would turn a successful save into an error. They still throw on a network failure. Existing callers ignore the value.

*Alternative:* keep the last error in the store. It would need clearing rules, and a background failure could appear as the error of a submission.

### 3. The cart store remembers what the last lookup was for

`syncShippingMethods` records a context when it starts. The context is cleared when the latest lookup fails, and by `SET_TOTALS_REFRESH_FAILED` when the latest refresh fails. A running lookup therefore counts, also when it follows a failed save, and a failed one doesn't. The context has two parts:

- **Address:** country, region ID (or text), lower-case city, and ZIP (five digits for the US), built by one helper from `checkout/getShippingDetails`.
- **Cart:** the quantity by item ID, `base_subtotal` and `coupon_code` of the applied totals.

A `syncTotals` chain looks up the methods before it gets its own totals. When it applies them, it updates the cart part of the context in the same step. `fetchTotals` never updates it. So a quantity change that is sent when checkout opens, and a coupon applied with it, make the lookup outdated without extra marking, and so do totals that arrive from another tab.

Totals can also arrive from another tab while a lookup or a save is pending. So before any save applies its totals, the applied cart is compared with the cart of the context, and the context is cleared if they differ. If the applied cart also changed while the save was pending and the response is about another cart, its line prices and totals are not applied. Otherwise a late save for Review would show an order that differs from the server cart the payment provider reads.

The getter `cart/isShippingMethodsLookupOutdated` is true when there is no context or when either part differs from the current one.

*Alternative:* comparing `cartItems` directly gives false differences when product data or item IDs are filled in.

### 4. `Checkout.js` decides whether to request

- **Opening:** run the whole opening sequence through the existing `cart/trackConnection`, so `cart/waitForConnections` and `cart/waitForIdle` cover it, including the time between its requests. `checkoutEntry` stays the promise that analytics waits for. After sending waiting quantities and the waiting coupon, call `fetchTotals` when the cart is virtual or a server shipping method is loaded, and `syncTotals` otherwise. A failed lookup clears the list, so this covers it too. After a sent quantity, `refreshAfterChange` takes that action as `refreshAction`, so it keeps its coupon retry and its pull of a cart that differs from the totals.
- **Waiting coupon:** `applyPendingCouponAtCheckout` waits for an idle cart, and the opening is a tracked connection itself. `trackConnection` therefore passes the connection to its operation, and `waitForIdle` and `waitForConnections` take it to wait only for connections registered before it. Waiting for later ones too would let two openings wait for each other.
- **`checkout-before-shippingMethods`:** store the country at once, wait for `cart/waitForConnections`, stop if the shopper left Shipping, and call `syncTotals` only if the lookup is outdated. Waiting ensures that changes sent on opening are already in the totals. Errors are logged, not shown. The event that the opening sequence itself emits only stores the country, as today.
- **`checkout-after-shippingMethodChanged`:** call `fetchTotals`.

Opening waits for running cart work only before it applies a waiting coupon. Otherwise `trackConnection` only registers it.

### 5. Shipping checks once when it opens

`Shipping.ts` no longer calls `changeShippingMethod()` on mount. `o-shipping` calls `changeCountry()` on the next tick after `fillLastUsedCustomerData()`, when the default address is already in the form. Repeated triggers are harmless, because the first lookup records its context synchronously. `o-shipping` also handles `address-autocompleted` with `changeCountry()`.

The `$route.hash` watcher in `Shipping.ts` is removed. It repeats the check when the step opens. It would also run when Forward is refused (decision 9), and replace what the shopper typed with the stored address.

Closing Shipping stores nothing. A sign-out in this or another tab clears the stored address while the form can still show it, and leaving the step must not store it again. Chrome reports a blur when it removes the focused ZIP field, so `o-shipping` ignores that blur once the URL has left `#shipping`.

A ZIP is therefore kept when the shopper left the field before pressing Back. When they press Back while still typing, Shipping can show the old ZIP on their return. The changed ZIP makes the lookup outdated, so the check looks up the methods when Shipping opens again.

### 6. Both steps submit through one composable

`use-checkout-address-save.ts` in the theme's `helpers/` holds the error texts and one save function. The function:

1. Clears the error.
2. Waits for `cart/waitForIdle`, which includes the opening of checkout, and stops without a request if the shopper left the step meanwhile.
3. Calls `syncTotals` if the caller allows a lookup and the last one is outdated, or `fetchTotals`.
4. Returns `saved`, `methodMissing` or `failed`, or `undefined` when it stopped.

| Response | Result | Error text |
| --- | --- | --- |
| 200 | `saved` | None |
| 404 that `isCartNotFoundError` recognizes | `failed` | None is seen: the cart page opens |
| Any other 404 | `methodMissing` | "The selected shipping method is no longer available. Press Continue to payment to load the current methods." |
| 400 with a message | `failed` | The message |
| Anything else, no response, or no task from the store action | `failed` | "Something went wrong. Please try again." |

The API passes on Magento's status, and Magento answers 400 when it rejects the data. Messages with another status are technical, so they aren't shown. Only the text for a missing method is new in the theme's translations.

A lost cart is cleared by the save itself, which takes the shopper to the empty cart page, as before. It still counts as `failed`, so that Billing doesn't take it for a missing method and move to Review.

Without a connection, Go to review now stays on Billing, so the old notice that the order can still be placed would contradict the error. `Checkout.js` shows it on a lost connection only while Review is open.

The step decides whether to show the error, in a `role="alert"` element next to the button.

Each step writes the address to the store before the wait. A save that starts during the wait then carries the submitted address too. This write uses the `UPDATE` mutations. The `SAVE` mutations stay for a step that succeeded.

**Shipping** checks the result in this order:

1. The shopper left, the displayed address changed, or a lookup is running or failed: stay without a save error.
2. The save didn't succeed: show the error.
3. The selected method is no longer available: stay and show the updated methods.
4. The lookup is outdated because the cart changed meanwhile: stay and check the lookup again.
5. Otherwise move on.

**Billing** gets the same guards as Shipping: a flag for the whole submission, a lock for the fields and both copy options, and a left-step flag checked after every wait. `saved` and `methodMissing` move to Review.

Only Shipping allows a lookup. Billing opens only after Continue to payment confirmed the methods, so Go to review just saves. If they changed since, for example in another tab, Magento answers that the method is missing and Review opens.

The billing details are written to the store with the payment method, as today. The response may replace that method, so the step copies the stored one back before it emits `checkout-after-paymentDetails`. That event, and `add_payment_info` with it, now fires only when checkout moves to Review.

A country change on Billing stays in the form until Go to review. The `country-changed` handler in `o-billing-address` and the unused `changeCountry()` in `Payment.ts` are removed.

### 7. Validation reuse is an option of `useAddressValidation`

`reuseLastResult` is off by default, and only Shipping and Billing turn it on. `validateAddress` then returns early when the stored `validation_hash` equals the hash of the current address and the status is valid or `validation_customer_override` is true.

`generateAddressHash` treats a region ID of 0 as none, as Magento does.

`Shipping.ts` copies the account's `extension_attributes` into the default address, as `Payment.ts` does. When `useMyAddress()` or `useBillingAddress()` loads the default address and checkout already has the same validated location (country, region, city, street, apartment and ZIP, where the region is its ID, or else its text, as in the hash), the `extension_attributes` from checkout replace the account's only if their status is valid or `validation_customer_override` is true. An unusable checkout result therefore never replaces a result from the account.

This choice doesn't compare the hash, because hashing is asynchronous and loading an address isn't. `validateAddress` still compares it. If a checkout result belongs to another address, the only effect is one more validation.

### 8. Review uses the whole refresh

The payment method selector is also disabled while `cart/isTotalsSettling` is true.

### 9. A step opens only with its button

The history of a checkout visit holds the steps from Contact to the open one, in order. Other entries can lie between them, for example from a hash typed into the address bar. Three rules in `Checkout.js` keep the order. None of them computes a distance, because it would open the wrong step or leave checkout when there are other entries.

Browser Back stops at such an entry and leaves the step open, and continuing from there drops the entries after it. The layout's "Skip to Content" link therefore adds none: it focuses the content and scrolls to it itself, on every page.

1. **To an earlier step** (Edit, the step bar, a field error that opens Contact): `activateSection()` remembers the step to reach, calls `$router.go(-1)` and stops there. While a step is remembered, `activateHashSection()` calls `$router.go(-1)` again for every URL that names a later step or no step of checkout. It opens the first step that is the remembered one or an earlier one. Opening any step clears the remembered one. No entry is added, and the steps in between don't open.
2. **To a later step:** `activateSection()` adds an entry, as today. Only the handlers of the step buttons ask for this.
3. **The URL names a later step** (Forward, or an old entry after the shopper returned to checkout): `activateHashSection()` calls `$router.go(-1)` and leaves the open step alone, so its form, error and running save stay. If the entry before it is also a later step, the watcher repeats this until it reaches the open step or an earlier one.

`onBeforeEdit` ignores further presses for 500 ms with `throttle` from `lodash-es` and `{ trailing: false }`, so a double click doesn't go back too far. Without that option, the second press would run when the time is over. A later press goes back again. This is needed when an entry doesn't change the route, as with a page opened inside an iframe.

Where the open step can't be reached by going back, Contact replaces the current entry through the existing `replaceHistoryEntry` option:

- Checkout opens, and the URL names a step the cart doesn't have, as today.
- The cart changes to or from only gift cards. The `isVirtualCart` watcher in the theme's `Checkout.vue` adds an entry today. With a replaced entry, the steps that follow are in order again.
- The URL has no hash.

**A placed order** isn't such a change. It empties the cart, and `cart/isVirtualCart` is false for an empty cart, so today a cart with only gift cards opens Contact behind the success page. Back from that page would then show an empty checkout. The `isVirtualCart` watcher in the theme's `Checkout.vue` therefore does nothing while the checkout store holds a placed order, which is cleared when the shopper leaves the success page.

That guard also covers items added from another tab while the success page is open, and the Review step behind the page is still the open one. So when the page closes on a non-empty cart, `Checkout.vue` replaces the entry with Contact. An empty cart goes to the cart page, as before.

So Review opens only after all buttons succeeded in the same visit. The order can keep reading the page's own contact details and addresses, unsubmitted changes need no restoring, and Review needs no save of its own. `PersonalDetails.ts` can keep editing the stored contact details, because Contact has to be submitted again before a later step opens.

**Payment method on Review.** Review uses the `Payment` mixin too, and its form becomes a copy of the shipping address when the two differ only by the apartment. `onPaymentMethodChanged` therefore takes only the payment method from it and writes it to the store. Otherwise choosing a method would change the billing address of the order and of the next save. The order reads the method from the store too, because a refresh can replace it there and Review's form follows only half a second later.

*Alternatives:* adding a new entry after each Back would disable Forward, but Chrome's next Back then skips every entry of the page and leaves the store. Replacing the entry on Edit would let Back open Billing without Continue to payment. Letting Back and Forward open later steps needs copies of the submitted addresses, restoring them, and a rule for when Review is outdated.

### Cost

All decisions reuse existing project code (rung 2) or add small pieces around it (rung 4). The largest addition is the lookup context. It is needed because no existing state tells whether the methods match the current address and cart.

## Risks / Trade-offs

- **Browser Forward looks available but does nothing** → The URL changes for a moment and returns. Analytics can count the two route changes as page views.
- **Back seems to do nothing after returning to checkout** → The entries of the earlier visit are still there. One press skips all later steps and stays on Contact, and the next one leaves checkout. After the cart changed to or from only gift cards, up to two presses can stay on Contact.
- **Edit can need another press after an iframe changed its page** → Such an entry belongs to the history but doesn't change the route, so going back stops there. Browser Back has the same limit today. Chrome keeps these entries after the iframe is closed, Firefox drops them. Affirm opens in an iframe on Review. Whether it adds entries is checked in Chrome (task 5.5).
- **Fields typed on Shipping or Billing without the button can be gone after Back** → As today. Leaving the ZIP field stores the Shipping form.
- **A ZIP typed right before Back can be lost** → Shipping shows the stored address, and Continue to payment saves what it shows. Storing on close would need to tell a sign-out from a Back, which the other tabs can't do reliably.
- **Methods or cart change while the shopper is on Billing** → Go to review doesn't look up the methods. Review shows the current totals, and blocks the order when the method isn't available.
- **Billing addresses that differ only by the apartment** → Reopening Billing ticks "Copy address data from shipping", and Go to review then saves the shipping address. Shipping does the same with the default address. This was so before, and the comparison is shared with express checkout and the order address forms.
- **Rejected billing address and the cart page** → A cart page refresh still sends the billing address, so it can fail until the address is fixed. This already happens for physical carts and now also applies to carts with only gift cards.
- **Express payment while checkout opens** → A shopper who returns to the cart before checkout finished opening finds the express buttons inactive until it does. They are already inactive during its requests.
- **A failed save no longer loads payment methods separately** → The earlier list stays. Review is reached only after a successful save or a missing shipping method.
- **Missing shipping method on Go to review** → Review can still show the old method, and placing the order then fails with the existing error popup, as today.
- **Waiting for running work makes a submission slower** → It happens only when a save or cart change is still running, and it prevents an older address from winning.

## Migration Plan

No data migration or configuration. Release the app and theme together. To roll back, revert both.
