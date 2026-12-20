# gift-card-constructor Specification

## Purpose

Let Petsies and Budsies buyers choose an amount or calculate a gift card value from a product, upgrades, shipping and taxes, then personalize the card and send it to the recipient or themselves.

## Requirements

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

### Requirement: Specialty Commission selection

Specialty Commission SHALL use the same selectable product card as Budsie and Selfie, with a catalog image, short description and current price. Specialty Commission SHALL select `specialtyCommission_bundle` with normal quantity/country/shipping/tax calculation and no upgrades or upgrade cost. The summary SHALL name it with its price and one short description line. Selecting Budsie or Selfie SHALL switch back.

#### Scenario: Find Specialty Commission on Budsies
- **WHEN** a buyer opens gift selection on Budsies
- **THEN** the separate amount section precedes the product choices, with a note below the amounts explaining that the gift card works on anything at budsies.com
- **AND** Specialty Commission fills its own row below Budsie and Selfie as the option for more detailed designs

#### Scenario: Commission after upgraded plush
- **WHEN** the buyer selects commission after enabling plush upgrades
- **THEN** commission uses its current catalog price, the current quantity/country and commission shipping SKU `specialtyCommission`
- **AND** upgrades are hidden, add zero and are not required to purchase; the summary has one brief description line
- **AND** returning to a plush restores its previous upgrades preference
- **AND** only the commission card looks selected and its price updates from the catalog

### Requirement: Silent quantity boundary

Product gift quantity SHALL remain 1–5. Incrementing at 5 SHALL leave it at 5 without a message. The indexed gift-card open maximum SHALL NOT disable product choices or clamp the calculated product value.

#### Scenario: Upper bound
- **WHEN** quantity is 5 and the buyer presses +
- **THEN** quantity stays 5 with no limit message
- **AND** decreasing quantity remains possible down to 1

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

### Requirement: Amount gifts hide product configuration

While an amount is active, quantity, shipping country and upgrades controls SHALL be hidden. Product-configuration, shipping, tax, upgrades and rounding rows/notes SHALL be absent from step 1, its country hint, step 2 recap and mobile bar. The amount explanation SHALL describe general use of the balance without a product-coverage promise. Only the chosen amount SHALL determine the gift value, independently of rates.

#### Scenario: Amount with failed or pending rates
- **WHEN** an amount is selected while product shipping rates are pending, failed or unavailable
- **THEN** its value is shown and valid Next/Add to Cart do not wait for those rates
- **AND** no shipping/tax/upgrades/rounding labels, hints, notes or stale product summary appear in either step or the mobile bar
- **AND** the step 1 explanation describes general use of the balance rather than product coverage or calculation wording

### Requirement: Cent-based product valuation rounded to five dollars

Product value SHALL be quantity × (catalog product price + enabled upgrade prices) + shipping + tax, calculated in USD cents. Tax SHALL be goods × maximum goods rate + shipping × maximum shipping rate, summed then rounded up to one cent. The result SHALL be rounded up to the next $5; exact multiples SHALL stay unchanged.

#### Scenario: V5 Budsie example
- **WHEN** one Budsie is $139.00, upgrades are off, shipping is $15.95, goods tax is 10% and shipping tax is 0%
- **THEN** tax is $13.90, Shipping & taxes is $29.85, subtotal is $168.85, rounding difference is $1.15 and value is $170.00

#### Scenario: Fractional catalog price is retained
- **WHEN** one Selfie costs $129.95 with no upgrades, shipping $15.95 and zero tax
- **THEN** subtotal is $145.90 and value is $150.00, not a sum of whole-dollar-rounded components

#### Scenario: Quantity and aggregate upgrades
- **WHEN** two Budsies cost $139.00 each with $15.00 and $69.00 upgrades, shipping $22.90 and zero tax
- **THEN** goods are $446.00, aggregate upgrades are $168.00, subtotal is $468.90, rounding is $1.10 and value is $470.00

#### Scenario: Exact cent tax boundary
- **WHEN** goods are $993.00, shipping is $7.00 and both tax rates are 1.1%
- **THEN** tax is exactly $11.00, subtotal $1,011.00 and value $1,015.00, without floating-point overcharge

#### Scenario: Fractional cent and four-decimal rate
- **WHEN** goods are $1.00, shipping is zero and goods tax is 1.2345%
- **THEN** tax rounds up once to $0.02 and the $1.02 subtotal rounds to $5.00

#### Scenario: Exact multiple
- **WHEN** goods, shipping and cent-rounded tax sum to $170.00
- **THEN** value stays $170.00 and rounding difference is zero

### Requirement: Product summary combines shipping and taxes

