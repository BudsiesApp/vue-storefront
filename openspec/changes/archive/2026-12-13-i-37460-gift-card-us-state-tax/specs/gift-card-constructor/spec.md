# Spec Delta

## ADDED Requirements

### Requirement: Optional US recipient state

For Budsie, Selfie and Specialty Commission gifts shipping to the United States, step 1 SHALL offer a labelled state selector. “I don't know” SHALL be selected by default and appear first in the unfiltered list, above all US regions offered at checkout. Buyers SHALL be able to advance without choosing a state. Other countries and amount gifts SHALL hide the selector and ignore the US state.

#### Scenario: New US product gift
- **WHEN** a buyer opens the constructor and the default gift is ready
- **THEN** “I don't know” appears first and is selected, the nationwide estimate applies and Next works without touching the selector
- **AND** the choices include DC, territories and all distinct military destinations listed at checkout

#### Scenario: Change country or gift kind
- **WHEN** a buyer selects a US state and switches the country to Canada
- **THEN** the selector disappears and the gift uses Canada's shipping and tax estimate
- **AND** choosing an amount shows neither country nor state and uses only that amount

### Requirement: Searchable shipping country and US state

Both step 1 destination fields SHALL reuse checkout's searchable single-choice control and retain the gift card page's styling and existing options. Typing SHALL filter locally by case-insensitive partial name, and the US state field SHALL also match two-letter region codes regardless of case. Only choosing a listed option SHALL change the destination. Search SHALL NOT change checkout behavior.

#### Scenario: Search by part of a name
- **WHEN** a buyer types `nAd` in the country field
- **THEN** Canada appears among the matches and the United States does not
- **AND** choosing Canada applies the normal country change and hides the US state field
- **WHEN** the buyer selects the United States and types `yOr` in the state field
- **THEN** New York appears among the matches and selecting it applies its regional estimate

#### Scenario: Search by abbreviation without collapsing regions
- **WHEN** the buyer types `ny` in the state field
- **THEN** New York is selectable by its full name with the same estimate as a name search
- **AND** searching for `AE` offers each matching military destination separately
- **AND** clearing the search restores the full list with “I don't know” first

#### Scenario: Search text is not a destination
- **WHEN** the buyer types unmatched text in either field and dismisses the list without choosing an option
- **THEN** the previous selection and gift value remain, no option is added and no rate request is sent for the search text

### Requirement: Destination search follows checkout interaction

The country and US state lists SHALL follow checkout's keyboard navigation, search focus and mobile scrolling behavior. The fields SHALL retain the gift card page's visible labels, underlines, spacing and focus styling, with the selected names visible on initial render and after hydration. The closed state field SHALL expose the same name to assistive technology without appending the code. State SHALL be optional and country required.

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

### Requirement: State selection refines product value

A chosen US region SHALL supply both tax rates for the existing cent-based calculation, including enabled upgrades in goods. Shipping prices SHALL still depend on SKU, quantity and country. The shipping hint, Shipping & taxes, rounding, gift value, mobile bar, preview and submitted USD amount SHALL reflect the same valuation. Selecting “I don't know” SHALL restore the top-level US estimate.

#### Scenario: Change states and restore the nationwide estimate
- **GIVEN** goods cost $139, shipping costs $15.95 and the US rates are both 11.75%
- **WHEN** the buyer selects California at 11.75% on goods and 0% on shipping
- **THEN** Shipping & taxes is $32.29 and the card is $175
- **WHEN** the buyer selects Georgia at 9% on both
- **THEN** Shipping & taxes is $29.90 and the card is $170
- **WHEN** the buyer selects “I don't know”
- **THEN** Shipping & taxes is $34.16 and the card is $175

#### Scenario: Explicit zero and nationwide estimates are both valid
- **WHEN** the same gift is valued for a region where Magento returns two zero rates
- **THEN** Shipping & taxes is $15.95 and the card is $155
- **AND** selecting a collecting region with no applicable rates uses Magento's nationwide pair instead, yielding $175

#### Scenario: Change the selected product
- **WHEN** the buyer switches between Budsie, Selfie with upgrades and Specialty Commission with a US state selected
- **THEN** the selected state applies to each product's own rates and current goods and shipping totals
- **AND** adding the gift submits the rounded amount and existing builder choices including country, without a region field

## MODIFIED Requirements

### Requirement: Browser-loaded shipping and country tax rates

The storefront SHALL request browser-only GET `/api/ext/budsies/shipping-and-tax-rates` for product SKU, country and quantities 1–5. The pass-through SHALL preserve Magento's `goods_tax_rate`, `shipping_tax_rate`, `region_tax_rates`, `shipping_rates` and errors without added validation/cache. Product and state changes SHALL reuse already requested rates.

#### Scenario: Mount and country change
- **WHEN** the page mounts or country changes
- **THEN** Budsie, Selfie and commission rates use `simpleBudsie`, `simpleSelfie`, `specialtyCommission`, with `minQty=1` and `maxQty=5`
- **AND** pending/loaded results for that SKU and country are reused; quantity, product, state, upgrades and currency changes send no additional requests

#### Scenario: Invalid response
- **WHEN** tax rates are missing, negative or nonnumeric, any quantity 1–5 is missing, or a method price is nonnumeric
- **THEN** that request fails rather than becoming free shipping or zero tax
- **AND** a valid empty methods list means unshippable at that quantity, not a malformed request

#### Scenario: Select a state before rates arrive
- **WHEN** the buyer chooses a US state while the product's rates are pending
- **THEN** placeholders remain until the response arrives and the selected checkout region ID determines the pair from `region_tax_rates`
- **AND** no rates or collection lists are hard-coded in the storefront

### Requirement: Editable recap and retained in-page choices

Step 2 SHALL recap a plush with quantity/upgrades, commission with quantity, or amount, together with the value. For a selected US state the recap SHALL show its name with the country. Both desktop and mobile SHALL show the gift card value in its own row above the balance explanation, without repeating the value in that explanation. The recap and a top back link SHALL both return to step 1 without losing either step's inputs. No cross-reload persistence SHALL be required.

#### Scenario: Edit any gift kind
- **WHEN** the buyer uses either back path after filling personal fields
- **THEN** product/amount selection, quantity/country/state/upgrades, personal fields, design, email destination and delivery state remain available
- **AND** the recap/value update to the current kind without stale product configuration on amount cards

#### Scenario: Edit a known state
- **WHEN** a buyer advances with Puerto Rico selected and returns to step 1
- **THEN** step 2 shows Puerto Rico with the United States and step 1 retains that selection and value
- **AND** after changing to “I don't know” the recap shows neither a state nor the option text
