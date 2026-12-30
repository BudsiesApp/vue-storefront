# Spec Delta

## Purpose

The Shipping and Billing steps of checkout validate an address once and reuse the result while the address stays the same, so shoppers don't wait or answer the same question again.

## ADDED Requirements

### Requirement: Checkout steps reuse a usable validation result
Shipping and Billing SHALL NOT send a validation request or show the validation popup when the address has a usable result. A result is usable when both are true:

- The street, apartment, city, state, ZIP/postcode and country are the same as when the result was made.
- The address was valid, or the shopper chose to keep their version.

A usable result SHALL NOT expire, and SHALL be kept in the browser together with the address.

#### Scenario: Continuing twice with a valid address
- **WHEN** a shopper submits a valid address, returns to the step and submits it again unchanged
- **THEN** only the first submission sends a validation request

#### Scenario: Shopper kept their version
- **WHEN** a shopper chose to keep their version of the address and submits it again unchanged
- **THEN** no popup is shown and no validation request is sent

#### Scenario: Name, phone or Tax ID changes
- **WHEN** a shopper changes only the name, phone or Tax ID of an address with a usable result
- **THEN** no validation request is sent

#### Scenario: Address changes
- **WHEN** a shopper changes the street, apartment, city, state, ZIP/postcode or country
- **THEN** the next submission validates the address

#### Scenario: Popup closed or validation failed
- **WHEN** a shopper closed the popup without choosing, or the validation failed
- **THEN** the next submission validates the address again

### Requirement: Default addresses use the result stored in the account
For a signed-in customer's default address, Shipping and Billing SHALL use the validation result stored in the account when it is usable, including in countries without a state list. Otherwise they SHALL validate the address, and SHALL keep that result when the customer returns to the step with the same address.

#### Scenario: Account has a usable result
- **WHEN** a customer submits a default address whose stored result is usable
- **THEN** no validation request is sent on Shipping or Billing

#### Scenario: Address validated in the account after checkout
- **WHEN** checkout stored an unusable result for the default address, and the customer then validates the same address in My Account and returns to checkout
- **THEN** checkout uses the result from the account and sends no validation request

#### Scenario: Country without a state list
- **WHEN** the default address is in a country without a state list, such as the United Kingdom, and its stored result is usable
- **THEN** no validation request is sent

#### Scenario: Account has no usable result
- **WHEN** a customer submits a default address without a usable stored result, returns to the same step and submits it again
- **THEN** the first submission validates the address
- **AND** the second does not, when the first result is usable

### Requirement: Other address forms validate every time
Express checkout and the account and order address forms SHALL validate the address on every submission, as before.

#### Scenario: Express checkout with an earlier result
- **WHEN** an express payment succeeds with an address that already has a usable result
- **THEN** express checkout validates the address