Step 1 SHALL list product, aggregate Popular upgrades for all plush units when enabled, one Shipping & taxes row, a positive-only Rounded up to the nearest $5 difference and Gift Card Value. No separate Tax row SHALL exist. The country hint SHALL show combined shipping/tax for the selected quantity.

#### Scenario: Upgrades and rounding visible
- **WHEN** a ready two-Budsie gift has both upgrades and a positive rounding difference
- **THEN** one Popular upgrades row covers both units and both upgrades, before Shipping & taxes
- **AND** the rounding row shows only the difference and the value includes it

#### Scenario: Zero tax and zero rounding
- **WHEN** tax and rounding are zero
- **THEN** the combined Shipping & taxes row still shows shipping, no Tax row exists and the rounding row is hidden

### Requirement: Constructor currency display retains cents

Constructor prices SHALL display two decimal places. Non-USD units/rows SHALL use normal storefront conversion without upward rounding; the final value SHALL convert the USD value directly. Minor-unit gaps in converted row/per-unit sums SHALL remain accepted. Preview and cart input SHALL keep USD; global cart/checkout formatting SHALL remain unchanged.

#### Scenario: Currency conversion
- **WHEN** the $170.00 V5 example is displayed at EUR rate 0.86
- **THEN** the product is €119.54, Shipping & taxes €25.67, rounding €0.99 and value €146.20
- **AND** preview and cart input remain USD 170.00

#### Scenario: Accepted converted rounding gap
- **WHEN** the same gift is displayed at EUR rate 0.8502
- **THEN** rows show €118.18, €25.38 and €0.98 (sum €144.54), but directly converted value is €144.53
- **AND** the one-cent difference from the row sum is accepted without changing the value or rows

### Requirement: Standard shipping to supported countries

Products SHALL use the existing 149-country Table Rates list and cheapest returned shipping method for the physical selection, quantity and country, without a generic Other country or static rate fallback. Only an active Petsies Weighted Plush upgrade SHALL change the shipping request. Goods and shipping taxability/maxima SHALL come independently from Magento.

#### Scenario: Quantity and country changes
- **WHEN** the buyer chooses Canada and changes quantity
- **THEN** shipping uses Canada's returned cheapest method at that quantity
- **AND** changing Budsies upgrades, Sneak Peek or Toe Beans alone does not send a rate request or change shipping

#### Scenario: Physical bundle at checkout
- **WHEN** a buyer covers one or more Forevers or Huggables with Weighted Plush
- **THEN** shipping matches the cheapest standard pre-tax shipping at checkout for the same physical bundle, size, upgrades, quantity and destination without promotions or other items
- **AND** removing Weighted Plush restores the corresponding base shipping estimate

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

### Requirement: Browser-loaded shipping and country tax rates

The storefront SHALL request browser-only GET `/api/ext/budsies/shipping-and-tax-rates` for the base shipping SKU, country and quantities 1–5, including `upgradeSku=weighted_plushies` only for combined estimates. The pass-through SHALL preserve Magento's `goods_tax_rate`, `shipping_tax_rate`, `region_tax_rates`, `shipping_rates` and errors without added validation/cache. Reuse pending and loaded rates by base SKU, country and optional upgrade SKU.

#### Scenario: Mount and country change
- **WHEN** the page mounts or country changes
- **THEN** Budsie, Selfie and commission rates use `simpleBudsie`, `simpleSelfie`, `specialtyCommission`, with `minQty=1` and `maxQty=5`
- **AND** pending/loaded results for those products and country are reused; quantity, product, state, upgrades and currency changes on Budsies send no additional requests

#### Scenario: Switch between weighted and base shipping
- **WHEN** the buyer selects Weighted Plush individually or through “Add our most popular upgrades”
- **THEN** the constructor requests combined rates on demand for the current shipping SKU and country and uses the selected quantity's price
- **AND** changing the product or country uses its own matching rates, while quantity, state and currency changes require no further requests
- **AND** switching Weighted Plush off, clearing the shortcut or choosing an ineligible product uses that product's base rates, even if a weighted response arrives later
- **AND** selecting an amount uses neither estimate and reselecting a weighted combination reuses its pending or loaded entry

#### Scenario: Combined rates unavailable
- **WHEN** the combined estimate is pending, fails or has no methods at the selected quantity but base rates are ready
- **THEN** the product and selected upgrade amounts remain visible, the gift value is unavailable and product advancement and submission are blocked with the existing loading or failure feedback
- **AND** switching Weighted Plush off restores the ready base estimate without waiting for combined rates

#### Scenario: Invalid response
- **WHEN** tax rates are missing, negative or nonnumeric, any quantity 1–5 is missing, or a method price is nonnumeric
- **THEN** that request fails rather than becoming free shipping or zero tax
- **AND** a valid empty methods list means unshippable at that quantity, not a malformed request

