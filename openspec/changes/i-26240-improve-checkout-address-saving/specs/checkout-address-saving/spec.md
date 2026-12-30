# Spec Delta

## Purpose

Checkout saves the shopper's addresses with as few requests as possible, tells the shopper about a failed save on the step where they can fix it, and places the order with the details shown on Review.

In this specification, a *lookup* requests the shipping methods and rates for an address and saves nothing. A *save* stores the shipping method and addresses in the server cart and returns the payment methods and totals. A *background* save is any save not started by Continue to payment or Go to review. An address is *submitted* when its button moves checkout to the next step: Continue to payment for the shipping address and Go to review for the billing address.

## ADDED Requirements

### Requirement: Shipping methods are looked up only when they can change
On the shipping step, checkout SHALL start a lookup, followed by one save, only when the last lookup is outdated. The last lookup is outdated when at least one of these is true:

- No lookup has succeeded or is running for the current cart.
- The country, state, city or ZIP/postcode differs from the address of the last lookup.
- The cart items or the coupon changed after the last lookup, including a change made in another tab.
- The last lookup failed, or a save failed and no lookup has started since.

States SHALL be compared by region ID when there is one and by text otherwise, with a region ID of 0 meaning none. Cities SHALL be compared ignoring case. ZIP codes SHALL be compared by their first five digits for US addresses and as a whole for other countries.

Checkout SHALL check this when Shipping opens, when the default-address option changes, when the shopper leaves a changed ZIP/postcode field, changes the country or chooses an address suggestion, and on Continue to payment.

#### Scenario: Unchanged address and cart
- **WHEN** a shopper continues from Contact to Shipping with the address and cart of the last lookup
- **THEN** checkout sends no lookup and no save

#### Scenario: Shipping opens with an outdated lookup
- **WHEN** Shipping opens and displays an address, such as a signed-in customer's default address, whose country, state, city or ZIP/postcode differs from the last lookup
- **THEN** checkout sends one lookup and one save

#### Scenario: Address really changes on Shipping
- **WHEN** a shopper changes the ZIP/postcode and leaves the field, changes the country, chooses an address suggestion, or changes the default-address option, and the displayed address really changed
- **THEN** checkout sends one lookup and one save for the displayed address

#### Scenario: Address changes only in ways that do not affect rates
- **WHEN** one of those actions leaves the country, state, city and ZIP/postcode the same, for example when only the street, the letter case of the city or the last four digits of a US ZIP+4 code differ
- **THEN** checkout sends no lookup and no save

#### Scenario: Only the state or city is edited
- **WHEN** a shopper edits only the state or city
- **THEN** checkout sends nothing until the shopper activates Continue to payment

#### Scenario: Lookup for the same address is running
- **WHEN** Shipping opens while a lookup for the same address and cart is running
- **THEN** checkout does not start another lookup, also when the save before that lookup failed

#### Scenario: Cart changed in another tab
- **WHEN** the items or coupon changed in another tab after the last lookup and the shopper activates Continue to payment
- **THEN** checkout sends a lookup before the save

### Requirement: Opening checkout sends one save
Opening checkout SHALL send unsent cart changes first and then one save, and SHALL show totals that include shipping. It SHALL send a lookup before the save only when a cart with physical items has no loaded shipping methods, including after a failed lookup. It SHALL NOT wait for cart work started elsewhere, except before it applies a waiting coupon. When a waiting coupon is rejected while a quantity change is sent, one more coupon attempt, lookup and save are allowed.

#### Scenario: Shipping methods are loaded
- **WHEN** a shopper opens checkout after the cart page loaded the shipping methods
- **THEN** checkout sends one save and no lookup

#### Scenario: Shipping methods are not loaded
- **WHEN** a shopper opens checkout before shipping methods are loaded, or after the last lookup failed
- **THEN** checkout sends one lookup and one save

#### Scenario: Unsent quantity change
- **WHEN** a shopper opens checkout with a quantity change that was not sent yet, with or without a coupon waiting to be applied
- **THEN** checkout sends the change and the coupon, and then one save
- **AND** when the coupon is rejected, checkout may send one more coupon attempt, lookup and save
- **AND** the totals include the shipping cost for the changed cart
- **AND** the shipping methods are looked up again when Shipping opens

#### Scenario: Cart with only gift cards
- **WHEN** a shopper opens checkout with a cart that has no physical items
- **THEN** checkout sends one save and no lookup

### Requirement: A totals refresh sends one lookup and one save
A refresh of shipping methods, payment methods and totals SHALL send one lookup and one save, and SHALL take the payment methods and totals from that save. When a cart with physical items has no shipping method, the refresh SHALL load the payment methods and totals without a save. A cart without physical items SHALL be saved without a shipping method, and with only the country as its shipping address.

