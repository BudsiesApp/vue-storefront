# Spec Delta

## ADDED Requirements

### Requirement: Shared responsive layout across storefronts

Petsies and Budsies SHALL use one responsive layout for both constructor steps, including product and price spacing, section dividers, the mobile fixed bar and its button width. Design thumbnails SHALL preserve the proportions of the artwork on both storefronts. Each storefront SHALL retain its colors, typography, artwork, marketing and promotions. Every existing choice, value and message SHALL remain visible in the same circumstances on each storefront.

#### Scenario: Desktop product groups
- **WHEN** a buyer opens gift selection on desktop
- **THEN** both stores use the same two-column grid, gaps, price alignment and separation between groups
- **AND** a product alone in the final row spans both columns, so Budsie and Selfie sit side by side and Specialty Commission fills the row below its heading
- **AND** each Petsies group still shows four products in two rows

#### Scenario: Mobile actions on both steps
- **WHEN** a buyer uses either storefront on a narrow screen
- **THEN** products stack in reading order and the fixed bar shows the value and Next or Add to Cart with the same sizing rules on both stores
- **AND** the value and action fit without clipping, and the buyer can scroll the regular actions and final page content clear of the bar

#### Scenario: Proportional design thumbnails
- **WHEN** a buyer opens the design picker on either storefront
- **THEN** each thumbnail shows the full design without cropping or stretching
- **AND** the picker requests 256 × 171 for a 580 × 387 design and 256 × 114 for a 580 × 259 design, reusing any matching preload

#### Scenario: Brand identity and form feedback
- **WHEN** a buyer selects a product, triggers a field error or moves between steps on either storefront
- **THEN** the page retains that store's colors and fonts, with readable prices, labels and messages and visible selection and keyboard focus indicators
- **AND** the hero, card artwork and marketing remain specific to that store, and the seasonal Creativity Kit appears only on Budsies during step one when in season

## MODIFIED Requirements

### Requirement: Constructor controls stay compact and steady

The message field SHALL grow with its text from three rows. Opening the country or time-zone list SHALL move the page no further than needed to show the list. A control's selected state SHALL change only its colours, not its size or position. Selected outlines and focus rings SHALL stay clear of neighbouring text, and the focus ring of a product card or design thumbnail SHALL show only for keyboard focus. Mobile step 1 sections SHALL be spaced further apart than elements within a section.

#### Scenario: Message grows and shrinks
- **WHEN** the buyer types a message longer than three rows and then shortens it
- **THEN** the field shows the whole message without an inner scrollbar, then returns to three rows

#### Scenario: First open of a long list
- **WHEN** the buyer opens the shipping-country or time-zone list for the first time
- **THEN** the page moves no further than needed to show the list, and the list scrolls to the selected option

#### Scenario: Selecting the commission
- **WHEN** the buyer switches between Specialty Commission and another Budsies product
- **THEN** the Specialty Commission card gains or loses its selected border while keeping its full row, size and position
- **AND** the amount buttons above the product choices stay in place
- **AND** neither the selected border nor the keyboard focus ring overlaps the heading above the card

#### Scenario: Selected product card or design
- **WHEN** the buyer clicks a product card in step 1 or a design thumbnail in step 2
- **THEN** it shows only its selected border, with no focus ring
- **AND** when the buyer reaches it with the keyboard, the focus ring shows around it

#### Scenario: Mobile step 1 sections
- **WHEN** a mobile buyer views step 1 with a plush gift selected
- **THEN** the gap from the quantity help text to the shipping-country label is larger than the gap from the quantity stepper to its help text

### Requirement: Petsies responsive constructor layout

Petsies SHALL use the shared constructor layout and standard form controls in Petsies colors and fonts. Both viewport layouts SHALL use the same wording, including headings, explanations, product and upgrade descriptions, delivery guidance and marketing copy. Only plush products SHALL be described as plush in controls, hints, summaries and recaps. The page SHALL retain the existing contrast, focus, error placement and mobile action bar behavior.

#### Scenario: Browse the eight choices
- **WHEN** a buyer views step one on desktop
- **THEN** each group displays its four radio cards in two columns, and the secondary group has its own full-width heading
- **AND** the right panel shows Your gift, the selected card preview, applicable breakdown, value and Next, reachable even on short screens

#### Scenario: Compare and adjust upgrade prices
- **WHEN** a buyer views eligible upgrades on desktop or mobile
- **THEN** “Make it extra special (optional)” explains “We’ll add the cost to your gift card. Your friend gets to choose the upgrades when they order.”
- **AND** the rounded white panel separates rows with fine rules. Each row shows the thumbnail on the left, the name without an “Add” prefix above its description, and the price before a right-aligned switch. Prices move below the copy on mobile and indicate the per-unit cost for multiple units.
- **AND** when two or more upgrades are eligible, a pale blue header shows “Add our most popular upgrades”, the selected count below the title, the full set price per plush and a right-aligned switch. The count includes only eligible upgrades (e.g. “1 of 3 selected”). The panel has no subtotal footer.
- **AND** clicking anywhere on a row or header toggles its switch. Every switch has a label, a visible keyboard focus indicator and supports Space.
- **AND** long names and prices remain readable without clipping or horizontal scrolling

#### Scenario: Full set price per plush
- **GIVEN** eligible upgrades cost $89, $10 and $25 per plush in USD
- **WHEN** the buyer views “Add our most popular upgrades” with none, some or all selected, including at quantity two
- **THEN** the shortcut shows “Full set: $124.00 per plush” in USD, without a plus sign or suggestion of a charge on top of individual upgrades
- **AND** the figure uses all eligible upgrades for the current variant in the display currency, regardless of quantity or selection; only selected upgrades enter the breakdown

#### Scenario: Narrow screen
- **WHEN** a buyer uses either step on a phone
- **THEN** the cards stack in reading order, the step-one summary follows the controls and long names, variant descriptions and design titles wrap without clipping or horizontal page scrolling
- **AND** the step-two preview link moves to the existing preview, and the regular actions and final page content remain reachable above the fixed bar
