# Spec Delta

## Purpose

Let Budsies customers configure a gift card whose balance covers selected Budsies or Selfies, their optional upgrades and standard shipping, and personalize its design and delivery without changing the existing gift card page.

## ADDED Requirements

### Requirement: Dedicated responsive constructor page

The Budsies storefront SHALL serve the constructor at `/giftcards/` (route `gift-cards`, the existing Gift Cards menu target), replacing the old gift card form; there SHALL be no separate `/gift-a-budsie/` route. Like the old form, the page SHALL take its title and meta description from product 740's `meta_title` (falling back to its name) and `meta_description`. The page SHALL render its own Storyblok-managed top and bottom content around a code-owned two-step constructor. Its desktop and mobile texts, section order, step 1 summary and step 2 mini summary SHALL follow the [interim mockup](https://magento.budsies.magento2.st.budsies.com/gift-a-budsie.html), with these agreed exceptions: no sender email field; the purchase-confirmation line specified below instead of the receipt/print hint; Magento's time-zone list and labels; the supported-country list without “Other country”; no mobile sticky bar; no mockup notes; and Amasty designs instead of drawn cards. Colors and typography SHALL use the theme's variables and established components as on other pages, not copy the mockup's palette or fonts. Prices SHALL render like the theme's option price cards, using `SfPrice` with the theme's `--price-*` variables and `--c-accent`.

#### Scenario: Open the constructor directly
- **WHEN** a buyer opens `/giftcards/` on Budsies
- **THEN** the page shows Storyblok content above and below the constructor, with gift selection followed by card personalization
- **AND** `/gift-a-budsie/` is not a route

#### Scenario: Use a narrow viewport
- **WHEN** the buyer uses the constructor on mobile
- **THEN** both steps, summaries, preview, fields and actions fit the viewport and remain usable without horizontal page scrolling
- **AND** no mobile sticky value/action bar is shown

#### Scenario: Step 1 summary for one plush
- **WHEN** the buyer selects one Budsie with upgrades off
- **THEN** “Your Gift” shows a Budsie row with its catalog price and a struck regular price when a special price applies, with no quantity prefix or per-unit line
- **AND** no upgrade rows are shown; the “Standard shipping” row shows the shipping amount and destination line “To {country}”, followed by the “Gift Card Value” total
- **AND** the note reads “A {value} balance covers this Budsie & shipping at today’s prices.” with the value emphasized

#### Scenario: Step 1 summary for multiple upgraded plushies
- **WHEN** the buyer selects two Budsies with both upgrades
- **THEN** the plush row is “2 × Budsie” with a “{unit price} each” line, the two-plush catalog total and the struck two-plush regular total when a special price applies
- **AND** each enabled upgrade has its own “2 × {upgrade name}” row, “{price} each” line and two-unit total
- **AND** “Standard shipping” shows its amount and destination line “2 plushies, to {country}”, followed by the “Gift Card Value” total
- **AND** the note reads “A {value} balance covers these 2 Budsies, their upgrades & shipping at today’s prices.” with the value emphasized
- **AND** the note uses the selected plush's singular/plural name and quantity, includes “, its upgrades” for one upgraded plush or “, their upgrades” for multiple upgraded plushies, and omits that phrase when upgrades are off

#### Scenario: Step 2 mini summary and Edit
- **WHEN** the buyer proceeds to step 2
- **THEN** “Your Gift” shows the gift title “Budsie gift card” or “Selfie gift card” for one plush, or “Gift card for {n} Budsies” or “Gift card for {n} Selfies” for multiple plushies
- **AND** “Upgrades” shows enabled upgrade names joined by “, ” with “, on each” when quantity is greater than one, or “No upgrades” when disabled; “Ships to” shows the country and “Gift card value” shows the balance
- **AND** “Edit” returns to step 1 with both steps' choices retained, and step 2 has no separate Back button

#### Scenario: Shipping line below the country
- **WHEN** the buyer selects a shipping country and quantity
- **THEN** the line below the country shows the shipping amount with “Standard shipping to the United States” for US or “Standard international shipping to {country}” for another supported country at quantity 1
- **AND** at quantity greater than one it inserts “ for {n} plushies” before “ to ”, for example “Standard shipping for 2 plushies to the United States” or “Standard international shipping for 2 plushies to Canada”