#### Scenario: Select a state before rates arrive
- **WHEN** the buyer chooses a US state while the product's rates are pending
- **THEN** placeholders remain until the response arrives and the selected checkout region ID determines the pair from `region_tax_rates`
- **AND** no rates or collection lists are hard-coded in the storefront

### Requirement: Product rates availability is distinct from catalog readiness

Product gifts SHALL retain product/aggregate upgrade rows during rates loading/failure. Loading SHALL show combined-rate/value placeholders. Failed or unavailable rates SHALL show current localized feedback and block product advancement/addition. Catalog failure feedback SHALL NOT flash on country changes. There SHALL be no new retry control or automatic retry.

#### Scenario: Unshippable quantity
- **WHEN** a valid rate response has no method for the selected product/quantity
- **THEN** the summary shows “Sorry, we currently don't ship to {country}.”, hides the rounding difference and blocks the product action
- **AND** selecting another available product/quantity or a valid amount can proceed

#### Scenario: Failure and country revisit
- **WHEN** a rate request fails
- **THEN** the summary shows “Shipping rates couldn't be loaded. Please try again.” without fallback rates
- **AND** revisiting that country retries failed entries, while late responses for other keys never replace the selected country's value

### Requirement: SSR and hydration remain isolated

On Petsies and Budsies, server rendering and first hydration SHALL show no selected product or amount and an unknown gift card value without rate requests, browser-zone detection or customer-prefilled fields. The page SHALL report itself rendered once, after it mounts in the browser.

#### Scenario: Initial render
- **WHEN** the page renders on the server and first hydrates
- **THEN** cached HTML contains no rates/customer data, and hydration causes no browser-global error or mismatch
- **AND** the selected design already has a correctly proportioned preview; browser-dependent defaults and requests start only after hydration
- **AND** the page-rendered event fires once in the browser and not on the server, and changing steps does not fire it again

### Requirement: Assigned designs and two-step live preview

The picker SHALL show all product 740 designs as named thumbnails without a count limit, in Magento order except for Petsies after Yes. The default SHALL be the first design in picker order. Changing gift kinds alone SHALL preserve the selection. Both previews SHALL use the selected template's rendering contract, live USD value and personal-field placeholders. Selected-product catalog failure MAY hide the step 1 summary/preview.

#### Scenario: Placeholder becomes personal text
- **WHEN** either step's preview is rendered before personalization
- **THEN** its preview shows placeholders for empty recipient, message and sender fields
- **AND** editing/clearing a field in step 2 immediately replaces/restores only its placeholder in either step
- **AND** returning to step 1 retains the text; placeholders are never submitted as personal text

#### Scenario: New design IDs and safe text
- **WHEN** product 740 lists unfamiliar design IDs and the buyer edits a name/message or changes design/value
- **THEN** exactly those designs are offered without an ID allowlist and preview updates at the indexed positions/styles and exported rendering profile
- **AND** buyer markup-like input remains inert text
- **AND** the picker preserves the complete assigned list and Magento titles, in Magento order unless Petsies prioritizes memorial designs

#### Scenario: Complete Admin titles
- **WHEN** an assigned design has a long Admin title
- **THEN** its full title is shown, wrapping within the picker as needed rather than shortening, renaming or truncating it
- **AND** a later Admin title change is reflected once the updated catalog data reaches the page, without a frontend release

### Requirement: Step-one preview does not require a known value

When a selected design is available, the step 1 preview SHALL render even during SSR/first hydration, rates loading/failure, an unshippable selection or empty/invalid Other amount. An unknown value SHALL show a placeholder in the card's value field, not zero or a stale amount. Only selected-product catalog failure MAY hide the preview with the summary. Missing/invalid value SHALL still block advancement and submission.

#### Scenario: Rates do not hide the card
- **WHEN** the selected design is available and product rates are loading, have failed or have no method for the selected country/quantity
- **THEN** the step 1 summary retains its card preview with a value placeholder and the appropriate loading/error feedback
- **AND** no prior configuration's value is printed and the product action remains blocked until valid

#### Scenario: Empty or invalid Other amount
- **WHEN** the buyer selects Other amount and leaves it empty or enters a fractional/out-of-range value
- **THEN** the selected card design stays visible with a value placeholder, without product configuration wording
- **AND** existing amount validation blocks Next/add; entering a valid amount updates the same preview's value

### Requirement: First-render preview reserves its responsive size

The step 1 preview SHALL occupy its final responsive width-to-height proportions from the first render, including SSR/hydration. Before measurement it MAY show only the selected background, without a cropped or oversized card. Revealing the full preview SHALL NOT change its height or move following summary content.

