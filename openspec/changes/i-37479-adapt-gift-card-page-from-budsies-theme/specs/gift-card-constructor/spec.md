# Spec Delta

## MODIFIED Requirements

### Requirement: Dedicated responsive constructor page

The Budsies and Petsies storefronts SHALL serve a responsive two-step constructor at `/giftcards/` with product metadata, a hero above it and the page's marketing sections below it. Gift selection SHALL precede personalization. Petsies SHALL follow the same selection, destination search, valuation, preview, personalization, delivery, navigation and cart rules, with the Petsies catalog, upgrades, copy and configuration specified below. Budsies product choices, the Creativity Kit promotion and the #37352 release settings apply only to Budsies.

#### Scenario: Open the constructor
- **WHEN** a buyer opens Budsies `/giftcards/`
- **THEN** gift selection precedes personalization between the page's hero and its marketing sections at the existing route
- **AND** title uses product 740's meta title or name and description uses its meta description
- **AND** both steps fit desktop/mobile without horizontal page scrolling

#### Scenario: Open Petsies gift cards
- **WHEN** a buyer opens the Petsies `gift-cards` route directly or through an existing redirect
- **THEN** `/giftcards/` shows Build your gift followed by Personalize & send in place of the old form, with the Petsies `am_gift_card` meta title or name and meta description
- **AND** server output and first hydration show the default selection and reserved preview with unknown value, without customer data, browser time zone or rate requests
- **AND** page-rendered and gift-card product view events fire once in the browser, not again on step changes

## ADDED Requirements

### Requirement: Petsies product and variant selection

Petsies SHALL offer exactly eight mutually exclusive product cards, each with a catalog photo, name, applicable variant, short description and current variant price. A catalog special, including zero, SHALL take precedence over regular price; campaigns, struck prices and illustrative mockup prices SHALL NOT be used. No photo, pet type or further variant selection SHALL be required.