#### Scenario: Message placeholder follows plush and quantity
- **WHEN** the buyer views the optional message field
- **THEN** one Budsie uses “Merry Christmas! Pick your favorite drawing and Budsies will turn it into a plush just for you.” and one Selfie uses “Merry Christmas! Pick a favorite photo and Budsies will turn it into a doll just for you.” as the placeholder
- **AND** multiple Budsies use “Merry Christmas! Pick your favorite drawings and Budsies will turn them into plushies just for you.” and multiple Selfies use “Merry Christmas! Pick your favorite photos and Budsies will turn them into dolls just for you.”

#### Scenario: Preview delivery label follows recipient email
- **WHEN** the buyer enters a recipient email
- **THEN** the preview side label changes from “What they’ll see in their email” to “Arrives Dec 25 at {email}” for Christmas Morning or “Sends now to {email}” for Send Now
- **AND** changing the email or delivery choice updates the label, and clearing the email restores the initial label

### Requirement: Catalog-backed gift selection

Step 1 SHALL offer Budsie (`CustomBudsie1_bundle`) and Selfie (`CustomSelfie_bundle`), quantity 1–5, a recipient shipping country and one upgrades switch that starts off. Budsie upgrades SHALL be `faux_furs` and `sneak_peek`; Selfie upgrades SHALL be `sneak_peek` and `recordable_voice`. Upgrade names, descriptions, images and prices SHALL come from the selected plush's catalog configuration and referenced catalog products. Each plush option SHALL show its catalog price and a struck-through regular price when a special price is set.

#### Scenario: Initial selection
- **WHEN** the buyer opens a new constructor instance
- **THEN** Budsie, quantity 1, United States and upgrades off are selected
- **AND** both plush options show their catalog prices

#### Scenario: Switch plush and enable upgrades
- **WHEN** the buyer chooses Selfie and enables upgrades
- **THEN** the two Selfie upgrade entries show their catalog content and prices and both contribute to each plush's covered value
- **AND** switching to Budsie replaces them with the two Budsie upgrades

#### Scenario: Quantity boundaries
- **WHEN** the buyer uses the quantity controls
- **THEN** the quantity stays between 1 and 5 inclusive
- **AND** no quantity is disabled because of product 740's open-amount maximum

### Requirement: Standard shipping to exactly the supported countries

The country selector SHALL contain exactly the Budsies Table Rates shippable countries, currently 149, with no generic Other country entry. The shipping amount SHALL match the standard Table Rates amount for the selected plush, quantity and country. The initial rates and country list SHALL be maintained together behind one replaceable data source; upgrades SHALL NOT change shipping because they are virtual and have zero weight.

#### Scenario: Select a destination
- **WHEN** the buyer opens the country selector and chooses Canada
- **THEN** the selector contains every supported country and no unsupported country
- **AND** shipping uses the international rate for the chosen plush and quantity

#### Scenario: Shipping updates with quantity
- **WHEN** the buyer changes from one to two Budsies shipped to the United States
- **THEN** standard shipping changes from USD 15.95 to USD 22.90
- **AND** enabling or disabling upgrades does not change those shipping amounts

### Requirement: Exact catalog-based card valuation

The card balance SHALL equal quantity multiplied by the plush catalog unit price plus all enabled upgrade catalog unit prices, plus standard shipping for that quantity and country. A set catalog special price SHALL take precedence over the regular price, including a special price of zero. Promotion campaign prices SHALL NOT affect any constructor price or its balance. The constructor SHALL preserve USD cents, display selection prices, summaries, totals and action amounts in the visitor's active currency using storefront conversion/formatting, show the card preview balance in USD to match the email, and send the unconverted USD balance to the cart. It SHALL show a live itemized summary for plushies, enabled upgrades, shipping and total, without enforcing product 740's open-amount maximum.

#### Scenario: Two upgraded Budsies to the United States
- **WHEN** the selected catalog prices are Budsie USD 139.00, Faux Fur Fabrics USD 15.00 and Sneak Peek + Design Guarantee USD 69.00, with quantity 2 and US shipping
- **THEN** the balance is USD 468.90: 2 × (139.00 + 15.00 + 69.00) + 22.90

#### Scenario: Selfie to Canada preserves cents
- **WHEN** the Selfie catalog price is USD 129.95, quantity is 1, upgrades are off and the destination is Canada
- **THEN** the balance is USD 145.90: 129.95 + 15.95

