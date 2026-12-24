# Spec Delta

## MODIFIED Requirements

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

### Requirement: Detail labels follow available column width

Gift-card detail labels SHALL occupy a separate column where the component has room and go inline with a colon in narrow columns, including the sidebar and phones. The same field order and detail level SHALL be retained when the layout changes.

#### Scenario: Wide detail column
- **WHEN** gift-card details render in a sufficiently wide cart panel or desktop review description
- **THEN** the labels align in their own column beside their values

#### Scenario: Narrow detail column
- **WHEN** the buyer views the sidebar or a phone cart
- **THEN** labels appear inline with long values wrapping without clipping, including separate For: and Email to: labels in the Budsies and Petsies cart
