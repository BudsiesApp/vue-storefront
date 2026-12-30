# alteration-form-cart-update Specification

## Purpose

Let customers use the shared Upgrade Your Plush form to remove unwanted alteration upgrades from their cart without submitting an empty bundle or leaving the current page.

## Requirements

### Requirement: Empty upgrade selections remove the matching alteration item

When a customer clears every upgrade in the shared "Upgrade Your Plush" form and submits "Update Cart", the storefront SHALL remove the alteration cart item for that plushie and exclude its price from the synchronized cart totals. Synthetic Standard production time SHALL NOT count as an upgrade. Removal SHALL use the normal cart-removal flow rather than submit an empty bundle update, SHALL NOT require a valid upgrade configuration, and SHALL leave unrelated cart items unchanged. This behavior SHALL also apply to alteration products without a production-time option.

#### Scenario: Customer clears the only upgrade
- **WHEN** an alteration item for a plushie is in the cart with one upgrade and the customer unchecks it and submits "Update Cart"
- **THEN** that alteration item is removed and synchronized cart totals no longer include its price
- **AND** the storefront does not submit an empty alteration-bundle update
- **AND** the customer sees no error notification for the empty selection

#### Scenario: Customer clears several upgrades
- **WHEN** an alteration item has several upgrades and the customer unchecks every upgrade and submits "Update Cart"
- **THEN** that alteration item is removed without an empty-bundle error
- **AND** cart items for other plushies and unrelated products remain unchanged

#### Scenario: Only synthetic Standard remains
- **WHEN** the form retains synthetic Standard production time after the last upgrade is unchecked and the customer submits "Update Cart"
- **THEN** Standard does not prevent removal of the matching alteration item

#### Scenario: Product has no production-time option
- **WHEN** the customer clears every upgrade of an existing alteration item whose product has no production-time option
- **THEN** "Update Cart" remains available and submitting it removes that item

### Requirement: Submission availability distinguishes removal from an empty addition
The form SHALL allow an existing alteration or a selected upgrade to be submitted only while the form and cart are idle. Synthetic Standard alone SHALL NOT count as an upgrade.

#### Scenario: No item and no upgrade
- **WHEN** neither a matching line nor a selected upgrade exists
- **THEN** Add to Cart is disabled and submission sends no request

#### Scenario: Removal returns the form to an empty addition state
- **WHEN** removal succeeds with no upgrades selected
- **THEN** Add to Cart stays disabled until the shopper selects an upgrade

#### Scenario: Another form is synchronizing the cart
- **WHEN** a cart write, pull or waiting quantity overlaps submission, including during validation
- **THEN** the form blocks submission until cart work ends, even if another form started it

### Requirement: Removal feedback is distinct from add or update success

After a successful empty-selection removal, the shared form SHALL display only the info notice "Upgrades were removed from the cart" with an "OK" action. It SHALL NOT display "Upgrades were added to the cart", offer "Proceed to checkout", signal that upgrades were added, open the cart, or navigate to another page. If the server rejects removal, the form SHALL show the existing danger notification for that error instead of removal-success feedback or add-success signaling.

#### Scenario: Removal from Order History
- **WHEN** the customer removes all upgrades through the Order History form
- **THEN** the customer remains on Order History and receives the removal info notice with only an OK action
- **AND** no addition-success or error notification is shown for that removal

#### Scenario: Server rejects removal
- **WHEN** the server rejects the empty-selection removal request
- **THEN** the form shows the existing danger notification for the server error
- **AND** it does not show the removal-success or addition-success notice, signal that upgrades were added, or navigate

### Requirement: Nonempty upgrade submissions retain their existing behavior

The shared form SHALL preserve existing validation, cart addition, nonempty cart updates, pricing, addition-success feedback, and add-success signaling when at least one upgrade remains selected.

#### Scenario: Customer removes some upgrades but keeps another
- **WHEN** an alteration item has several upgrades and the customer unchecks some but leaves at least one selected and submits "Update Cart"
- **THEN** the alteration item stays in the cart with the remaining upgrades and their corresponding price
- **AND** the existing add/update success behavior applies rather than removal feedback

#### Scenario: Customer adds an upgrade without an existing alteration item
- **WHEN** no alteration item exists for the plushie and the customer selects an available upgrade and submits "Add to Cart"
- **THEN** the existing validated add flow creates the alteration item with the selected upgrade
- **AND** the existing success feedback and add-success signaling remain unchanged