#### Scenario: Server and first browser render before measurement
- **WHEN** a selected 580 × 387 template is rendered into a 320 px preview width before browser measurement
- **THEN** the preview occupies about 213.52 px of height, not 387 px, and the selected background fills it without cropping

#### Scenario: Measurement reveals the full card without resizing
- **WHEN** the preview first measures its container width
- **THEN** the full card appears without changing the reserved space or moving anything below it
- **AND** unknown balance still uses its placeholder, independently of rates readiness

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

### Requirement: No generated coverage sentence

The constructor SHALL NOT show generated coverage text under the preview, inside the template or elsewhere, nor send `am_giftcard_covers`. Product builder choices SHALL still be sent as structured data.

#### Scenario: Old template coverage element
- **WHEN** the selected template has a `covers` element or lacks one
- **THEN** no generated sentence or outside-template fallback appears
- **AND** product submission still carries builder choices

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

### Requirement: Personal fields preserve existing limits and prefill

Recipient/sender names SHALL remain required and editable. The optional message SHALL retain its 240-character limit and counter. Sender prefill SHALL appear only in the browser and follow the current customer session while the field is empty or still holds the prefilled name; a non-empty sender name the buyer typed or edited SHALL NOT be replaced by session start, login or logout, even when it equals the account name. Buyer-email prefill MAY be added.

#### Scenario: Names and message
- **WHEN** a required name is empty or a message is typed/pasted beyond the limit
- **THEN** blank names block addition at their fields and the message retains at most 240 characters with the existing counter

#### Scenario: Session changes
- **WHEN** client session initializes, logs in or logs out and the sender field is empty or still holds the prefilled name
- **THEN** sender name updates to the current customer's full name, empty after logout
- **AND** if optional Your email prefill exists, it remains editable/client-only and is cleared on logout

#### Scenario: Typed sender name survives session changes
- **WHEN** a guest types a sender name before the client session finishes initializing, or a logged-in buyer edits the prefilled name, and a session start, login or logout follows
- **THEN** the field and both card previews keep the buyer's name
- **AND** a guest's typed name that equals the account name is still kept after logging in and out

### Requirement: Immediate or scheduled delivery selection

Delivery SHALL default to Right after checkout. Valid delivery settings SHALL additionally offer Pick a date and Christmas morning when its cutoff permits. Time zone SHALL appear and be required only for scheduled choices, defaulting after mount to an offered browser zone/equivalent alias or remaining empty. Missing settings/valid time/zones SHALL mean immediate delivery only.

#### Scenario: Default and zone visibility
- **WHEN** the page opens with configured delivery time and zones
- **THEN** Right after checkout is selected with no time-zone field
- **AND** choosing Christmas or Pick a date shows zones in Magento order and uses the detected matching browser zone, or an empty required selection if unmatched
- **AND** country and email destination changes do not alter the selected zone or delivery

#### Scenario: No scheduling settings
- **WHEN** settings are absent, delivery time missing/invalid or allowed zones empty
- **THEN** immediate delivery is the only choice and no scheduled date/zone is submitted

### Requirement: Pick a date validates the chosen calendar day

Pick a date SHALL require a real date from today onward in the selected time zone and use Magento's configured delivery time. Missing/invalid/past date or missing zone SHALL show field errors and block Add to Cart. Magento SHALL own the actual send instant.

#### Scenario: Chosen date and timezone today
- **WHEN** the buyer chooses a valid future day, or today as observed in the selected zone
- **THEN** submission sends that `YYYY-MM-DD`, `is_date_delivery: 1` and the accepted zone, not a UTC conversion

#### Scenario: Invalid scheduling input
- **WHEN** date mode has no date, an impossible/past date or no selected zone
- **THEN** submission shows the corresponding field error, scrolls to the first error and adds nothing
- **AND** a page kept open across midnight revalidates the date on submission

### Requirement: Christmas morning is limited to the two-month local window

On load, Christmas morning SHALL be offered only while at least one offered zone is in its local [October 25 00:00, December 25 delivery time) window of the same year. Label/payload SHALL use the December 25 ending that window, never a passed one. Outside the window, valid scheduling settings SHALL offer immediate delivery (default) and Pick a date only. No fixed season year, live timer or automatic mode change SHALL be required.

#### Scenario: Before the earliest October 25 start
- **WHEN** the offered zones are America/Los_Angeles and America/New_York and the page loads at `2026-10-25T03:59:00Z`, before October 25 midnight in either
- **THEN** Christmas morning is hidden, immediate delivery is selected and Pick a date remains available

