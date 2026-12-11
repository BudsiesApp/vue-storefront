## MODIFIED Requirements

### Requirement: Dedicated responsive constructor page

The Budsies storefront SHALL serve a responsive two-step constructor at `/giftcards/` with product metadata, a hero above it and the page's marketing sections below it. Gift selection SHALL precede personalization. Petsies `/giftcards/` SHALL remain unchanged.

#### Scenario: Open the constructor
- **WHEN** a buyer opens Budsies `/giftcards/`
- **THEN** gift selection precedes personalization between the page's hero and its marketing sections at the existing route
- **AND** title uses product 740's meta title or name and description uses its meta description
- **AND** both steps fit desktop/mobile without horizontal page scrolling

### Requirement: Catalog-backed product gifts

The constructor SHALL offer Budsie, Selfie and Specialty Commission at catalog special prices when set, otherwise regular prices, including zero specials and excluding campaigns. Product cards and summaries SHALL show only the current price, without struck regular prices. Plush upgrades SHALL remain one switch for both configured upgrades, with catalog images and SKU-backed prices but gift-oriented descriptions.

#### Scenario: Initial selection and upgrades
- **WHEN** a new constructor opens
- **THEN** Budsie, quantity 1, United States, upgrades off and the first assigned design are selected
- **AND** Budsie uses `CustomBudsie1_bundle` and upgrades `faux_furs`/`sneak_peek`; Selfie uses `CustomSelfie_bundle` and `sneak_peek`/`recordable_voice`
- **AND** both plushes show only their current catalog price, without struck regular prices when a special applies

#### Scenario: Gift-oriented upgrade information
- **WHEN** a buyer views the selected plush's upgrades
- **THEN** the rows use catalog upgrade images with gift-oriented names and descriptions rather than product-page option descriptions
- **AND** mobile rows show names without descriptions
- **AND** the single switch still includes both configured upgrades at their catalog prices

#### Scenario: Switch plush
- **WHEN** the buyer selects Selfie and enables upgrades, then selects Budsie
- **THEN** the selected plush's two upgrades both contribute per unit; no individual-upgrade selector exists
- **AND** quantity, country, switch state and personal/design/delivery fields remain in the page

#### Scenario: Missing selected product or upgrade price
- **WHEN** a selected plush's required catalog or configured upgrade product/price entry is unavailable after loading
- **THEN** that product gift cannot be valued/submitted and shows catalog failure feedback, not a substitute price
- **AND** an independently valid amount gift is not blocked by that missing product

### Requirement: Specialty Commission selection

Cover a Specialty Commission SHALL be a catalog-priced selection link under Other ways to give, not a third product card. It SHALL select `specialtyCommission_bundle` with normal quantity/country/shipping/tax calculation and no upgrades or upgrade cost. The summary SHALL name it with its price and one short description line. Selecting Budsie or Selfie SHALL switch back.

#### Scenario: Commission after upgraded plush
- **WHEN** the buyer selects commission after enabling plush upgrades
- **THEN** commission uses its current catalog price, the current quantity/country and commission shipping SKU `specialtyCommission`
- **AND** upgrades are hidden, add zero and are not required to purchase; the summary has one brief description line
- **AND** returning to a plush restores its previous upgrades preference
- **AND** while commission is selected its link looks selected and neither plush card does; the link price updates from the catalog rather than a fixed label

### Requirement: Assigned designs and two-step live preview

The constructor SHALL offer all designs assigned to product 740 in Magento's order and titles, first selected by default and retained across gift kinds. Both previews SHALL follow the selected template's rendering contract, live USD value and personal-field placeholders. The design picker SHALL use named thumbnails without a fixed design-count limit. Selected-product catalog failure MAY hide the step 1 summary/preview.

#### Scenario: Placeholder becomes personal text
- **WHEN** either step's preview is rendered before personalization
- **THEN** its preview shows placeholders for empty recipient, message and sender fields
- **AND** editing/clearing a field in step 2 immediately replaces/restores only its placeholder in either step
- **AND** returning to step 1 retains the text; placeholders are never submitted as personal text

#### Scenario: New design IDs and safe text
- **WHEN** product 740 lists unfamiliar design IDs and the buyer edits a name/message or changes design/value
- **THEN** exactly those designs are offered without an ID allowlist and preview updates at the indexed positions/styles and exported rendering profile
- **AND** buyer markup-like input remains inert text
- **AND** the picker preserves the complete assigned list and Magento titles/order

#### Scenario: Complete Admin titles
- **WHEN** an assigned design has a long Admin title
- **THEN** its full title is shown, wrapping within the picker as needed rather than shortening, renaming or truncating it
- **AND** a later Admin title change is reflected once the updated catalog data reaches the page, without a frontend release

