# Spec Delta

## ADDED Requirements

### Requirement: Shared responsive layout across storefronts

Petsies and Budsies SHALL use one responsive layout for both constructor steps, including product and price spacing, section dividers, the mobile fixed bar and its button width. Each storefront SHALL retain its colors, typography, artwork, marketing and promotions. Every existing choice, value and message SHALL remain visible in the same circumstances on each storefront.

#### Scenario: Desktop product groups
- **WHEN** a buyer opens gift selection on desktop
- **THEN** both stores use the same two-column grid, gaps, price alignment and separation between groups
- **AND** a product alone in the final row spans both columns, so Budsie and Selfie sit side by side and Specialty Commission fills the row below its heading
- **AND** each Petsies group still shows four products in two rows

#### Scenario: Mobile actions on both steps
- **WHEN** a buyer uses either storefront on a narrow screen
- **THEN** products stack in reading order and the fixed bar shows the value and Next or Add to Cart with the same sizing rules on both stores
- **AND** the value and action fit without clipping, and the buyer can scroll the regular actions and final page content clear of the bar

#### Scenario: Brand identity and form feedback
- **WHEN** a buyer selects a product, triggers a field error or moves between steps on either storefront
- **THEN** the page retains that store's colors and fonts, with readable prices, labels and messages and visible selection and keyboard focus indicators
- **AND** the hero, card artwork and marketing remain specific to that store, and the seasonal Creativity Kit appears only on Budsies during step one when in season
