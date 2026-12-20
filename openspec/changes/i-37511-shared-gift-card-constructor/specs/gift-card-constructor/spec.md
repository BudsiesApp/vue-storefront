# Spec Delta

## MODIFIED Requirements

### Requirement: Fixed storefront presets and custom amounts

The buyer SHALL be able to select fixed storefront $50/$100/$150 amounts or Other amount, deselecting products. Magento's presets SHALL NOT be consumed or changed. On Petsies and Budsies, Other amount SHALL request a numeric keypad on mobile and accept any nonblank entry that evaluates to whole USD within product 740's inclusive open minimum/maximum. Blank, nonnumeric, fractional or out-of-range values SHALL show a field error and block Next and submission.

#### Scenario: Presets do not depend on Magento data
- **WHEN** the buyer opens the amount choices with no preset field in the catalog index, or with different presets configured in Magento
- **THEN** the storefront offers exactly $50, $100, $150 and Other amount, without exporting or changing Magento presets

#### Scenario: Mobile amount entry on either storefront
- **WHEN** a buyer focuses Other amount on Petsies or Budsies in a mobile browser that honors numeric keypad requests
- **THEN** the numeric keypad opens

#### Scenario: Equivalent whole-dollar entries on either storefront
- **GIVEN** $50 is within the configured limits and the display currency is USD
- **WHEN** a buyer enters `50` or pastes `50.00` into Other amount on Petsies or Budsies
- **THEN** the summary shows $50.00 before Add to Cart and the buyer can advance with that value
- **AND** submitting the completed gift card sends the same $50 custom amount for either entry

#### Scenario: Custom boundaries
- **WHEN** the open bounds are $5 and $2,100
- **THEN** Other amount accepts 5 and 2100, but rejects empty, 4, 2101 and 5.5 with field feedback and no advance/add
- **AND** a valid value is not rounded to a multiple of $5

#### Scenario: Amount selection and return
- **WHEN** the buyer selects an amount after configuring multiple upgraded plushies for a country, then chooses a plush again
- **THEN** amount selection deselects products, and product selection deselects the amount and restores quantity, country and upgrade preference
- **AND** the design and both steps' personal/delivery fields remain intact