#### Scenario: October 25 begins in the earliest offered zone
- **WHEN** the same page loads at `2026-10-25T04:00:00Z`, October 25 midnight in New York while Los Angeles is still October 24
- **THEN** Christmas morning is offered regardless of browser zone or option order
- **AND** choosing it uses December 25, 2026 consistently in the label and payload, the end of the open window

#### Scenario: Latest zone rather than browser zone
- **WHEN** the page mounts after December 25 at the delivery time in one offered zone but before it in another
- **THEN** Christmas remains offered regardless of the browser zone or option order
- **AND** a page mounted at or after the final offered zone's cutoff does not offer Christmas

#### Scenario: December 25 final cutoff is exclusive
- **WHEN** the offered zones are America/Los_Angeles and America/New_York with delivery time 07:00
- **THEN** a page loaded at `2026-12-25T14:59:00Z` still offers Christmas because Los Angeles is at 06:59
- **AND** at `2026-12-25T15:00:00Z` it no longer offers Christmas; immediate delivery and Pick a date remain

#### Scenario: December 31 with mixed offered years
- **WHEN** the offered zones include America/Los_Angeles and America/New_York and the page loads at `2027-01-01T05:00:00Z` (December 31, 2026 in Los Angeles; January 1, 2027 in New York)
- **THEN** Christmas remains hidden and no `2026-12-25` Christmas request can be sent
- **AND** a browser's own year cannot change that result or make label and payload disagree

#### Scenario: January 1 in every offered zone
- **WHEN** the same offered zones are both in 2027 on a fresh page load, for example `2027-01-01T08:01:00Z`
- **THEN** Christmas morning remains hidden; immediate delivery is selected and Pick a date remains available
- **AND** the buyer may explicitly choose the valid date `2027-12-25` in date mode, but no Christmas-morning request is submitted

#### Scenario: Previously selected Christmas has passed
- **WHEN** a buyer submits a Christmas choice from a tab opened before that season's latest-zone cutoff, but submits after it
- **THEN** delivery validation feedback blocks the add without sending a past Christmas date or silently changing it to next Christmas
- **AND** a tab kept until New Year or a later year's window cannot send or relabel its old Christmas choice

#### Scenario: Clean immediate payload
- **WHEN** the buyer switches from either scheduled choice to immediate delivery
- **THEN** the payload contains no stale delivery date, time zone or enabled scheduling flag
- **AND** switching back can restore the in-page date/zone choices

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

### Requirement: Mobile preview link

Mobile step 2 SHALL provide See your card preview, scrolling to the existing card preview without resetting inputs or changing steps.

#### Scenario: Jump to preview
- **WHEN** the mobile buyer activates See your card preview
- **THEN** the current preview scrolls into view and form data remains unchanged

### Requirement: One gift card through existing cart flow

Valid submission SHALL add one virtual product 740 gift card regardless of covered product quantity. Product gifts SHALL send the calculated USD custom value and sibling builder choices. Presets and Other SHALL both send their selected value as an open custom amount and omit builder choices. Successful add SHALL navigate to cart; failures SHALL remain visible with inputs retained.

#### Scenario: Product builder choices
- **WHEN** two upgraded Budsies in the zero-tax $470.00 example are submitted
- **THEN** cart quantity is 1, custom amount 470 and choices are `CustomBudsie1_bundle`, quantity 2, `["faux_furs","sneak_peek"]`, `US`
- **AND** commission instead sends `specialtyCommission_bundle`, its quantity/country and `upgrade_codes: []`

#### Scenario: Amount without remembered choices
- **WHEN** a preset or Other amount is submitted after a product was configured
- **THEN** that amount is the card value, no builder-choices attribute is sent and rates are not awaited
- **AND** both use `am_giftcard_amount: 0` and `am_giftcard_amount_custom` equal to the selected USD amount, regardless of Magento's preset list
- **AND** selected design, names, active email, message and delivery use the existing Amasty fields

#### Scenario: Cart rejection
- **WHEN** the add is rejected by the backend or local cart
- **THEN** the failure is shown, inputs remain and no cart navigation occurs

### Requirement: Stable cart identity and quantity-only updates

Cards with different amounts, personalization, designs, delivery modes, builder choices or memorial answers SHALL remain distinct. Otherwise-identical scheduled cards MAY merge despite different dates/zones. Cart quantity changes SHALL preserve stored choices, memorial answer, value and schedule.

#### Scenario: Round-trip and distinct choices
- **WHEN** Magento returns equivalent amount and builder choices with a nonempty date in any format and no scheduling flag
- **THEN** the card remains one scheduled line; different choices or immediate/scheduled mode remain distinct, and cards without choices remain supported

