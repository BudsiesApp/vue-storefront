# gift-card-cart-presentation Specification

## Purpose

Let gift-card buyers review the saved recipient, delivery and product coverage before placing an order, consistently across the cart page, checkout and cart restoration.

## Requirements

### Requirement: Cart gift-card personalization

Each cart gift-card line SHALL show the saved recipient name, destination email, sender, virtual-card delivery and optional message up to 240 characters under the long-message disclosure rule. Budsies and Petsies SHALL label the recipient and email destination separately, with the same labels for either delivery choice. Details SHALL be visible without expanding ordinary product customizations. An empty message SHALL have no message row.

#### Scenario: Personalized card in the cart
- **WHEN** a buyer opens the cart with a personalized virtual gift card and a short message sent directly to the recipient
- **THEN** its line shows the chosen amount, the saved recipient under “For”, the destination under “Email to”, sender name, delivery and entire short message
- **AND** these details are visible without expanding a section

#### Scenario: Empty message
- **WHEN** a gift card has no message
- **THEN** its other details remain visible without an empty message label or placeholder

#### Scenario: Email it to me
- **WHEN** a card added using Email it to me appears in the cart or is restored from Magento
- **THEN** “For” names the intended recipient and “Email to” shows the address submitted for that card, whether prefilled or edited, independent of later changes to the shopper email or checkout contact address
- **AND** the cart neither displays the recorded buyer/recipient choice nor infers it from the address; older cards use the same labels

### Requirement: Long cart messages start collapsed
After whitespace folding and trimming, cart messages longer than 100 UTF-16 code units SHALL start collapsed with Show more. The preview SHALL cut at the last space within 90 units, or at that limit if none exists, without splitting a surrogate pair, drop trailing punctuation (.,;:!?), then add an ellipsis. Expansion SHALL reveal the full saved message with line breaks; Show less on its own line SHALL restore the preview. At 100 units or fewer, the message SHALL show whole without a control.

#### Scenario: Long-message preview
- **WHEN** the cart first displays a card whose folded message exceeds 100 UTF-16 code units and has a word boundary within the first 90
- **THEN** the message starts as a single-paragraph preview cut at that last boundary, with an ellipsis and an underlined Show more button
- **AND** the card's other applicable details remain visible

#### Scenario: Expand and collapse a message
- **WHEN** the buyer activates Show more and then Show less using a pointer or keyboard
- **THEN** the first action reveals the complete message with its original line breaks and Show less on its own line, and the second restores its preview
- **AND** the control exposes its current expanded state without changing the saved message

#### Scenario: Short-message boundary
- **WHEN** a saved message contains 100 UTF-16 code units or fewer after whitespace folding and trimming
- **THEN** the entire message and any line breaks appear without Show more or Show less

#### Scenario: Independent cart lines and checkout
- **WHEN** a cart contains two long-message gift cards and the buyer expands one
- **THEN** only that line expands
- **AND** checkout still shows neither message nor disclosure controls for either card

#### Scenario: Message without a word boundary
- **WHEN** a folded message exceeds 100 UTF-16 code units with no space within its first 90
- **THEN** its preview uses a hard cut at 90 units before the ellipsis, rather than an empty preview
- **AND** if that cut separates a surrogate pair, it moves back one unit so the displayed text contains the complete character or omits it entirely

### Requirement: Cart gift-card coverage

Cards with saved product choices SHALL show a Covers summary containing quantity per card, product and selected upgrades. Use the constructor's product and country phrases. Include shipping to the saved country for included estimates and older product choices without an inclusion flag. When `include_shipping_and_tax` is `false`, Covers SHALL omit the shipping phrase and any suggestion that either charge is covered. Cards without a product SHALL have no Covers row.

#### Scenario: Two upgraded Budsies per card
- **WHEN** a line with cart quantity 1 covers two Budsies with Faux Fur Fabrics and Sneak Peek + Design Guarantee shipped to Canada
- **THEN** Covers identifies 2 Budsies, both selected upgrades and shipping to Canada
- **AND** the ordinary line quantity remains 1

#### Scenario: Several cards on one line
- **WHEN** a product-covering gift-card line has cart quantity above 1
- **THEN** its coverage label remains Covers, not Each card covers
- **AND** coverage quantity still describes one card rather than multiplying by line quantity

#### Scenario: Selfie without upgrades and commission
- **WHEN** one card covers a Selfie with no upgrades and another covers a Specialty Commission, both including shipping and tax
- **THEN** each shows its own quantity, named product and shipping country, using phrases such as 1 Selfie, 1 Specialty Commission and shipping to the United States
- **AND** neither invents an upgrade or displays internal product/upgrade codes

