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
- **AND** server output and first hydration show the default selection and reserved preview with unknown value, without customer data, browser time zone or rate requests
- **AND** page-rendered and gift-card product view events fire once in the browser, not again on step changes

## ADDED Requirements

### Requirement: Petsies product and variant selection

Petsies SHALL offer exactly eight mutually exclusive product cards, each with a catalog photo, name, applicable variant, short description and current variant price. A catalog special, including zero, SHALL take precedence over regular price; campaigns, struck prices and illustrative mockup prices SHALL NOT be used. No photo, pet type or further variant selection SHALL be required.

#### Scenario: Product groups and defaults
- **WHEN** the buyer starts a new Petsies gift
- **THEN** the first product group shows Forevers 10", Forevers 16", Forevers 24" and Huggables, in order
- **AND** “Looking for something different?” groups Golf Head Covers, Pajamas (Short Shirt & Shorts set), Pet Pillows (18") and Pet Photo Blankets (Woven 50" × 60") in that order
- **AND** Forevers 10", quantity one, United States, “I don't know” for state and the first assigned design are selected, with all upgrades off

#### Scenario: Price the named variant
- **WHEN** a buyer changes from Forevers 10" to 24" or chooses one of the three fixed alternatives
- **THEN** only the new card is selected and its named variant and current price drive the breakdown and recap, even when the bundle's starting price differs
- **AND** quantity, destination, design, personal and delivery choices are retained

#### Scenario: Incomplete catalog
- **WHEN** the selected product, its variant price or its applicable upgrade data is unavailable after loading
- **THEN** the constructor reports unavailable gift options and prevents proceeding or adding that product without substituting a price
- **AND** another complete product or a valid amount remains usable when the gift card and design are available

### Requirement: Petsies upgrade selection

Each upgrade SHALL start off with its own switch, name, catalog image, per-unit price and gift-oriented description. Only product and size determine eligibility. For two or more eligible upgrades, “Add most popular” SHALL be checked exactly when all eligible upgrades are on. Turning it on SHALL enable all eligible upgrades without changing hidden preferences. Turning it off SHALL clear every preference, including hidden ones. Individual switches SHALL remain independently usable.

#### Scenario: Eligible upgrades by variant
- **WHEN** a buyer browses the Petsies products
- **THEN** Forevers 16" and 24" offer Sneak Peek + Design Guarantee, Toe Beans and Weighted Plush
- **AND** each upgrade uses its current catalog price and is independent of any memorable option
- **AND** Forevers 10" offers Sneak Peek + Design Guarantee and Weighted Plush, and Huggables offers its own Sneak Peek and Weighted Plush
- **AND** Golf Head Covers shows only its individual Sneak Peek switch, without “Add most popular”

#### Scenario: Adjust the shortcut selection
- **WHEN** the buyer turns on “Add most popular” for Forevers 16" and then turns off Sneak Peek
- **THEN** Toe Beans and Weighted Plush stay on, and the shortcut turns off
- **AND** turning Sneak Peek back on individually turns the shortcut back on
- **AND** turning the shortcut off clears all three
- **AND** selecting Toe Beans alone and then turning the shortcut on selects all three without charging twice

#### Scenario: Change size or product
- **WHEN** the buyer selects all three upgrades on Forevers 24" and switches to Forevers 10" or Huggables
- **THEN** Sneak Peek and Weighted Plush stay selected and the shortcut stays on; Toe Beans is hidden, uncharged and absent from the recap and saved codes
- **AND** Sneak Peek uses the current product's name, description, price and code, including when switching to Golf Head Covers
- **AND** Forevers describes Sneak Peek + Design Guarantee, Golf describes the finished cover preview and revisions, and Huggables distinguishes the finished plush preview from its included artwork preview

#### Scenario: Turning the shortcut off clears hidden preferences
- **GIVEN** the buyer selected all three upgrades on Forevers 24" and switched to Huggables, where Toe Beans is hidden
- **WHEN** the buyer turns off “Add most popular” and returns to Forevers 24"
- **THEN** all three upgrades and the shortcut are off, with no upgrade charge, recap names or saved upgrade codes

#### Scenario: Turning the shortcut on selects only currently eligible upgrades
- **GIVEN** all upgrades are off on a new Forevers 10" gift
- **WHEN** the buyer turns on “Add most popular” and switches to Forevers 16" or 24"
- **THEN** Sneak Peek and Weighted Plush stay on, but Toe Beans and the shortcut are off
- **AND** Toe Beans contributes no charge, recap name or saved code until selected

#### Scenario: An individual edit does not clear other preferences
- **GIVEN** the buyer selected all three upgrades on Forevers 24" and switched to Huggables
- **WHEN** the buyer turns off Weighted Plush individually and returns to Forevers 24"
- **THEN** Sneak Peek and Toe Beans stay selected, while Weighted Plush and the shortcut are off

#### Scenario: Switch to a product without upgrades
- **WHEN** the buyer chooses Pajamas, Pet Pillows, Pet Photo Blankets or an amount after selecting upgrades
- **THEN** no upgrade controls, line, charge or recap names appear; product gifts save an empty upgrade list and amount gifts omit builder choices
- **AND** returning to an eligible product restores the individual preferences, as does returning from personalization

### Requirement: Petsies gift value and purchase

Petsies SHALL value 1–5 units of one variant at its price plus selected eligible upgrades per unit, with the cheapest applicable shipping and existing cent-based taxes. Round USD up to a multiple of $5, keeping exact multiples. Both steps, the fixed mobile bar, preview and submission SHALL use that valuation under existing display-currency rules. Each successful submission SHALL add one virtual Petsies gift card.

#### Scenario: Change the selected upgrades
- **WHEN** a buyer adds or removes an upgrade
- **THEN** taxable goods reflect the selection, with no new rate request or change to the cheapest returned shipping for the physical product, quantity and country
- **AND** one breakdown row shows the combined upgrade cost for all units and disappears when none are selected
- **AND** the recap names each selected eligible upgrade and product gifts save exactly their codes, once each in display order

#### Scenario: Two upgraded Forevers with a known state
- **GIVEN** a Forevers 16" costs $249, Sneak Peek costs $89, shipping for two is $18.95 and the selected US state taxes goods at 11.75% and shipping at zero
- **WHEN** the buyer covers two with Sneak Peek alone
- **THEN** the breakdown shows $498.00 for the products, $178.00 for Sneak Peek, $18.95 shipping, $79.43 estimated taxes and $775.00 value
- **AND** the recap names the state and country and submission sends USD 775 with the 16" product code, quantity 2, one upgrade code and US, without a state field

#### Scenario: Two Forevers with a partial selection
- **GIVEN** two Forevers 16" at $249 each, Toe Beans at $10, Weighted Plush at $25, $18.95 shipping and zero tax
- **WHEN** the buyer selects all eligible upgrades and removes Sneak Peek
- **THEN** the breakdown shows one $70.00 aggregate upgrade row and the recap names only Toe Beans and Weighted Plush as upgrades
- **AND** the $586.95 subtotal yields a $590 gift value and submission sends USD 590 with `upgrade_codes: ["toe_beans", "weighted_plushies"]`
- **AND** choosing those two individually in reverse order gives the same value and saved choices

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
