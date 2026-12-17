# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Petsies coverage names the saved variant

Petsies product gifts SHALL identify the covered quantity per card, product including its size or fixed variant, and shipping country in the existing Covers text in cart and every checkout listing. Only the cart SHALL name each saved upgrade once, in saved order. Coverage SHALL derive from saved builder choices without constructor state, new detail rows or visible internal codes.

#### Scenario: Different Forevers sizes
- **WHEN** a buyer adds separate gift cards for different Forevers sizes
- **THEN** the lines remain distinct and each keeps its own size after restoration and cart quantity changes
- **AND** a card covering two Forevers 16" with Sneak Peek alone to Canada names two Forevers 16" and Canada in the cart, checkout sidebar, review table and mobile review list, with Sneak Peek + Design Guarantee only in cart

#### Scenario: Restore a partial upgrade selection
- **WHEN** a Forevers 16" gift with saved codes `toe_beans` and `weighted_plushies` is added and later restored from Magento
- **THEN** both cart views name Toe Beans and Weighted Plush without Sneak Peek or “Add our most popular upgrades”
- **AND** every checkout listing retains the variant, covered quantity and country without upgrade names

#### Scenario: Restore a fixed variant
- **WHEN** a Pajamas, Pet Pillows or Pet Photo Blankets gift is restored from Magento
- **THEN** its product phrase includes Short Shirt & Shorts set, 18", or woven 50" × 60" respectively, without implying a chosen pattern, background or upgrade
- **AND** cards bought for an amount alone still omit Covers
