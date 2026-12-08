# Spec Delta

## Purpose

Makes a Stuffed Animal Pros customer confirm that they have a bulk pricing estimate before ordering a sample (prototype), and points a customer without one to the quote form of the sample's product.

## ADDED Requirements

### Requirement: Sample form shows the pricing estimate confirmation

The sample ordering form of each Stuffed Animal Pros sample product (plush sample at `/bulk-samples/create/`, pillow sample at `/bulk-pillow-samples/create/`, keychain sample at `/bulk-keychain-samples/create/`, plush keychain sample at `/bulk-plush-keychain-samples/create/` and acrylic keychain sample at `/bulk-acrylic-keychain-samples/create/`) SHALL show a pricing estimate confirmation checkbox directly below the Bulk Order Customer Agreement checkbox. Its label SHALL read exactly: "I received a bulk pricing estimate. (if you have not received a quote yet, please request a quote before ordering a prototype, so you know your bulk pricing estimate upfront. A prototype order doesn't commit you to a bulk order.)". The checkbox SHALL be unchecked whenever the form opens, both for a new sample and for a sample opened for editing from the cart. The existing agreement checkbox and its text SHALL stay unchanged.

#### Scenario: New sample form

- **WHEN** a customer opens any of the five sample ordering pages
- **THEN** the pricing estimate confirmation checkbox is shown directly below the agreement checkbox with the exact label text
- **AND** the checkbox is unchecked

#### Scenario: Editing a sample from the cart

- **WHEN** a customer edits a sample cart item from the cart, after confirming the estimate when the sample was added
- **THEN** the sample ordering form shows the pricing estimate confirmation checkbox below the agreement checkbox
- **AND** the checkbox is unchecked

### Requirement: Confirmation label links to the product's quote page

The words "request a quote" in the confirmation label SHALL be a link that opens in a new browser tab the quote page of the sample's product, on the storefront's own domain: `/quote/` for the plush sample, `/pillow-quote/` for the pillow sample, `/keychain-quote/` for the keychain sample, `/plush-keychain-quote/` for the plush keychain sample and `/acrylic-keychain-quote/` for the acrylic keychain sample. Following the link SHALL NOT change the checkbox state.

#### Scenario: Quote link per sample product

- **WHEN** the sample ordering form is shown for the plush, pillow, keychain, plush keychain or acrylic keychain sample
- **THEN** "request a quote" links to `/quote/`, `/pillow-quote/`, `/keychain-quote/`, `/plush-keychain-quote/` or `/acrylic-keychain-quote/` respectively
- **AND** the link opens in a new tab

#### Scenario: Following the link keeps the checkbox state

- **WHEN** a customer clicks "request a quote" while the checkbox is unchecked
- **THEN** the quote page opens in a new tab
- **AND** the checkbox on the sample form stays unchecked

### Requirement: Adding or updating a sample requires the confirmation

Submitting the sample ordering form, both "Add to Cart" for a new sample and "Update" for a sample edited from the cart, SHALL require the pricing estimate confirmation checkbox to be checked. With the checkbox unchecked, the submission SHALL leave the cart unchanged and the checkbox SHALL show a validation error in the same way the agreement checkbox does when it is unchecked: an error message below the checkbox and an entry in the form's error summary. With both checkboxes checked and the other required fields filled, the sample SHALL be added to the cart, or the cart item updated, as without this confirmation.

#### Scenario: Add to Cart with the confirmation unchecked

- **WHEN** a customer fills every required field, checks the agreement checkbox, leaves the pricing estimate confirmation unchecked and clicks "Add to Cart"
- **THEN** no item is added to the cart
- **AND** the pricing estimate confirmation shows a validation error below it and in the form's error summary

#### Scenario: Update with the confirmation unchecked

- **WHEN** a customer edits a sample from the cart, checks the agreement checkbox, leaves the pricing estimate confirmation unchecked and clicks "Update"
- **THEN** the cart item is not changed
- **AND** the pricing estimate confirmation shows a validation error below it and in the form's error summary

#### Scenario: Both checkboxes checked

- **WHEN** a customer fills every required field, checks both the agreement and the pricing estimate confirmation checkboxes and submits the form
- **THEN** the sample is added to the cart, or the edited cart item is updated, and the customer is taken to the cart as before

### Requirement: Confirmation is not recorded

The pricing estimate confirmation SHALL only gate the form submission. It SHALL NOT be saved on the cart item, the cart or the order, and SHALL NOT be sent to Magento or MakerWare.

#### Scenario: Cart item payload

- **WHEN** a sample is added to the cart or updated with the confirmation checked
- **THEN** the cart request carries the same data as it did before this change
