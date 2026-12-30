# Spec Delta

## MODIFIED Requirements

### Requirement: Shipping-method lookups use the displayed address
Every shipping-method lookup started from the shipping step SHALL use the address currently displayed in the shipping form.

#### Scenario: Guest edits the address and retries
- **WHEN** a guest changes the ZIP/postcode or street after a failed lookup and activates Retry
- **THEN** the lookup uses the displayed ZIP/postcode and street

#### Scenario: Signed-in customer ships to the default address and retries
- **WHEN** a signed-in customer ships to their default address and activates Retry after a failed lookup
- **THEN** the lookup uses the displayed default address

#### Scenario: Customer changes the ZIP/postcode
- **WHEN** a customer changes the ZIP/postcode and leaves the field, and the last lookup is outdated
- **THEN** the lookup uses the displayed ZIP/postcode

#### Scenario: Customer changes the country
- **WHEN** a customer changes the country, and the last lookup is outdated
- **THEN** the lookup uses the displayed country and the remaining displayed address fields

### Requirement: Continue to payment confirms shipping methods for the submitted address
Checkout SHALL advance from the shipping step only when the last successful shipping-method lookup is current for the submitted address and cart, the selected shipping method is available, and the save of the submitted address succeeds. Continue to payment SHALL start a lookup before the save only when the last lookup is outdated, as `checkout-address-saving` defines it, including after a change made by address validation.

#### Scenario: Last lookup is current
- **WHEN** a customer activates Continue to payment, the last lookup is not outdated and the save succeeds
- **THEN** checkout advances to payment without a new lookup

#### Scenario: Lookup succeeds with the selected method
- **WHEN** a customer activates Continue to payment, the last lookup is outdated, the new lookup returns the selected shipping method and the save succeeds
- **THEN** checkout advances to payment

#### Scenario: Address validation changes the address
- **WHEN** address validation changes the state, city or ZIP/postcode so that the last lookup is outdated
- **THEN** checkout looks up shipping methods for the changed address before the save

#### Scenario: Lookup fails
- **WHEN** a customer activates Continue to payment and the lookup fails
- **THEN** checkout stays on the shipping step
- **AND** `o-shipping` displays the error feedback and compact Retry control

#### Scenario: Lookup returns no methods
- **WHEN** a customer activates Continue to payment and the lookup returns no shipping methods
- **THEN** checkout stays on the shipping step
- **AND** `o-shipping` displays `No shipping methods are available for this address.`

#### Scenario: Selected method is no longer available
- **WHEN** a customer activates Continue to payment and the lookup no longer returns the selected shipping method
- **THEN** checkout stays on the shipping step
- **AND** `o-shipping` displays the updated shipping methods

#### Scenario: Address changes while the final lookup is pending
- **WHEN** a customer has activated Continue to payment and the lookup or save for the submitted address is pending
- **THEN** the shipping address fields and the default-address option cannot be changed
- **AND** checkout advances only if the displayed address still equals the submitted address

#### Scenario: Customer leaves the shipping step during submission
- **WHEN** a customer has activated Continue to payment and leaves the shipping step before the submission ends
- **THEN** the submission does not advance checkout when it completes

#### Scenario: Customer leaves the shipping step during address validation
- **WHEN** a customer has activated Continue to payment and leaves the shipping step while form or address validation is pending
- **THEN** after validation completes, the submission does not persist customer data, does not change checkout shipping details, does not start a shipping-method lookup or a save, and does not advance checkout
- **AND** an address submitted from the shipping step after returning is kept

#### Scenario: Submission is in progress
- **WHEN** a customer has activated Continue to payment and checkout has neither advanced nor stopped on the shipping step
- **THEN** Continue to payment is disabled for the whole submission, including form and address validation, any shipping-method lookup and the save
- **AND** activating it again does not start another submission
