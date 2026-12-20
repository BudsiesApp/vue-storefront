# Spec Delta

## MODIFIED Requirements

### Requirement: Catalog-backed product gifts

The constructor SHALL offer Budsie, Selfie and Specialty Commission at catalog special prices when set, otherwise regular prices, including zero specials and excluding campaigns. Product cards and summaries SHALL show only the current price, without struck regular prices. Plush upgrades SHALL remain one switch for both configured upgrades, with catalog images and SKU-backed prices but gift-oriented descriptions. Budsies SHALL start each new gift with no amount or product selected.

#### Scenario: Initial selection and upgrades
- **WHEN** a buyer opens a new Budsies gift card on mobile or desktop
- **THEN** no preset, Other amount, Budsie, Selfie or Specialty Commission is selected
- **AND** the first assigned design is selected, and the preview, summary and mobile bar show an unknown gift card value even after rates arrive
- **AND** quantity, destination, upgrades and product breakdown appear only for a selected product where applicable
- **AND** the first product selection starts with quantity 1, United States and upgrades off
- **AND** Budsie uses `CustomBudsie1_bundle` and upgrades `faux_furs`/`sneak_peek`; Selfie uses `CustomSelfie_bundle` and `sneak_peek`/`recordable_voice`
- **AND** both plushes show only their current catalog price, without struck regular prices when a special applies

#### Scenario: Gift-oriented upgrade information
- **WHEN** a buyer views the selected plush's upgrades
- **THEN** the rows use catalog upgrade images with gift-oriented names and descriptions rather than product-page option descriptions
- **AND** mobile rows show the same names and descriptions as desktop
- **AND** the single switch still includes both configured upgrades at their catalog prices

#### Scenario: Switch plush
- **WHEN** the buyer selects Selfie and enables upgrades, then selects Budsie
- **THEN** the selected plush's two upgrades both contribute per unit; no individual-upgrade selector exists
- **AND** quantity, country, switch state and personal/design/delivery fields remain in the page

#### Scenario: Missing selected product or upgrade price
- **WHEN** a selected plush's required catalog or configured upgrade product/price entry is unavailable after loading
- **THEN** that product gift cannot be valued/submitted and shows catalog failure feedback, not a substitute price
- **AND** an independently valid amount gift is not blocked by that missing product

### Requirement: Optional US recipient state

For Budsie, Selfie and Specialty Commission gifts shipping to the United States, step 1 SHALL offer a labelled state selector. “I don't know” SHALL be selected by default and appear first in the unfiltered list, above all US regions offered at checkout. Buyers SHALL be able to advance without choosing a state. Other countries and amount gifts SHALL hide the selector and ignore the US state.

#### Scenario: New US product gift
- **WHEN** a buyer selects a product for the first time on Budsies and its US estimate is ready
- **THEN** “I don't know” appears first and is selected, the nationwide estimate applies and Next works without touching the selector
- **AND** the choices include DC, territories and all distinct military destinations listed at checkout

#### Scenario: Change country or gift kind
- **WHEN** a buyer selects a US state and switches the country to Canada
- **THEN** the selector disappears and the gift uses Canada's shipping and tax estimate
- **AND** choosing an amount shows neither country nor state and uses only that amount

### Requirement: Destination search follows checkout interaction

The country and US state lists SHALL follow checkout's keyboard navigation, search focus and mobile scrolling behavior. The fields SHALL retain the gift card page's visible labels, underlines, spacing and focus styling, with selected names visible whenever the fields render, including after hydration. The closed state field SHALL expose the same name to assistive technology without appending the code. State SHALL be optional and country required.

#### Scenario: Optional state with a nonempty selection
- **WHEN** a buyer searches for `NY` and chooses New York
- **THEN** the closed state field displays and exposes `New York` as its value, without `NY`, and is not marked required for assistive technology
- **AND** choosing the selected option again cannot leave a blank field; selecting “I don't know” restores the nationwide estimate

#### Scenario: Keyboard selection and dismissal
- **WHEN** the buyer opens either list and types a query
- **THEN** the search input has focus, arrow keys navigate matches and Enter selects the highlighted option
- **AND** Escape dismisses an open list without committing the query

#### Scenario: Mobile selection
- **WHEN** the buyer opens either field on mobile
- **THEN** the search input takes focus as in checkout and the list can scroll while the page behind it is locked
- **AND** tapping a result selects it, closes the list and restores page scrolling

### Requirement: SSR and hydration remain isolated

Server rendering and first hydration SHALL show each storefront's initial selection and an unknown gift card value without rate requests, browser-zone detection or customer-prefilled fields. Budsies SHALL show no selected product or amount. Petsies SHALL retain its default product and rate placeholders. The page SHALL report itself rendered once, after it mounts in the browser.

#### Scenario: Initial render
- **WHEN** the page renders on the server and first hydrates
- **THEN** cached HTML contains no rates/customer data, and hydration causes no browser-global error or mismatch
- **AND** the selected design already has a correctly proportioned preview; browser-dependent defaults and requests start only after hydration
- **AND** the page-rendered event fires once in the browser and not on the server, and changing steps does not fire it again

### Requirement: Mobile fixed bar shares regular actions

Mobile SHALL show a fixed bottom bar with the current value and Next in step 1 or Add to Cart in step 2. Regular buttons SHALL remain at the end of the summary/form. Both paths SHALL share eligibility, validation and in-flight locking. On Budsies, both Next buttons SHALL remain enabled. Without a valid value, either SHALL keep step 1 open and scroll to the amount selector or, for invalid Other amount entries, the custom field. Other blocked actions SHALL scroll to the first error.

#### Scenario: Same action from either location
- **WHEN** the buyer invokes Next or Add to Cart from the bar or regular button
- **THEN** identical validation and behavior occur, with no duplicate add while pending
- **AND** invalid amount/email/date/zone/name scrolls to its first visible field error, and a rates failure on Petsies scrolls to the visible summary error
- **AND** the bar does not cover the page's final controls

#### Scenario: Next before choosing a gift on Budsies
- **WHEN** a buyer clicks the regular Next button or taps the fixed mobile Next button without choosing an amount or product
- **THEN** step 1 stays open and the preset buttons and Other amount come into view without selecting anything

#### Scenario: Next while the current product has no value on Budsies
- **WHEN** a buyer switches from a valid amount to a product and activates Next while its calculation is pending, failed or unavailable
- **THEN** step 1 stays open and the amount selector comes into view
- **AND** the previous value is cleared, the product stays selected and any rate error remains in the summary
- **AND** a later result updates the value for the current choice without advancing automatically

#### Scenario: Next with an invalid custom amount on Budsies
- **WHEN** a buyer selects Other amount and activates Next with a blank, fractional or out-of-range entry
- **THEN** step 1 stays open and the custom field and its validation error come into view

#### Scenario: Personalize and edit a Budsies gift
- **WHEN** a buyer activates Next with a preset, a valid Other amount or a completed product calculation
- **THEN** personalization opens with the value of the current choice
- **AND** returning through the back link or the recap preserves the choice, configuration and value