#### Scenario: Upgraded Selfie to the United States
- **WHEN** the Selfie catalog price is USD 129.95, upgrade prices total USD 86.00, quantity is 1 and the destination is the United States
- **THEN** the balance is USD 222.90: 129.95 + 86.00 + 6.95

#### Scenario: Updated indexed price and active campaign
- **WHEN** a catalog price changes in Magento and is reindexed while a visitor has a promotion campaign discount
- **THEN** a fresh constructor load uses the new catalog price rather than the campaign price

#### Scenario: Configured upgrade product is unavailable
- **WHEN** a configured SKU-backed upgrade product or its catalog-price entry is unavailable after catalog loading
- **THEN** valuation and submission remain unavailable with failure feedback instead of using an embedded option price as the upgrade product price

#### Scenario: Display currency differs from USD
- **WHEN** the active storefront currency changes
- **THEN** selection prices, summaries, totals and action amounts use that currency's exchange rate and formatting
- **AND** the preview still shows the USD balance matching the email, and the USD amount submitted to the cart does not change

#### Scenario: Balance exceeds the old open-amount maximum
- **WHEN** a valid quantity up to 5 produces a balance above product 740's indexed maximum
- **THEN** the constructor still permits the configuration and submission without capping or reducing the balance

### Requirement: Assigned Amasty designs and live template preview

Step 2 SHALL offer every Amasty design that product 740 lists for the store view, the same for both plushes, with the first one selected by default. The storefront SHALL NOT filter designs by image ID, so replacing the store view's template assignments in Magento changes the offered designs without a storefront change. The preview SHALL use the selected template's background, registered dimensions, field geometry and exported field styles rather than the mockup's drawn cards or the old preview's hard-coded layout. It SHALL update recipient name, sender name, USD balance, message, generated coverage text and a nonredeemable code placeholder as inputs change. Text supplied by the buyer SHALL render as text, not executable markup.

#### Scenario: Only new templates assigned
- **WHEN** product 740 lists only template IDs the storefront has never seen for the store view
- **THEN** step 2 offers exactly those designs with the first selected, and the constructor stays usable

#### Scenario: Switch plush with a selected design
- **WHEN** the buyer changes the selected plush
- **THEN** the same assigned designs are offered and the selected design is retained

#### Scenario: Personalize the preview
- **WHEN** the buyer edits names or message, changes the balance or chooses another design
- **THEN** the preview immediately reflects the current values at the selected template's field positions, sizes and styles

#### Scenario: Missing new indexed fields before backend delivery
- **WHEN** existing indexed templates lack the new style export or coverage field
- **THEN** the preview still renders the available image and existing positioned fields without an exception
- **AND** it uses readable default styling for unstyled fields and keeps coverage text visible outside the template until its template field exists

### Requirement: Recipient validation and optional message

The form SHALL require recipient name, valid recipient email and sender name, and SHALL offer an optional message limited to 240 characters with a remaining-character counter. It SHALL contain no sender email field and SHALL say “We'll send a purchase confirmation to your order email.” The sender name SHALL use the same client-side persisted-full-name prefill behavior as the old gift card form, including updates on session initialization, login and logout.

#### Scenario: Invalid submission
- **WHEN** the buyer submits with a blank required name or a missing/invalid recipient email
- **THEN** errors appear at the affected fields and no cart addition occurs

#### Scenario: Message length limit
- **WHEN** the buyer types or pastes a message
- **THEN** at most 240 characters are retained and the remaining count reflects the retained text

#### Scenario: Logged-in sender
- **WHEN** a logged-in customer opens the page after client session initialization
- **THEN** the sender name is prefilled from the customer's available name and remains editable
- **AND** later session, login or logout events replace it with the current persisted full name, empty after logout

### Requirement: Christmas or immediate delivery

