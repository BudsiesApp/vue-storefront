# Spec Delta

## ADDED Requirements

### Requirement: Steps open in order
The steps of Checkout are Contact, Shipping, Billing and Review, without Shipping for a virtual-only cart. Within one visit to Checkout, a step SHALL open for the first time only when the button of the step before it succeeds. The same SHALL apply after the customer went back to an earlier step.

- **Back:** the browser Back button SHALL open the step before the current one, also after the customer used Edit. From Contact it SHALL leave Checkout, except as described below.
- **Edit:** Edit and the step bar SHALL open an earlier step as if the customer had pressed Back until it opened, without adding a history entry or opening the steps in between. A double click SHALL NOT go further back.
- **Forward:** the browser Forward button SHALL NOT open a later step. The current step SHALL stay open with its form, error and running submission, and the URL hash SHALL identify it again.

When the customer returns to Checkout from another page, Checkout SHALL open on Contact. When the cart changes between virtual-only and non-virtual contents, Contact SHALL replace the history entry of the current step. One Back press after the return, and up to two after the change of contents, MAY stay on Contact, because history entries of later steps can precede it. Such an entry SHALL NOT open its step.

#### Scenario: Back from Review
- **WHEN** a customer on Review presses browser Back four times
- **THEN** Billing, Shipping and Contact open in this order, and then the cart

#### Scenario: Edit shipping, then Back
- **WHEN** a customer on Review activates Edit shipping and presses browser Back
- **THEN** Shipping opens first, and then Contact

#### Scenario: Double click on Edit
- **WHEN** a customer on Review double-clicks Edit contact
- **THEN** Contact opens, and Checkout stays open

#### Scenario: Edit after the skip link
- **WHEN** a customer on Review uses the "Skip to Content" link and activates Edit shipping
- **THEN** Shipping opens, and browser Back opens Contact

#### Scenario: Back after the skip link
- **WHEN** a customer uses the "Skip to Content" link on Shipping, continues to Billing and presses browser Back
- **THEN** Shipping opens

#### Scenario: Edit shipping, then continue
- **WHEN** a customer on Review activates Edit shipping, activates Continue to payment and presses browser Back
- **THEN** Billing opens after Continue to payment, and Back opens Shipping

#### Scenario: Earlier step in the step bar
- **WHEN** a customer on Review chooses Contact in the step bar and presses browser Back
- **THEN** Contact opens first, and then the cart

#### Scenario: Forward after Back
- **WHEN** a customer goes back from Billing to Shipping, edits the address and presses browser Forward once or several times
- **THEN** Shipping stays open with what they typed, and the URL hash identifies Shipping

#### Scenario: Forward while a step is saving
- **WHEN** a customer activates Continue to payment and presses browser Forward before the save ends
- **THEN** Shipping stays open, and Billing opens when the save succeeds

#### Scenario: Customer returns from another page
- **WHEN** a customer leaves Review through a link to another page of the store and presses browser Back
- **THEN** Checkout opens on Contact
- **AND** further Back presses reach the cart without opening Billing or Shipping

#### Scenario: Cart becomes virtual-only after Review
- **WHEN** a customer on Review for a physical cart is returned to Contact because the cart became virtual-only, and presses browser Back repeatedly
- **THEN** Contact stays open until Back reaches the cart

#### Scenario: Physical item added on Review
- **WHEN** a customer on Review for a virtual-only cart is returned to Contact because a physical item was added, continues to Review and activates Edit shipping
- **THEN** Shipping opens, and browser Back opens Contact

## MODIFIED Requirements

### Requirement: Active Checkout step remains available after cart changes
Checkout SHALL activate Contact and update the URL hash to identify Contact whenever the cart changes between virtual-only and non-virtual contents, regardless of the previously active step. A cart emptied by a placed order SHALL NOT count as such a change. When the customer leaves the confirmation for Checkout and the cart has items again, Contact SHALL replace the history entry of the step the order was placed from.

#### Scenario: Shipping disappears while active
- **WHEN** Checkout is on Shipping and a cart update from another tab makes the cart virtual-only
- **THEN** Shipping is removed from the available steps
- **AND** Contact becomes the active step
- **AND** the URL hash identifies Contact

#### Scenario: Shipping reappears while Payment is active
- **WHEN** Checkout is on Payment for a virtual-only cart and a cart update from another tab adds a physical item
- **THEN** Shipping appears in the available steps
- **AND** Contact becomes the active step
- **AND** the URL hash identifies Contact, allowing the customer to review the newly required shipping step

#### Scenario: Checkout continues after a virtuality change
- **WHEN** Checkout has returned to Contact after a cart virtuality change
- **AND** the customer submits Contact
- **THEN** Checkout activates the next available step

#### Scenario: Cart refilled after an order
- **WHEN** a customer places an order, adds items in another tab and presses browser Back on the success page
- **THEN** Contact opens, and Review opens only after the buttons of the steps succeed

#### Scenario: Back after an order with only gift cards
- **WHEN** a customer places an order for a virtual-only cart and presses browser Back on the success page
- **THEN** the cart page opens, as after an order with physical items