### Requirement: Amount gifts hide product configuration

While an amount is active, quantity, shipping country and upgrades controls SHALL be hidden. Product-configuration, shipping, tax, upgrades and rounding rows/notes SHALL be absent from step 1, its country hint, step 2 recap and mobile bar. The amount explanation SHALL describe general use of the balance without a product-coverage promise. Only the chosen amount SHALL determine the gift value, independently of rates.

#### Scenario: Amount with failed or pending rates
- **WHEN** an amount is selected while product shipping rates are pending, failed or unavailable
- **THEN** its value is shown and valid Next/Add to Cart do not wait for those rates
- **AND** no shipping/tax/upgrades/rounding labels, hints, notes or stale product summary appear in either step or the mobile bar
- **AND** the step 1 explanation describes general use of the balance rather than product coverage or calculation wording

### Requirement: Step-one preview follows the gift summary heading

For any gift kind, the step 1 summary SHALL be one block ordered Your gift heading, card preview instead of a product photo, applicable breakdown, value and Next. It SHALL show no product photo or preview captions. The block SHALL occupy the desktop right panel or follow options on mobile. The summary and Next action SHALL remain reachable on short screens.

#### Scenario: Desktop summary placement
- **WHEN** the buyer views a rendered step 1 summary on desktop with a plush, commission or amount selected
- **THEN** one right-hand summary box contains Your gift heading, the card preview replacing the product photo, then the existing breakdown, value and Next in that order
- **AND** the preview is neither above the heading nor beneath the left-hand options form

#### Scenario: Mobile summary placement
- **WHEN** the buyer views a rendered step 1 summary on mobile
- **THEN** the options are followed by one summary box ordered Your gift heading, card preview replacing the product photo, applicable breakdown, value and Next
- **AND** there is no separate preview block between the options and summary

#### Scenario: No step-one product photo or preview captions
- **WHEN** a plush, commission or amount summary is rendered on step 1
- **THEN** it shows the selected gift card design, no summary product photo, no separate product-image block, and no “Card Preview”, email-preview/delivery caption or “Updates as you choose.” line
- **AND** changing the product does not introduce a sidebar product photo; the card preview continues using the selected design, live value and personal-field placeholders/text
- **AND** step 2 identifies the live card preview and design picker separately from the editable gift recap

#### Scenario: Amount gift retains its name and value
- **WHEN** a fixed or Other amount is selected on step 1 after the summary photo is replaced
- **THEN** the summary still names the gift card and shows the chosen value once below the preview and outside the card artwork, before Next
- **AND** the preview's printed balance is not the only representation of the amount; no product photo or product-configuration rows are introduced

#### Scenario: Selected product catalog failure
- **WHEN** the selected product's catalog data has failed to load
- **THEN** the step 1 summary and its preview may be hidden while existing catalog failure feedback remains visible and the product cannot be bought
- **AND** choosing an amount or available product restores both; no separate preview is required in the failed state

### Requirement: Step-one Creativity Kit link

Step 1 SHALL be followed by a Creativity Kit promotion with the live kit image and a link to `/gift-box/`, only from October 25 through the end of December 15 each year in `America/New_York`, evaluated on page load. It SHALL be hidden outside that window and throughout step 2, without a manually maintained season year.

#### Scenario: Change steps
- **WHEN** the buyer advances from step 1 to step 2 and returns during the promotion window
- **THEN** the kit block is hidden in step 2 and shown again after step 1 with the same destination

#### Scenario: Eastern seasonal boundaries
- **WHEN** a page is opened at `2026-10-25T03:59:59Z`, `2026-10-25T04:00:00Z`, `2026-12-16T04:59:59Z` or `2026-12-16T05:00:00Z`
- **THEN** the step 1 kit block is respectively hidden, shown, shown or hidden
- **AND** the same local-date rule applies in later years regardless of the buyer's browser time zone

### Requirement: Conditional card email destination

Email it to me instead SHALL hide/unrequire recipient email and show/require valid Your email. Otherwise Your email SHALL be hidden and valid recipient email required. Only the active address SHALL receive the card. Names, message, design and delivery SHALL stay as entered; order confirmation SHALL keep today's order-email behavior. Revealing Your email SHALL NOT immediately show a required error; it SHALL appear only after blur or Add to Cart.

#### Scenario: Email to buyer
- **WHEN** the buyer checks Email it to me, enters a valid Your email and submits
- **THEN** the card's Amasty recipient email is the buyer-entered address, without requiring the hidden recipient email
- **AND** recipient name/message/design/schedule are unchanged

#### Scenario: Toggle back and invalid active address
- **WHEN** the buyer unchecks Email it to me
- **THEN** the remembered recipient email returns and Your email is hidden, unrequired and unused
- **AND** missing/invalid active email shows field feedback and blocks addition, while a hidden invalid email does not

