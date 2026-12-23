# express-checkout-address-validation Specification

## Purpose

Customers can answer address questions after express payment succeeds and finish the same checkout even if the address check fails.

## Requirements

### Requirement: Address validation starts at express payment success

For PayPal, Apple Pay, Google Pay and Amazon Pay express checkout, the storefront SHALL start address validation and any resulting prompt only in the payment-success step. Payment authorization SHALL NOT wait for validation or the customer's answer. The payment window or sheet SHALL close automatically, leaving the prompt usable. The existing “Processing order…” overlay SHALL keep covering the page until the order is confirmed, an error is shown or the customer leaves the cart before the order is submitted.

#### Scenario: An approved address needs a customer decision
- **WHEN** the wallet reports payment success with an address that needs a unit number or a choice between entered and suggested addresses
- **THEN** the storefront starts the check and the payment window closes by itself without waiting for the check
- **AND** the resulting prompt is immediately visible and usable above “Processing order…” without the customer having to close or switch windows
- **AND** the existing overlay keeps covering the page behind the prompt

#### Scenario: Waiting for validation or a customer response
- **WHEN** the check is pending or a displayed prompt awaits a response
- **THEN** checkout neither submits the order nor starts another payment while waiting

#### Scenario: Express payment buttons during an order in progress
- **WHEN** address validation or order placement is in progress after payment success
- **THEN** all express payment buttons are inactive
- **AND** they become available again when the attempt ends, if express checkout can otherwise start

#### Scenario: Payment does not succeed
- **WHEN** the customer cancels payment or authorization fails before payment success
- **THEN** the storefront starts no address check and submits no order for that attempt

### Requirement: Submit the resolved address in the same checkout

Express checkout SHALL use the outcome of the existing address choices before submitting the order once. Customers SHALL NOT have to restart payment or switch addresses to complete either PayPal unit-number choice.

#### Scenario: PayPal customer supplies a valid unit
- **WHEN** the customer enters a valid unit number at “Unit Number Missing?” and chooses “Use Updated Address”
- **THEN** the storefront rechecks the updated address and confirms the order with the unit included in its shipping address

#### Scenario: PayPal customer continues without a unit
- **WHEN** the customer chooses “No Unit / Use Without Unit”
- **THEN** the storefront confirms the order for the selected address without adding a unit

#### Scenario: Customer chooses between two address versions
- **WHEN** the customer selects the entered or suggested address
- **THEN** the order uses the selected version, including for billing if billing matched shipping before validation
- **AND** a distinct billing address retains its own validation and choice

#### Scenario: Customer closes the prompt without answering
- **WHEN** the customer closes the address prompt without choosing an answer
- **THEN** checkout continues with the address approved in the payment window

### Requirement: Leaving the cart before submission cancels express checkout

If the customer leaves the cart after payment authorization but before the order is submitted, the storefront SHALL cancel that checkout attempt: it SHALL submit no order, close any address prompt the attempt opened and remove “Processing order…”. Leaving after submission has started SHALL NOT cancel the order or change its confirmation.

#### Scenario: Customer leaves while the prompt is open
- **WHEN** the customer leaves the cart while the address prompt awaits an answer
- **THEN** the prompt and the overlay close and no order is submitted
- **AND** an answer to a later address prompt does not affect the cancelled attempt

#### Scenario: Customer leaves while the address check is pending
- **WHEN** the customer leaves the cart before the check or recheck of an address returns
- **THEN** the overlay closes and the late result opens no prompt, starts no further check and submits no order

#### Scenario: Customer leaves between authorization and payment success
- **WHEN** the customer leaves the cart after payment authorization starts processing but before the wallet reports success
- **THEN** the overlay closes and no order is submitted

#### Scenario: Customer leaves after submission has started
- **WHEN** the order is already being submitted or the storefront redirects to the success page
- **THEN** order processing and its overlay continue unchanged

### Requirement: Validation errors allow express checkout to continue

If address validation returns an error or throws during the initial check or a recheck, express checkout SHALL mark the affected address unverified and continue with its current value, including any edits already applied. A validation failure SHALL NOT bypass payment or order requirements.

#### Scenario: Address validation fails
- **WHEN** validation returns an error or fails while processing the result
- **THEN** checkout proceeds with the current address marked unverified

#### Scenario: Rechecking an edited address fails
- **WHEN** the customer submits a unit number and validation of the updated address fails
- **THEN** checkout retains the unit and proceeds with the updated address marked unverified

### Requirement: Payment errors release the checkout page

When an express payment error is shown, the storefront SHALL remove “Processing order…” and allow the customer to use the page again.

#### Scenario: Payment fails after processing starts
- **WHEN** a payment error occurs after the processing overlay appears
- **THEN** the error is visible without the overlay and the customer can try another payment method

#### Scenario: Totals are unavailable at final submission
- **WHEN** the current quote has no usable totals at submission
- **THEN** the customer sees the existing retryable totals warning without a second generic payment error or the “Processing order…” overlay
- **AND** checkout neither submits the order nor consumes the payment nonce or session ID
