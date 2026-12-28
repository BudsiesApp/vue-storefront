# Spec Delta

## MODIFIED Requirements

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
