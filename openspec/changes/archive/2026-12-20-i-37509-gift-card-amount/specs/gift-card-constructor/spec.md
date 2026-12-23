# Spec Delta

## MODIFIED Requirements

### Requirement: Dedicated responsive constructor page

Budsies and Petsies SHALL serve a responsive two-step constructor at `/giftcards/` with product metadata, a hero above and marketing sections below. Gift selection SHALL precede personalization. Petsies SHALL follow the same constructor rules except for its catalog, upgrades, copy and configuration specified below. The Budsies products, single switch for paired upgrades, Creativity Kit promotion and #37352 release settings apply only to Budsies.

#### Scenario: Open the constructor
- **WHEN** a buyer opens Budsies `/giftcards/`
- **THEN** gift selection precedes personalization between the page's hero and its marketing sections at the existing route
- **AND** title uses product 740's meta title or name and description uses its meta description
- **AND** both steps fit desktop/mobile without horizontal page scrolling

#### Scenario: Open Petsies gift cards
- **WHEN** a buyer opens the Petsies `gift-cards` route directly or through an existing redirect
- **THEN** `/giftcards/` shows Build your gift followed by Personalize & send in place of the old form, with the Petsies `am_gift_card` meta title or name and meta description
- **AND** server output and first hydration show no selected product or amount and reserve the first design's preview with unknown value, without customer data, browser time zone or rate requests
- **AND** page-rendered and gift-card product view events fire once in the browser, not again on step changes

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

On Petsies and Budsies, server rendering and first hydration SHALL show no selected product or amount and an unknown gift card value without rate requests, browser-zone detection or customer-prefilled fields. The page SHALL report itself rendered once, after it mounts in the browser.

#### Scenario: Initial render
- **WHEN** the page renders on the server and first hydrates
- **THEN** cached HTML contains no rates/customer data, and hydration causes no browser-global error or mismatch
- **AND** the selected design already has a correctly proportioned preview; browser-dependent defaults and requests start only after hydration
- **AND** the page-rendered event fires once in the browser and not on the server, and changing steps does not fire it again

### Requirement: Mobile fixed bar shares regular actions

Mobile SHALL show a fixed bottom bar with the current value and Next in step 1 or Add to Cart in step 2. Regular buttons SHALL remain at the end of the summary/form. Both paths SHALL share eligibility, validation and in-flight locking. On Petsies and Budsies, both Next buttons SHALL remain enabled. Without a valid value, either SHALL keep step 1 open and scroll to the amount selector or, for invalid Other amount entries, the custom field. Other blocked actions SHALL scroll to the first error.

#### Scenario: Same action from either location
- **WHEN** the buyer invokes Next or Add to Cart from the bar or regular button
- **THEN** identical validation and behavior occur, with no duplicate add while pending
- **AND** invalid amount/email/date/zone/name scrolls to its first visible field error
- **AND** the bar does not cover the page's final controls

#### Scenario: Next before choosing a gift on either storefront
- **WHEN** a buyer clicks the regular Next button or taps the fixed mobile Next button without choosing an amount or product
- **THEN** step 1 stays open and the preset buttons and Other amount come into view without selecting anything

#### Scenario: Next while the current product has no value on either storefront
- **WHEN** a buyer selects a product, including after a valid amount, and activates Next while its calculation is pending, failed or unavailable
- **THEN** step 1 stays open and the amount selector comes into view
- **AND** any previous value is cleared, the product stays selected and any rate error remains in the summary
- **AND** a later result updates the value for the current choice without advancing automatically

#### Scenario: Next with an invalid custom amount on either storefront
- **WHEN** a buyer selects Other amount and activates Next with a blank, fractional or out-of-range entry
- **THEN** step 1 stays open and the custom field and its validation error come into view

#### Scenario: Personalize and edit a gift on either storefront
- **WHEN** a buyer activates Next with a preset, a valid Other amount or a completed product calculation
- **THEN** personalization opens with the value of the current choice
- **AND** returning through the back link or the recap preserves the choice, configuration and value

### Requirement: Petsies product and variant selection

Petsies SHALL offer exactly eight mutually exclusive product cards, each with a catalog photo, name, applicable variant, short description and current variant price. A catalog special, including zero, SHALL take precedence over regular price; campaigns, struck prices and illustrative mockup prices SHALL NOT be used. No photo, pet type or further variant selection SHALL be required. Petsies SHALL start each new gift with no amount or product selected.

#### Scenario: Product groups and defaults
- **WHEN** the buyer starts a new Petsies gift on mobile or desktop
- **THEN** the first product group shows Forevers 10", Forevers 16", Forevers 24" and Huggables, in order
- **AND** “Looking for something different?” groups Golf Head Covers, Pajamas (Short Shirt & Shorts set), Pet Pillows (18") and Pet Photo Blankets (Woven 50" × 60") in that order
- **AND** no preset, Other amount or product, including Forevers 10", is selected
- **AND** the first assigned design is selected, and the preview, summary and mobile bar show an unknown gift card value even after rates arrive
- **AND** quantity, destination, upgrades and product breakdown appear only for a selected product where applicable
- **AND** the first product selection starts with quantity one, United States, “I don't know” for state and all upgrades off

#### Scenario: Price the named variant
- **WHEN** a buyer changes from Forevers 10" to 24" or chooses one of the three fixed alternatives
- **THEN** only the new card is selected and its named variant and current price drive the breakdown and recap, even when the bundle's starting price differs
- **AND** quantity, destination, design, personal and delivery choices are retained

#### Scenario: Incomplete catalog
- **WHEN** the selected product, its variant price or its applicable upgrade data is unavailable after loading
- **THEN** the constructor reports unavailable gift options and prevents proceeding or adding that product without substituting a price
- **AND** another complete product or a valid amount remains usable when the gift card and design are available

### Requirement: Optional memorial answer for every Petsies gift

Step 1 SHALL start with one optional “Is this gift for someone who has lost a pet?” question above “Already have a budget in mind?” for every product, preset and custom amount. Neither Yes nor No SHALL be preselected. Buyers SHALL be able to skip it or switch between answers without a separate clear control. Both submit actions SHALL send the current answer independently of any builder choices. Answering alone SHALL NOT select a product or amount.

#### Scenario: Answer before choosing a gift
- **WHEN** a buyer answers Yes or No before choosing a gift and activates either Next button
- **THEN** no product or amount is selected, the preview value stays unknown and step 1 scrolls to the amount selector
- **AND** the answer remains selected and the preview follows the existing design order for that answer

#### Scenario: Skip the question
- **WHEN** a buyer proceeds without answering on any path
- **THEN** the buyer can personalize and submit an otherwise valid card with `budsies_gift_card_memorial_answer: "unanswered"`
- **AND** neither option is selected on returning to step 1

#### Scenario: Answer on one path and buy on another
- **WHEN** the buyer answers Yes and changes product, switches amount paths or returns via Back or Edit
- **THEN** the question stays first with Yes selected even on products without keepsakes, and the buyer can switch to No
- **AND** both Back and Edit preserve the current answer, whether Yes or No, and the buyer's gift choice
- **AND** either submit action sends the latest answer as `yes` or `no` even without upgrades
- **AND** presets and valid custom amounts stay exact without upgrades or builder choices whatever the answer