#### Scenario: Accepted scheduled-date merging
- **WHEN** otherwise-identical scheduled cards differ only by chosen date or zone
- **THEN** they may merge into one line with one stored date/zone; no new identity discriminator is required

#### Scenario: Existing line quantity update
- **WHEN** an otherwise identical gift card is added again or its cart quantity changes
- **THEN** only cart quantity is sent, preserving the stored amount, schedule, answer and builder quantity per card

#### Scenario: Memorial answers survive cart reconciliation
- **WHEN** otherwise identical Petsies cards carry `yes`, `no` and `unanswered` in `product_option.extension_attributes.budsies_gift_card_memorial_answer`
- **THEN** each matches only its own returned line after reload without another add, including for preset and custom amounts without builder choices
- **AND** the cart can name selected memorial upgrades from saved codes, but neither cart nor checkout displays the answer and checkout still omits upgrade names
- **AND** callers that omit the attribute keep their existing identity and payload

### Requirement: Release product settings support all gift kinds

The coordinated #37352 release SHALL raise product 740's open maximum to $2,100, retain its $5 minimum, then reindex. This SHALL be the only release data change for this round; Magento presets SHALL remain unused and unchanged. Open limits SHALL remain Admin-managed. This change SHALL NOT modify the shipping/tax endpoint, design names/count or backend source.

#### Scenario: Release catalog data
- **WHEN** release settings are applied and product 740 reindexed
- **THEN** the storefront reads maximum 2100 and minimum 5; fixed $50/$100/$150 choices require no Magento data change or preset export
- **AND** the largest current regular-price five-commission configuration (about $2,020 with GB rates/shipping) fits the configured maximum without clamping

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

Delivery choices SHALL use radio controls and show Magento's configured send time in both the Pick a date and Christmas morning labels whenever each choice is available. The page SHALL NOT promise a printable PDF. Time-zone labels SHALL use readable names and cities (for example, `Eastern Time (New York)`) without a detected-zone annotation. Scheduling SHALL use Magento's original time-zone identifier.

#### Scenario: Configured delivery time
- **WHEN** Christmas morning is available with a configured delivery time
- **THEN** its label shows December 25 and that time in 12-hour lowercase form, omitting zero minutes
- **AND** times `07:00`, `07:30`, `13:30` and `00:00` display as `7am`, `7:30am`, `1:30pm` and `12am`
- **AND** the labels do not change delivery eligibility, validation or the submitted schedule

#### Scenario: Long detected time-zone label on mobile
- **WHEN** the browser-matched Magento time-zone label wraps on mobile
- **THEN** the complete label remains readable and clear of the dropdown arrow
- **AND** the dropdown remains operable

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

### Requirement: Petsies upgrade selection

Each upgrade SHALL start off with its own switch, name, catalog image, per-unit price and gift-oriented description. Eligibility depends on product and size; memorial upgrades also require Yes. For two or more eligible upgrades, “Add our most popular upgrades” SHALL be checked exactly when all eligible upgrades are on. Turning it on SHALL enable those upgrades without changing hidden preferences. Turning it off SHALL clear every preference. Individual switches SHALL remain independent.

#### Scenario: Eligible upgrades by variant
- **WHEN** a buyer browses the Petsies products
- **THEN** Forevers 16" and 24" offer Sneak Peek + Design Guarantee, Toe Beans and Weighted Plush
- **AND** these regular upgrades use current catalog prices and remain independent of the memorial answer
- **AND** Forevers 10" offers Sneak Peek + Design Guarantee and Weighted Plush, and Huggables offers its own Sneak Peek and Weighted Plush
- **AND** Golf Head Covers shows only its individual Sneak Peek switch, without “Add our most popular upgrades”

#### Scenario: Offer the selected product's memorial options
- **WHEN** the buyer answers Yes for a calculated gift
- **THEN** all three Forevers sizes append Memory Pocket (`memory_pocket`) then Heartbeat Sound Insert (`heartbeat_insert`) after Weighted Plush in the existing list
- **AND** Huggables lists exactly Sneak Peek, Weighted Plush, Heartbeat Sound Insert in that order; the other four products add neither keepsake
- **AND** these upgrades start off and can be combined freely with each other and regular upgrades
- **AND** the catalog supplies the applicable options and current SKU prices; answering alone adds no cost or upgrade code even if all regular upgrades were selected
- **AND** the full set price includes all eligible upgrades per unit while only selected eligible upgrades contribute to goods, taxes, rounded value and saved codes; memorial options do not change shipping
- **AND** the page explains that upgrades help estimate the gift and the recipient can use the full balance on any product

