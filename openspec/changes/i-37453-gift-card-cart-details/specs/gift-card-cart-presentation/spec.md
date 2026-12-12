# Spec Delta

## Purpose

Let gift-card buyers review the saved recipient, delivery and product coverage before placing an order, consistently across the cart page, checkout and cart restoration.

## ADDED Requirements

### Requirement: Cart gift-card personalization
Each gift-card line on the cart page SHALL show recipient name and destination email, sender name, delivery and the complete optional message up to the existing 240-character limit. These details SHALL be visible without expanding ordinary product customizations. An empty message SHALL have no message row.

#### Scenario: Personalized card in the cart
- **WHEN** a buyer opens the cart with a personalized gift card and a 240-character message
- **THEN** its line shows the saved recipient name, destination email, sender name, delivery and entire message without truncation
- **AND** these details are visible without expanding a section

#### Scenario: Empty message
- **WHEN** a gift card has no message
- **THEN** its other details remain visible without an empty message label or placeholder

#### Scenario: Email it to me
- **WHEN** a card was added using Email it to me instead
- **THEN** the destination email shown is the saved card-delivery address, not the checkout contact address or an unsaved recipient address

### Requirement: Cart gift-card coverage
Cards with saved product builder choices SHALL show a Covers summary containing covered quantity, product, selected upgrades and shipping country on the cart page. Covered quantity SHALL be per gift card, distinct from cart-line quantity. Amount-only cards SHALL have no Covers row.

#### Scenario: Two upgraded Budsies per card
- **WHEN** a line with cart quantity 1 covers two Budsies with Faux Fur Fabrics and Sneak Peek + Design Guarantee shipped to Canada
- **THEN** Covers identifies two Budsies, both selected upgrades and Canada
- **AND** the ordinary line quantity remains 1

#### Scenario: Selfie without upgrades and commission
- **WHEN** one card covers a Selfie with no upgrades and another covers a Specialty Commission
- **THEN** each shows its own quantity, named product and shipping country
- **AND** neither invents an upgrade or displays internal product/upgrade codes

#### Scenario: Amount-only gift
- **WHEN** a card has no saved builder choices
- **THEN** personalization and delivery remain visible and no Covers row or product configuration appears

### Requirement: One compact gift-card summary throughout checkout
Every checkout item listing SHALL show recipient name, destination email and delivery, plus covered quantity, product and shipping country when builder choices exist. Sender, message and upgrades SHALL NOT appear in checkout line details. This same summary SHALL be used in the desktop sidebar, review table and mobile review list.

#### Scenario: Constructor card throughout checkout
- **WHEN** the buyer views a product-covering card in the desktop sidebar, desktop review table or mobile review list
- **THEN** each listing contains the same recipient, destination email, delivery and quantity/product/country coverage
- **AND** none includes sender, message or upgrades

#### Scenario: Amount-only checkout
- **WHEN** the buyer views an amount-only card in any checkout listing
- **THEN** recipient, destination email and delivery appear without Covers, sender, message or upgrades

### Requirement: Delivery reflects the saved recipient calendar day
Gift-card delivery SHALL show "Christmas morning ({date})" for December 25, "Scheduled for {date}" for another scheduled day, and "sent right away" only when there is no delivery date. The date SHALL include its year and retain the saved recipient-zone calendar day, independently of browser time zone or the original delivery control.

#### Scenario: Christmas date from either delivery choice
- **WHEN** a card is scheduled for December 25, 2026 using Christmas morning or Pick a date
- **THEN** cart and checkout show Christmas morning with December 25, 2026

#### Scenario: Non-Christmas scheduled date
- **WHEN** a card is scheduled for January 2, 2027
- **THEN** cart and checkout show Scheduled for January 2, 2027, never Christmas morning or sent right away

#### Scenario: Immediate card
- **WHEN** a card has no delivery date
- **THEN** cart and checkout show sent right away without a date or time zone

#### Scenario: Returned UTC instant crosses the calendar boundary
- **WHEN** Magento returns a scheduled UTC instant whose day differs from the day in the saved recipient time zone
- **THEN** the displayed date and Christmas-versus-scheduled label use the recipient-zone day and match the original cart presentation
- **AND** a missing scheduling flag on the returned card does not turn it into immediate delivery

### Requirement: Cart restoration and brand-independent presentation
Gift-card details SHALL derive from saved card options and builder choices, not constructor-page state. Equivalent local and Magento-restored cards SHALL show the same details on every brand, including Budsies, Education, Petsies, BulkOrders and Waggables.

#### Scenario: Restore a product-covering card
- **WHEN** a saved personalized product-covering card loads from Magento after login or in a new browser session/device
- **THEN** its cart and checkout details match the original card, including delivery and coverage, without reopening the constructor

#### Scenario: Petsies amount-only card
- **WHEN** a buyer adds an immediate Petsies amount-only card and later restores it from Magento
- **THEN** the cart shows recipient, destination email, sender, any message and sent right away
- **AND** checkout shows only recipient, destination email and sent right away, with no Covers row in either view

### Requirement: Optional scheduled time-zone suffix stays compact
If a scheduled delivery line includes the optional saved time zone, the suffix SHALL identify the buyer's chosen zone and remain on the same line without clipping required delivery details or causing overflow. Omitting the suffix in constrained layouts SHALL NOT hide the delivery date.

#### Scenario: Room for the scheduled zone
- **WHEN** a Christmas or picked-date delivery line has space for its optional time-zone suffix
- **THEN** an included suffix identifies the saved zone, not the browser zone, on the same line

#### Scenario: Constrained line
- **WHEN** including the optional time zone would crowd or overflow the delivery line
- **THEN** the suffix can be omitted and the required date and delivery label remain readable

### Requirement: Safe localized details preserve existing cart behavior
New labels and coverage wording SHALL be translatable. Personal input SHALL remain plain text and readable on desktop/mobile without horizontal page overflow. Displaying gift-card details SHALL NOT mutate stored options, amounts, quantities or delivery, alter other products' options, or add card-detail editing controls.

#### Scenario: Literal personal input and long values
- **WHEN** a gift card contains markup-like text, a long email and a full multiline message
- **THEN** the values render as inert text, with the full message and readable wrapping within the cart or checkout column
- **AND** the original stored values remain unchanged

#### Scenario: Translated labels
- **WHEN** gift-card details render using an available translation for their labels and coverage wording
- **THEN** those translations appear without translating or rewriting the buyer's personal input

#### Scenario: Mixed cart regression
- **WHEN** a gift card is displayed beside a customized plush and a custom-option product
- **THEN** the other products retain their existing customization and decoded fallback-option presentation
- **AND** gift-card display does not change price, line quantity, identity or quantity-update behavior