#### Scenario: Excluded charges on either store
- **WHEN** a calculated card with `include_shipping_and_tax: false` appears locally or after cart restoration on Budsies or Petsies
- **THEN** Covers shows its quantity, product or variant and selected upgrades without a shipping destination or tax claim, even with a saved country

#### Scenario: Education restores a Budsies cart
- **WHEN** a buyer opens the same Budsies cart on Education with a calculated card that excluded shipping and tax
- **THEN** Education retains the product and quantity in cart and compact checkout without a shipping phrase or tax claim, even with a saved country
- **AND** only the cart shows the selected upgrades

#### Scenario: Amount-only gift
- **WHEN** a preset or custom amount has only `email_to` in builder choices or a legacy virtual card has no saved choices
- **THEN** personalization and delivery remain visible and no Covers row or product configuration appears

### Requirement: One compact gift-card summary throughout checkout

Every checkout item listing SHALL show recipient name, destination email and virtual-card delivery. Only cards with product choices SHALL show Covers, with quantity per card, product and the same shipping rule as in the cart. Sender, message, upgrades and the buyer/recipient choice SHALL NOT appear in checkout line details. This same summary SHALL be used in the desktop sidebar, review table and mobile review list.

#### Scenario: Constructor card throughout checkout
- **WHEN** the buyer views a product card with shipping included or legacy product choices in the desktop sidebar, desktop review table or mobile review list
- **THEN** each listing contains the same recipient, destination email, delivery and quantity/product/country coverage
- **AND** none includes sender, message or upgrades

#### Scenario: Product estimate excluding shipping and tax
- **WHEN** a buyer reviews an excluded estimate in any checkout listing
- **THEN** Covers identifies quantity and product or variant alone, without a shipping destination, tax claim or upgrade names

#### Scenario: Amount-only checkout
- **WHEN** the buyer views a virtual amount-only card in any checkout listing, including one with a recorded email choice
- **THEN** recipient, destination email and delivery appear without Covers, sender, message or upgrades

### Requirement: Delivery reflects the saved recipient calendar day
Virtual gift-card delivery SHALL show "Christmas morning ({date})" for December 25, "Scheduled for {date}" for another scheduled day, and "Right after checkout" only when there is no delivery date. Dates SHALL use a short month with day and year and retain the saved recipient-zone calendar day, independently of browser time zone or the original delivery control.

#### Scenario: Christmas date from either delivery choice
- **WHEN** a card is scheduled for December 25, 2026 using Christmas morning or Pick a date
- **THEN** English cart and checkout show Christmas morning (Dec 25, 2026)

#### Scenario: Non-Christmas scheduled date
- **WHEN** a card is scheduled for January 2, 2027
- **THEN** English cart and checkout show Scheduled for Jan 2, 2027, never Christmas morning or Right after checkout

#### Scenario: Immediate virtual card
- **WHEN** a virtual card has no delivery date
- **THEN** cart and checkout show Right after checkout without a date or time zone

#### Scenario: Returned UTC instant crosses the calendar boundary
- **WHEN** Magento returns a scheduled UTC instant whose day differs from the day in the saved recipient time zone
- **THEN** the displayed date and Christmas-versus-scheduled label use the recipient-zone day and match the original cart presentation
- **AND** a missing scheduling flag on the returned card does not turn it into immediate delivery

### Requirement: Physical cards omit the delivery row
Physical gift cards SHALL have no Delivery row, label, delivery promise or time-zone suffix on the cart page or in any checkout item listing. Their saved card type SHALL determine this exception, not the absence of a date. Other applicable details SHALL retain their existing cart/checkout behavior, including message disclosure and the omission of Covers without builder choices.

#### Scenario: Undated physical card from the existing form
- **WHEN** a buyer opens a cart containing an undated physical gift card saved before the constructor replaced the form
- **THEN** the cart, desktop checkout sidebar, review table and mobile review list omit its Delivery row
- **AND** none promises Right after checkout or substitutes postal-delivery wording
- **AND** the cart retains applicable recipient/sender/message details and checkout retains its compact personalization

#### Scenario: Restore a physical card
- **WHEN** an undated physical card is restored from Magento using its saved type and personalization
- **THEN** the same physical-card delivery omission and applicable details appear without constructor-page state
- **AND** an undated virtual card alongside it still shows Right after checkout

### Requirement: Cart restoration and brand-independent presentation
Gift-card details SHALL derive from saved card options and builder choices, not constructor-page state. Equivalent local and Magento-restored cards SHALL show the same details on every brand, including Budsies, Education, Petsies, BulkOrders and Waggables.