Step 2 SHALL use the allowed zones and delivery time from the [settings contract](../../design.md#6-keep-scheduling-settings-and-confirmed-names-at-the-gift-card-boundary). When zones exist, it SHALL default to Christmas Morning and offer Send Now, displaying zones in Magento's order with Magento's labels. Christmas Morning SHALL read “{Weekday}, December 25 at {time}”, using the weekday of December 25 of the current season and Magento's configured delivery time formatted as 12-hour en-US time, for example “Friday, December 25 at 7:00 AM”, with “We’ll email it to them first thing, their time.” Send Now SHALL read “Arrives in minutes” with “We’ll email it right away as a printable PDF.” When there are no zones, including before #37352 supplies the setting, Christmas Morning SHALL NOT be offered and Send Now SHALL be the only and selected delivery choice. This prevents Amasty rejecting or mishandling a scheduled date when no allowed zone is configured.

Server rendering and first hydration SHALL leave the time-zone select empty with the placeholder “Select their time zone”. After mount, the initial zone SHALL be the browser zone if listed by exact match or equivalent alias; otherwise the select SHALL remain empty with that placeholder. When Christmas Morning is chosen, a time zone SHALL be required: submitting an empty choice SHALL show an error at the field and block Add to Cart, like the required name fields. A silent guess can schedule the card for the wrong local hour, and the first zone in Magento's order is meaningless as a default.

Country changes SHALL NOT change the time zone. The scheduled payload SHALL carry the current season's December 25, selected zone and scheduling indicator according to the serialization contract in design Decision 6. Send Now SHALL carry no delivery date or active scheduling/time-zone fields. Magento SHALL own the send moment and actual email delivery.

#### Scenario: Schedule for Christmas
- **WHEN** the buyer chooses Christmas Morning in December 2026 and selects a time zone
- **THEN** the cart payload carries the date serialized by design Decision 6 and that allowed Magento zone with scheduling enabled
- **AND** no storefront-calculated delivery hour or UTC instant replaces the requested calendar date

#### Scenario: Configured delivery hour and option order
- **WHEN** the current season is 2026 and Magento supplies delivery time 07:00 and an ordered list of labeled zones
- **THEN** Christmas Morning is selected by default and shows “Friday, December 25 at 7:00 AM” with “We’ll email it to them first thing, their time.”
- **AND** Send Now shows “Arrives in minutes” with “We’ll email it right away as a printable PDF.”
- **AND** the selector preserves the returned order and labels

#### Scenario: No allowed zones
- **WHEN** the gift-card setting is absent or its zone list is empty
- **THEN** only Send Now is offered and selected, with no scheduled date or zone submitted
- **AND** no Christmas Morning control or time-zone selector is shown

#### Scenario: Empty server and hydration selection
- **WHEN** the page renders on the server and first hydrates with a nonempty zone list
- **THEN** both render the empty time-zone select with the placeholder “Select their time zone”, without browser detection

#### Scenario: Exact browser zone
- **WHEN** the browser zone exactly matches a listed ID after mount
- **THEN** that ID is selected

#### Scenario: Browser time-zone alias
- **WHEN** the browser reports Asia/Calcutta after mount while Magento lists Asia/Kolkata
- **THEN** the initial selection represents the buyer's same zone using the accepted Magento ID

#### Scenario: Unmatched or absent browser zone
- **WHEN** the browser provides no zone or no equivalent listed zone after mount
- **THEN** the time-zone select remains empty with the placeholder “Select their time zone”

#### Scenario: Required scheduled time zone
- **WHEN** the buyer submits Christmas Morning with an empty time-zone select
- **THEN** an error appears at the time-zone field and no cart addition occurs

#### Scenario: Immediate delivery after scheduling
- **WHEN** the buyer switches from Christmas Morning to Send Now
- **THEN** no delivery date, stale scheduled time zone or enabled scheduling indicator is submitted
- **AND** switching back can restore the in-page time-zone choice

#### Scenario: Country changes independently
- **WHEN** the buyer changes the shipping country after accepting or editing the time zone
- **THEN** that time-zone choice remains unchanged

### Requirement: Persistent in-page choices and generated coverage text

The page SHALL retain both steps' choices while moving forwards and backwards in the same page instance. Step 2 SHALL show a summary of the gift selection and a way back. The storefront SHALL generate one coverage sentence from the selected quantity, singular/plural plush name, enabled upgrade names and destination, and SHALL show the same sentence on the page, in the template when supported and in the cart payload. With upgrades, quantity 1 SHALL use “ with ” without a comma and multiple plushies SHALL use “, each with”; disabled upgrades SHALL be omitted and the sentence SHALL end with a period. No persistence across reloads or later visits is required.

#### Scenario: Go back and return
- **WHEN** the buyer completes personal fields, goes back to change the gift and returns to step 2
- **THEN** personal fields and delivery choices remain, and the summary, balance and coverage text reflect the updated gift
- **AND** the selected design is retained

#### Scenario: Coverage wording
- **WHEN** the selection is two Budsies with both upgrades shipped to the United States
- **THEN** the generated text is “Covers two Budsies, each with Faux Fur Fabrics and Sneak Peek + Design Guarantee, plus shipping to the United States.”

#### Scenario: Coverage wording for one upgraded plush
- **WHEN** the selection is one Budsie with both upgrades shipped to the United States
- **THEN** the generated text is “Covers one Budsie with Faux Fur Fabrics and Sneak Peek + Design Guarantee, plus shipping to the United States.” with no comma before “with”

### Requirement: One gift card is added through the existing cart flow

Valid submission SHALL add one virtual Amasty gift card for product 740 (`am_gift_card`), regardless of the covered plush quantity. Its options SHALL carry the cents-accurate USD custom amount, selected design, names, recipient email, message, delivery selection and the generated coverage sentence as one text field through the confirmed contract in design Decision 6. Successful addition SHALL navigate to the existing cart route. A rejected addition SHALL leave the buyer on the constructor with their inputs and a visible failure. Cart and checkout gift card presentation SHALL remain unchanged.

#### Scenario: Submit a gift covering multiple plushies
- **WHEN** the buyer validly submits the USD 468.90 two-Budsie configuration
- **THEN** one gift card with cart quantity 1 and custom amount 468.90 is added with all personalization and coverage options
- **AND** the buyer is navigated to the cart

#### Scenario: Backend contract is not yet available
- **WHEN** the backend rejects the new delivery or coverage option
- **THEN** the constructor displays the existing cart failure feedback and keeps the inputs available

#### Scenario: Cart rejects the card locally
- **WHEN** `cart/addItem` resolves with an error notification because local validation or the stock check rejected the card
- **THEN** the constructor shows that notification, does not navigate to the cart and keeps the buyer's inputs

### Requirement: Delivery and coverage participate in stable cart identity

Two gift cards that differ only by delivery mode or coverage sentence SHALL be separate cart lines. Equivalent local and Magento-returned representations SHALL have the same identity, including numeric/string amounts with insignificant trailing zeros. A nonempty delivery date or enabled scheduling flag SHALL identify a scheduled card; its date value SHALL NOT participate in identity because this constructor schedules only December 25 of the current season. Scheduled identity SHALL use the scheduled marker only; the delivery time zone SHALL NOT participate in identity, so two cards that differ only by time zone merge into one line (an accepted, practically impossible case), and identity does not depend on how Magento returns the zone. A card with neither a nonempty date nor an enabled flag SHALL have immediate-delivery identity regardless of an unused zone. Missing/empty coverage SHALL be equivalent to no coverage. Existing nonscheduled gift cards without coverage SHALL retain their existing merge behavior. Successful cart synchronization SHALL neither merge distinct gift cards nor split an unchanged gift card because of the returned date format.

#### Scenario: Delivery-only or coverage-only difference
- **WHEN** two otherwise identical cards differ only in delivery mode or coverage text
- **THEN** they are retained as two lines before and after a successful Magento cart sync

#### Scenario: Returned scheduled card retains its identity
- **WHEN** Magento returns a scheduled card with matching coverage and existing identity fields, a nonempty delivery-date string in any format, any or no time-zone value and no scheduling flag
- **THEN** it matches the original local card and remains one line without parsing or hashing the date value

#### Scenario: Equivalent cents amounts
- **WHEN** a local card's USD amount is the number 468.9 and Magento returns the same amount as `"468.90"` or `"468.9000"`
- **THEN** both amount representations have the same identity and the card remains one line

#### Scenario: Add the same card again
- **WHEN** the buyer adds a card identical to an existing cart line and the cart updates that line's quantity
- **THEN** the update sends the new quantity without resubmitting the gift card options Magento returned for the line, so Magento keeps the stored card (including a custom amount, delivery and coverage) and accepts the update

#### Scenario: Ordinary existing gift cards
- **WHEN** existing cards have no schedule or coverage and otherwise identical existing options
- **THEN** they merge and synchronize as before