#### Scenario: Coupon or gift card code on Review
- **WHEN** a shopper applies or removes a coupon or gift card code on Review
- **THEN** checkout sends one lookup and one save, and updates the shipping methods, payment methods and totals
- **AND** the billing address the shopper submitted stays saved

#### Scenario: Cart page change
- **WHEN** a shopper adds an item, changes a quantity or applies a coupon on the cart page
- **THEN** the totals and express payment buttons update as before, with one lookup and one save

#### Scenario: No shipping method is available
- **WHEN** a refresh of a cart with physical items finds no shipping method
- **THEN** the payment methods and totals are still loaded

### Requirement: Shipping method and billing country changes send only what they need
Choosing another shipping method SHALL send one save and no lookup. Changing the billing country SHALL send neither, and SHALL NOT change the billing address used by later saves or the order until Go to review.

#### Scenario: Another shipping method
- **WHEN** a shopper chooses another shipping method
- **THEN** checkout sends one save and no lookup, and the totals show the new shipping cost

#### Scenario: Another billing country
- **WHEN** a shopper changes the billing country
- **THEN** checkout sends no lookup and no save

#### Scenario: Billing country changed without Go to review
- **WHEN** a shopper opens Billing from Review, changes the country and applies a coupon
- **THEN** the save contains the billing address of the last Go to review, including its country

### Requirement: Each address step saves before checkout moves on
Continue to payment SHALL always send one save with the final shipping data. Go to review SHALL always send one save with the billing address and, for a cart with physical items, the shipping address and method. It SHALL send no lookup. Continue to payment SHALL NOT send its save when its lookup failed or returned no shipping methods. Checkout SHALL move to the next step only after the save succeeds, except when Go to review fails because the shipping method no longer exists.

Saves sent while checkout is on Contact or Shipping, including the one sent on opening and those a coupon starts, SHALL leave out the billing address.

Choosing a payment method on Review SHALL NOT change the billing address of the order or of later saves.

#### Scenario: New guest with one address
- **WHEN** a new guest with loaded shipping methods enters one address without changing the country, keeps the default shipping method and goes from opening checkout to Review
- **THEN** checkout sends at most 2 lookups and 4 saves

#### Scenario: Go to review
- **WHEN** a shopper activates Go to review and the save succeeds
- **THEN** checkout sends one save and no lookup
- **AND** the server cart has the billing address the shopper submitted, and Review opens

#### Scenario: Payment method chosen on Review
- **WHEN** the submitted billing address differs from the shipping address only by the apartment, and the shopper chooses another payment method on Review
- **THEN** Review, the order and later saves keep the apartment of the billing address

#### Scenario: Cart with only gift cards
- **WHEN** a shopper with only gift cards in the cart activates Go to review
- **THEN** the billing address is saved before Review opens, and Affirm checkout can start

#### Scenario: Shipping address left from an earlier cart
- **WHEN** Magento rejected a shipping address, the shopper removes the physical items and keeps a gift card, and then activates Go to review with a valid billing address
- **THEN** the save does not contain the rejected address, and Review opens

#### Scenario: Rejected billing address does not block Shipping
- **WHEN** Magento rejected the billing address and the shopper returns to Shipping and activates Continue to payment with a valid shipping address
- **THEN** the save succeeds and checkout moves to Billing

#### Scenario: Shipping method no longer exists on Go to review
- **WHEN** the save on Go to review fails because the selected shipping method no longer exists
- **THEN** checkout moves to Review without a save error
- **AND** opening Shipping again looks up the current methods

### Requirement: The order uses the details shown on Review
The order SHALL use the contact details, addresses, shipping method, payment method and total shown on Review.

An address change that was not submitted SHALL NOT be reverted. A changed ZIP/postcode SHALL still be in the form when the shopper leaves the field, goes back from Shipping and returns to it. Closing Shipping SHALL NOT store the address, so a ZIP/postcode that is still being edited MAY be lost.

#### Scenario: ZIP changed after Review
- **WHEN** a shopper on Review opens Shipping, changes the ZIP from 30576 to 30501 and continues through Shipping and Billing
- **THEN** Review, the server cart and the order have ZIP 30501 with its shipping method and total

#### Scenario: ZIP changed, then Back
- **WHEN** a shopper changes the ZIP on Shipping, leaves the field, presses browser Back and continues from Contact
- **THEN** Shipping shows the new ZIP and the shipping methods for it
- **AND** Continue to payment saves the displayed address