#### Scenario: Product groups and defaults
- **WHEN** the buyer starts a new Petsies gift
- **THEN** the first group shows Forevers 10", Forevers 16", Forevers 24", Golf Head Covers and Huggables, in order
- **AND** “Looking for something different?” groups Pajamas (Short Shirt & Shorts set), Pet Pillows (18") and Pet Photo Blankets (Woven 50" × 60") in that order, before the amount choices
- **AND** Forevers 10", quantity one, United States, “I don't know” for state, upgrade off and the first assigned design are selected

#### Scenario: Price the named variant
- **WHEN** a buyer changes from Forevers 10" to 24" or chooses one of the three fixed alternatives
- **THEN** only the new card is selected and its named variant and current price drive the breakdown and recap, even when the bundle's starting price differs
- **AND** quantity, destination, design, personal and delivery choices are retained

#### Scenario: Incomplete catalog
- **WHEN** the selected product, its variant price or its applicable upgrade data is unavailable after loading
- **THEN** the constructor reports unavailable gift options and prevents proceeding or adding that product without substituting a price
- **AND** another complete product or a valid amount remains usable when the gift card and design are available

### Requirement: Petsies Sneak Peek

The only optional upgrade SHALL be a single Sneak Peek switch for each Forevers size, Golf Head Covers and Huggables. The selection SHALL show the applicable catalog name, image, price and a gift-oriented description of the service. When enabled it SHALL cover every unit, with one aggregate upgrade row and the chosen upgrade identified in the recap.

#### Scenario: Change eligible product
- **WHEN** the buyer enables Sneak Peek on Forevers and switches to Golf Head Covers or Huggables
- **THEN** the switch stays on but the name, description, per-unit charge and saved upgrade follow the newly selected product
- **AND** Forevers describes Sneak Peek + Design Guarantee, Golf describes the finished cover preview and revisions, and Huggables distinguishes the finished plush preview from its included artwork preview

#### Scenario: Switch to a product without upgrades
- **WHEN** the buyer chooses Pajamas, Pet Pillows or Pet Photo Blankets after enabling Sneak Peek
- **THEN** no upgrade control, line, charge or selected upgrade code applies to that product
- **AND** returning to an eligible product restores the switch preference

### Requirement: Petsies gift value and purchase

Petsies SHALL value 1–5 units of one selected variant using its price and enabled upgrade per unit, the cheapest returned shipping for that physical product, quantity and country, and the existing cent-based goods and shipping tax calculation. The USD total SHALL round up to a multiple of $5, leaving exact multiples intact. Both steps, the fixed mobile bar, preview and submitted amount SHALL use that valuation under the existing display-currency rules. Each successful submission SHALL add one virtual Petsies gift card.

#### Scenario: Two upgraded Forevers with a known state
- **GIVEN** a Forevers 16" costs $249, its upgrade costs $89, shipping for two is $18.95 and the selected US state taxes goods at 11.75% and shipping at zero
- **WHEN** the buyer covers two with Sneak Peek
- **THEN** the breakdown shows $498.00 for the products, $178.00 for the upgrade, $98.38 for shipping and taxes, $0.62 rounding and $775.00 value
- **AND** the recap names the state and country and submission sends USD 775 with the 16" product code, quantity 2, one upgrade code and US, without a state field

#### Scenario: Destination and rate availability
- **WHEN** the browser mounts or the buyer changes shipping country
- **THEN** the eight products use Petsies rates for their shipping SKUs and quantities 1–5, reusing pending and loaded results by SKU and country
- **AND** country and optional US state are searchable as at checkout; only a chosen entry changes the estimate and “I don't know” uses the country rates
- **AND** missing, pending, failed or unshippable rates never yield a stale value or allow a product purchase; the preview keeps its value placeholder and the summary shows loading or applicable feedback

#### Scenario: Amount instead of product
- **WHEN** the buyer selects $50, $100, $150 or Other amount
- **THEN** the product is deselected and quantity, destination, shipping, taxes, upgrades and rounding disappear, even if rates failed
- **AND** Other requires whole USD within the Petsies gift card's inclusive open limits; empty, fractional or out-of-range input shows field feedback and blocks advancement and submission
- **AND** a valid amount is submitted exactly as a custom amount without builder choices, even after configuring a product

#### Scenario: Product value above the configured limit
- **WHEN** a calculated value exceeds the Petsies open maximum and Magento rejects the add
- **THEN** the page shows the rejection and retains all inputs without reducing the quantity or amount or navigating to cart

### Requirement: Petsies personalization and delivery

Petsies SHALL offer all assigned Magento designs in their exported order, with full titles, selecting the first by default and honoring the existing `gift-card-preview-rendering` contract. The two steps SHALL share the chosen design, value and personal fields. Delivery choices SHALL reflect Petsies settings and the constructor's scheduling rules.

#### Scenario: Choose a design without cropping
- **WHEN** the buyer browses the design picker on desktop or mobile
- **THEN** each thumbnail shows the complete design in its exported proportions, including wide 580 × 259 cards
- **AND** the selected design has a visible border that follows selection, and keyboard navigation shows a separate focus ring without shifting the layout

#### Scenario: Edit and return
- **WHEN** a buyer selects an assigned design, enters names and a message, then uses Back or Edit
- **THEN** both previews reflect that design's actual dimensions, field positions, personal text and USD value, with placeholders for empty fields and no generated coverage sentence
- **AND** changing the gift and advancing again preserves the design and both steps' inputs, without relying on fixed design IDs, names or counts

#### Scenario: Personal fields and address switch
- **WHEN** the buyer personalizes the gift
- **THEN** both names are required, sender prefill respects typed edits, and the optional message has a 240-character limit and counter
- **AND** only checking “Email it to me instead” replaces Recipient email with Your email; only the visible address is required, validated and used for card delivery

#### Scenario: Send the card
- **WHEN** the buyer chooses delivery and submits from the form or mobile bar
- **THEN** Right after checkout is the default and only choice without valid scheduling settings; otherwise Pick a date and eligible Christmas morning use the configured time, recipient calendar day and required zone
- **AND** both actions use the same validation, first-error navigation and pending lock; success opens the cart and failure keeps the completed form visible with feedback