#### Scenario: Newly revealed buyer email remains untouched
- **WHEN** the buyer checks Email it to me and an empty Your email field appears
- **THEN** no required error is shown merely because the checkbox was ticked
- **AND** leaving that field empty and moving focus away reveals its required error
- **AND** entering a valid address clears the error without changing the existing email-destination behavior

#### Scenario: Add to Cart validates an untouched buyer email
- **WHEN** Your email is visible and empty and the buyer presses regular or fixed mobile Add to Cart without first leaving that field
- **THEN** the required error appears, the existing first-error navigation applies and no card is added
- **AND** delaying the displayed error does not weaken the required-email rule

### Requirement: SSR and hydration remain isolated

Server rendering/first hydration SHALL show default choices and rate placeholders without rates requests, browser-zone detection or customer-prefilled fields. The page SHALL report itself rendered once, after it mounts in the browser.

#### Scenario: Initial render
- **WHEN** the page renders on the server and first hydrates
- **THEN** cached HTML contains no rates/customer data, and hydration causes no browser-global error or mismatch
- **AND** the selected design already has a correctly proportioned preview; browser-dependent defaults and requests start only after hydration
- **AND** the page-rendered event fires once in the browser and not on the server, and changing steps does not fire it again

## REMOVED Requirements

### Requirement: Gift card constructor identity and content blocks

**Reason**: The page no longer loads the Storyblok blocks `gift_cards_page_top` and `gift_cards_page_bottom`; its marketing sections are rendered by the page (#37353), until #37452 moves them back to Storyblok.

**Migration**: Replaced by "Gift card constructor identity", which keeps the route and identity, and by the `gift-card-page-presentation` requirement "Marketing sections are rendered by the page".

## ADDED Requirements

### Requirement: Gift card constructor identity

The page SHALL identify as the gift card constructor, distinct from the reserved separate product. Its route SHALL remain `/giftcards/`, named `gift-cards`, with unchanged product metadata and purchase behavior. It SHALL NOT load the Storyblok blocks `gift_cards_page_top` and `gift_cards_page_bottom`.

#### Scenario: Renamed page retains its public route
- **WHEN** a buyer opens the `gift-cards` route at `/giftcards/`
- **THEN** it shows the gift card constructor without changing the route, product metadata or purchase behavior

#### Scenario: Page content needs no CMS story
- **WHEN** the constructor renders on the server or in the browser
- **THEN** it requests neither `blocks/gift_cards_page_top` nor `blocks/gift_cards_page_bottom`, and the release needs no Storyblok content step for this page

### Requirement: Recipient-aware guidance

The delivery heading, time-zone label/help and balance explanation SHALL use the entered recipient name and update when it changes. Empty names SHALL use neutral wording instead of an example person's name. This guidance SHALL NOT alter the name stored in the form or submitted to the cart.

#### Scenario: Recipient name entered then cleared
- **WHEN** the buyer enters a recipient name and later clears it
- **THEN** the delivery and balance guidance first refers to that recipient and then returns to neutral wording
- **AND** the form and cart retain the buyer's literal input rather than text derived for the guidance

### Requirement: Message examples are hints only

An empty message field SHALL show a gift-specific example appropriate to drawing-based gifts, photo-based gifts or amount gifts. Example text SHALL remain a field hint, not personal input or the card preview's empty-message placeholder.

#### Scenario: Change gift kind with an empty message
- **WHEN** the buyer changes between Budsie or commission, Selfie and an amount gift while the message is empty
- **THEN** the message hint changes to the corresponding gift context
- **AND** the preview retains its empty-message placeholder and submission retains an empty message

### Requirement: Delivery choices describe the configured service

Delivery choices SHALL use radio controls and show Magento's configured time in the Christmas-morning label when that choice is available. The page SHALL NOT promise a printable PDF. Time zones SHALL retain Magento's labels, with a mobile detected-zone annotation for the browser-matched zone, without clipping the label or preventing selection.

#### Scenario: Configured delivery time
- **WHEN** Christmas morning is available with a configured delivery time
- **THEN** its label shows December 25 and that time in 12-hour lowercase form, omitting zero minutes
- **AND** times `07:00`, `07:30`, `13:30` and `00:00` display as `7am`, `7:30am`, `1:30pm` and `12am`
- **AND** the labels do not change delivery eligibility, validation or the submitted schedule

#### Scenario: Long detected time-zone label on mobile
- **WHEN** the browser-matched Magento time-zone label wraps on mobile
- **THEN** the complete label and detected annotation remain readable and clear of the dropdown arrow
- **AND** another selected zone is not marked as browser-detected, and the dropdown remains operable