#### Scenario: Restore a product-covering card
- **WHEN** a saved personalized product-covering card loads from Magento after login or in a new browser session/device
- **THEN** its cart and checkout details match the original card, including delivery and coverage, without reopening the constructor

#### Scenario: Petsies amount-only card
- **WHEN** a buyer adds an immediate virtual amount-only card with a long message through the Petsies constructor and later restores it from Magento
- **THEN** the cart shows recipient, destination email, sender, any message under the disclosure rule and Right after checkout
- **AND** checkout shows only recipient, destination email and Right after checkout, with no Covers row in either view
- **AND** the card needs neither the constructor page nor remembered constructor state

### Requirement: Optional scheduled time-zone suffix stays compact
The optional scheduled-zone suffix for virtual cards SHALL use a readable name of the saved zone, muted and separated by " · ". It SHALL appear only where it fits on the delivery line in tablet/desktop cart and desktop review table, not in the sidebar, phone cart or phone review list. Omitting it SHALL NOT hide the date.

#### Scenario: Room for the scheduled zone
- **WHEN** a Christmas or picked-date delivery line in tablet/desktop cart or the desktop review table has space for its optional time-zone suffix
- **THEN** an included suffix names the saved zone, such as · Eastern Time, not the browser zone, muted on the same line

#### Scenario: Constrained line
- **WHEN** the buyer views the sidebar, phone cart or phone review list, or including the suffix would crowd another delivery line
- **THEN** the suffix is omitted and the required date and delivery label remain readable

### Requirement: Detail labels follow available column width

Gift-card detail labels SHALL occupy a separate column where the component has room and go inline with a colon in narrow columns, including the sidebar and phones. The same field order and detail level SHALL be retained when the layout changes.

#### Scenario: Wide detail column
- **WHEN** gift-card details render in a sufficiently wide cart panel or desktop review description
- **THEN** the labels align in their own column beside their values

#### Scenario: Narrow detail column
- **WHEN** the buyer views the sidebar or a phone cart
- **THEN** labels appear inline with long values wrapping without clipping, including separate For: and Email to: labels in the Budsies and Petsies cart

### Requirement: Safe localized details preserve existing cart behavior
New labels and coverage wording SHALL be translatable. Personal input SHALL remain plain text and readable on desktop/mobile without horizontal page overflow. Displaying gift-card details SHALL NOT mutate stored options, amounts, quantities or delivery, alter other products' options, or add card-detail editing controls.

#### Scenario: Literal personal input and long values
- **WHEN** a gift card contains markup-like text, a long email and a full multiline message
- **THEN** the values render as inert text with readable wrapping, and expanding a long message reveals its complete text in the cart
- **AND** the original stored values remain unchanged

#### Scenario: Translated labels
- **WHEN** gift-card details render using an available translation for their labels and coverage wording
- **THEN** those translations appear without translating or rewriting the buyer's personal input

#### Scenario: Mixed cart regression
- **WHEN** a gift card is displayed beside a customized plush and a custom-option product
- **THEN** the other products retain their existing customization and decoded fallback-option presentation
- **AND** gift-card display does not change price, line quantity, identity or quantity-update behavior

### Requirement: Petsies coverage names the saved variant

Petsies product gifts SHALL identify the covered quantity per card and product including its size or fixed variant in the existing Covers text in cart and every checkout listing. The same shipping rule applies as for Budsies. Only the cart SHALL name each saved upgrade once, in saved order. Coverage SHALL derive from saved builder choices without constructor state, new detail rows or visible internal codes.

#### Scenario: Different Forevers sizes
- **WHEN** a buyer adds separate gift cards for different Forevers sizes
- **THEN** the lines remain distinct and each keeps its own size after restoration and cart quantity changes
- **AND** a card covering two Forevers 16" with Sneak Peek alone and shipping to Canada names two Forevers 16" and Canada in the cart, checkout sidebar, review table and mobile review list, with Sneak Peek + Design Guarantee only in cart

#### Scenario: Restore a partial upgrade selection
- **WHEN** a Forevers 16" gift with saved codes `toe_beans` and `weighted_plushies` is added and later restored from Magento
- **THEN** both cart views name Toe Beans and Weighted Plush without Sneak Peek or “Add our most popular upgrades”
- **AND** every checkout listing retains the variant and covered quantity without upgrade names, showing the country only for included estimates or legacy product choices

#### Scenario: Restore a fixed variant
- **WHEN** a Pajamas, Pet Pillows or Pet Photo Blankets gift is restored from Magento
- **THEN** its product phrase includes Short Shirt & Shorts set, 18", or woven 50" × 60" respectively, without implying a chosen pattern, background or upgrade
- **AND** cards bought for an amount alone still omit Covers