#### Scenario: Expand and adjust a previously selected set
- **GIVEN** a Forevers buyer enabled “Add our most popular upgrades” before answering
- **WHEN** the buyer chooses Yes
- **THEN** the shortcut becomes unchecked, the selected count and full set price reflect the expanded set and the current selections and estimate stay the same
- **AND** turning the shortcut on selects the full set once; switching off Memory Pocket removes only its contribution and unchecks the shortcut
- **AND** the breakdown, rounded gift value, mobile bar, preview, recap, submitted amount and upgrade codes follow the active selections

#### Scenario: Remove memorial suggestions
- **WHEN** the buyer changes Yes to No
- **THEN** all memorial preferences clear, including hidden ones, and the estimate, recap, saved codes and full set return to regular upgrades only, as for an unanswered question
- **AND** regular preferences remain intact and another Yes cannot reactivate a previously selected keepsake

#### Scenario: Explain the new upgrades as gifts
- **WHEN** the buyer reads the eligible upgrade descriptions
- **THEN** Toe Beans describes silicone paw pads and explains that the recipient chooses the color when ordering the plush
- **AND** Weighted Plush describes a sewn-in insert that gives the plush a heavier feel when hugged, without promising a specific weight

#### Scenario: Adjust the shortcut selection
- **WHEN** the buyer turns on “Add our most popular upgrades” for Forevers 16" without answering and then turns off Sneak Peek
- **THEN** Toe Beans and Weighted Plush stay on, and the shortcut turns off
- **AND** turning Sneak Peek back on individually turns the shortcut back on
- **AND** turning the shortcut off clears all three
- **AND** selecting Toe Beans alone and then turning the shortcut on selects all three without charging twice

#### Scenario: Change size or product
- **WHEN** the buyer selects all three regular upgrades on Forevers 24" without answering and switches to Forevers 10" or Huggables
- **THEN** Sneak Peek and Weighted Plush stay selected and the shortcut stays on; Toe Beans is hidden, uncharged and absent from the recap and saved codes
- **AND** Sneak Peek uses the current product's name, description, price and code, including when switching to Golf Head Covers
- **AND** Forevers describes Sneak Peek + Design Guarantee, Golf describes the finished cover preview and revisions, and Huggables distinguishes the finished plush preview from its included artwork preview

#### Scenario: Turning the shortcut off clears hidden preferences
- **GIVEN** the buyer selected all three regular upgrades on Forevers 24" without answering and switched to Huggables, where Toe Beans is hidden
- **WHEN** the buyer turns off “Add our most popular upgrades” and returns to Forevers 24"
- **THEN** all three upgrades and the shortcut are off, with no upgrade charge, recap names or saved upgrade codes

#### Scenario: Turning the shortcut on selects only currently eligible upgrades
- **GIVEN** all upgrades are off on a new Forevers 10" gift
- **WHEN** the buyer turns on “Add our most popular upgrades” and switches to Forevers 16" or 24"
- **THEN** Sneak Peek and Weighted Plush stay on, but Toe Beans and the shortcut are off
- **AND** Toe Beans contributes no charge, recap name or saved code until selected

#### Scenario: An individual edit does not clear other preferences
- **GIVEN** the buyer selected all three regular upgrades on Forevers 24" without answering and switched to Huggables
- **WHEN** the buyer turns off Weighted Plush individually and returns to Forevers 24"
- **THEN** Sneak Peek and Toe Beans stay selected, while Weighted Plush and the shortcut are off

#### Scenario: Switch to a product without upgrades
- **WHEN** the buyer chooses Pajamas, Pet Pillows, Pet Photo Blankets or an amount after selecting upgrades
- **THEN** no upgrade controls, line, charge or recap names appear; product gifts save an empty upgrade list and amount gifts omit builder choices
- **AND** returning to an eligible product restores the individual preferences, as does returning from personalization, unless the buyer cleared them

### Requirement: Petsies gift value and purchase

Petsies SHALL value 1–5 units of one variant at its price plus selected eligible upgrades per unit, with the cheapest applicable shipping and existing cent-based taxes. Round USD up to a multiple of $5, keeping exact multiples. Both steps, the fixed mobile bar, preview and submission SHALL use that valuation under existing display-currency rules. Each successful submission SHALL add one virtual Petsies gift card.

#### Scenario: Change the selected upgrades
- **WHEN** a buyer adds or removes an upgrade
- **THEN** taxable goods reflect the selection and shipping tax uses the applicable base or combined shipping price
- **AND** one breakdown row shows the combined upgrade cost for all units and disappears when none are selected
- **AND** the recap names each selected eligible upgrade and product gifts save exactly their codes, once each in display order