#### Scenario: Sign-out while Shipping is open
- **WHEN** a shopper changes the ZIP on Shipping and, without leaving the field, is signed out in this tab or another one
- **THEN** leaving Shipping does not store their name, phone or address in the browser again

#### Scenario: Shopper leaves checkout and returns
- **WHEN** a shopper leaves Review through a link to another page of the store, returns with browser Back, continues through each step and places the order
- **THEN** the forms are filled in with the details they submitted before
- **AND** the order has the details shown on Review

### Requirement: A failed save is shown on its step
When the save on Continue to payment or Go to review fails, including while the shopper is offline, checkout SHALL stay on the step, show the error next to the button and let the shopper retry with the same button. A new attempt SHALL clear the previous error.

The error SHALL be:

- Magento's message unchanged, when Magento rejects the data.
- "The selected shipping method is no longer available. Press Continue to payment to load the current methods." when Continue to payment fails because the selected shipping method no longer exists.
- "Something went wrong. Please try again." in all other cases, including while the shopper is offline, when there is no usable answer and when the server fails. Technical messages from the server SHALL NOT be shown.

A failed background save SHALL show no save error.

When the connection drops, the notice that the order can still be placed SHALL appear only while Review is open, and not on the order confirmation.

When the server cannot find the cart, checkout SHALL open the empty cart page without an error, and SHALL NOT move to the next step.

#### Scenario: Magento rejects the address
- **WHEN** Magento rejects the save, for example because the first name contains "@"
- **THEN** the shopper stays on the step and sees Magento's message next to the button

#### Scenario: Network failure
- **WHEN** the save gets no usable response, the server fails with a technical message, or the shopper is offline
- **THEN** the shopper stays on the step and sees "Something went wrong. Please try again."

#### Scenario: Cart no longer exists
- **WHEN** the save fails because the server cannot find the cart
- **THEN** the empty cart page opens without an error

#### Scenario: Connection drops before Review
- **WHEN** the connection drops while the shopper is on an earlier step than Review
- **THEN** no notice promises that the order can still be placed

#### Scenario: Retry succeeds
- **WHEN** the shopper activates the button again and the save succeeds
- **THEN** the error disappears and checkout moves to the next step

#### Scenario: Shipping method no longer exists on Continue to payment
- **WHEN** the save on Continue to payment fails because the selected shipping method no longer exists
- **THEN** the shopper stays on Shipping and sees "The selected shipping method is no longer available. Press Continue to payment to load the current methods." instead of Magento's message
- **AND** the next activation looks up the current methods

#### Scenario: Lookup on Continue to payment fails
- **WHEN** the lookup started by Continue to payment fails
- **THEN** the shopper sees only the shipping-method error with Retry, and no save error

#### Scenario: Background save fails
- **WHEN** a save fails after the shopper leaves the ZIP/postcode field
- **THEN** no save error is shown
- **AND** the next Continue to payment sends a lookup and a save

### Requirement: The submitted address is the one that stays saved
Continue to payment and Go to review SHALL wait for running cart and totals work, including the opening of checkout, before they save. During the submission, the button SHALL be disabled. While the address is being saved, the address fields and the options that replace the address SHALL be locked. Leaving the step SHALL stop the submission from moving checkout forward.

#### Scenario: Earlier save is still running
- **WHEN** a shopper activates Continue to payment or Go to review while an earlier save is running
- **THEN** the save with the submitted address is sent after the earlier one ends

#### Scenario: Checkout is still opening
- **WHEN** a shopper activates Continue to payment while the opening of checkout is still sending a quantity change
- **THEN** the submission starts after checkout finished opening
- **AND** it sends a lookup before the save, unless one for the changed cart has already run

#### Scenario: Shipping method changed during the save
- **WHEN** a shopper chooses another shipping method while the save of Continue to payment is running, and that save succeeds
- **THEN** no save error is shown

#### Scenario: Button during a save
- **WHEN** a submission is in progress
- **THEN** the button is disabled, and activating it again does not start another submission

#### Scenario: Shopper leaves Billing during the save
- **WHEN** a shopper leaves Billing before the save ends
- **THEN** checkout does not move to Review when the save ends

#### Scenario: Shopper leaves Billing during validation
- **WHEN** a shopper leaves Billing while form or address validation is pending
- **THEN** the submission saves nothing and does not move checkout forward

### Requirement: Payment methods cannot be chosen during a refresh
On Review, the payment method selector SHALL be disabled from the start of a totals refresh until its result is applied or it fails.

#### Scenario: Coupon applied on Review
- **WHEN** a refresh started by a coupon is looking up shipping methods or saving
- **THEN** the shopper cannot choose a payment method
- **AND** the selector becomes available again when the refresh ends