#### Scenario: Two upgraded Forevers with a known state
- **GIVEN** a Forevers 16" costs $249, Sneak Peek costs $89, shipping for two is $18.95 and the selected US state taxes goods at 11.75% and shipping at zero
- **WHEN** the buyer covers two with Sneak Peek alone
- **THEN** the breakdown shows $498.00 for the products, $178.00 for Sneak Peek, $18.95 shipping, $79.43 estimated taxes and $775.00 value
- **AND** the recap names the state and country and submission sends USD 775 with the 16" product code, quantity 2, one upgrade code and US, without a state field

#### Scenario: Two Forevers with a partial selection
- **GIVEN** two Forevers 16" at $249 each, Toe Beans at $10, Weighted Plush at $25, US shipping of $29.85 combined or $18.95 base for two, and zero tax
- **WHEN** the buyer selects all eligible upgrades and removes Sneak Peek
- **THEN** the breakdown shows one $70.00 aggregate upgrade row and the recap names only Toe Beans and Weighted Plush as upgrades
- **AND** $498.00 plus $70.00 plus $29.85 yields a $597.85 subtotal and submission sends USD 600 with `upgrade_codes: ["toe_beans", "weighted_plushies"]`
- **AND** choosing those two individually in reverse order gives the same value and saved choices
- **AND** removing Weighted Plush leaves $20.00 for Toe Beans and $18.95 shipping, giving a $536.95 subtotal and a $540 gift with only `toe_beans` saved

#### Scenario: Destination and rate availability
- **WHEN** the browser mounts or the buyer changes shipping country
- **THEN** the browser preloads base rates for the eight Petsies shipping SKUs and quantities 1–5 and requests combined rates only for the active weighted selection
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

Only after Yes SHALL Petsies show `is_memorial: true` designs first, preserving order within each group. Selection SHALL follow the first design in picker order until a manual pick. Answer changes SHALL preserve any manual pick, including the current design. Both previews, the picker and either submit action SHALL share the selection. Both steps SHALL share value and personal fields. Delivery SHALL follow Petsies settings and the constructor's scheduling rules.

#### Scenario: Update the live preview before a manual pick
- **GIVEN** Magento lists A, B, C, D with B and D marked and the unanswered gift previews A
- **WHEN** the buyer answers Yes in step 1
- **THEN** the step 1 preview immediately shows B and step 2 shows B selected and previewed in the order B, D, A, C
- **AND** both previews honor `gift-card-preview-rendering` on calculated, preset and custom amount paths
- **AND** returning without picking a design and answering No restores A in both previews and the order A, B, C, D
- **AND** answering Yes again and submitting without a manual pick sends B

#### Scenario: No marked design
- **WHEN** the buyer answers Yes with no assigned design marked as memorial
- **THEN** the order stays the same and both previews keep showing the selected design; a missing flag counts as unmarked

#### Scenario: Explicitly choose the automatic selection
- **GIVEN** Yes automatically selected the first memorial design B instead of the usual first design A
- **WHEN** the buyer activates B in step 2, returns via Edit and answers No
- **THEN** A appears first again but B stays selected in the picker, both previews and the submitted card

#### Scenario: Choose another design
- **WHEN** the buyer picks C, uses Back and changes the answer from Yes to No and back to Yes
- **THEN** the picker reorders each time while both previews, the selected thumbnail and the submitted card keep C

#### Scenario: Choose a design without cropping
- **WHEN** the buyer browses the design picker on desktop or mobile
- **THEN** each thumbnail shows the complete design in its exported proportions, including wide 580 × 259 cards
- **AND** the selected design has a visible border that follows selection, and keyboard navigation shows a separate focus ring without shifting the layout

#### Scenario: Edit and return
- **WHEN** a buyer selects an assigned design, enters names and a message, then uses Back or Edit
- **THEN** both previews reflect that design's actual dimensions, field positions, personal text and USD value, with placeholders for empty fields and no generated coverage sentence
- **AND** changing the gift or answer and advancing again preserves the design and both steps' inputs, without relying on fixed design IDs, names or counts

#### Scenario: Personal fields and address switch
- **WHEN** the buyer personalizes the gift
- **THEN** both names are required, sender prefill respects typed edits, and the optional message has a 240-character limit and counter
- **AND** only checking “Email it to me instead” replaces Recipient email with Your email; only the visible address is required, validated and used for card delivery

#### Scenario: Send the card
- **WHEN** the buyer chooses delivery and submits from the form or mobile bar
- **THEN** Right after checkout is the default and only choice without valid scheduling settings; otherwise Pick a date and eligible Christmas morning use the configured time, recipient calendar day and required zone
- **AND** both actions use the same validation, first-error navigation and pending lock; success opens the cart and failure keeps the completed form visible with feedback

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
