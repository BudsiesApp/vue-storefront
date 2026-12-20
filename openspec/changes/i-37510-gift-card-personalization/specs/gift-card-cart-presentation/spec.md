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
- **THEN** “For” names the intended recipient and “Email to” shows the buyer-entered card destination, independent of the checkout contact address or an unsaved recipient address
- **AND** the cart needs no saved delivery choice and makes no inference about the address owner's identity

### Requirement: Detail labels follow available column width

Gift-card detail labels SHALL occupy a separate column where the component has room and go inline with a colon in narrow columns, including the sidebar and phones. The same field order and detail level SHALL be retained when the layout changes.

#### Scenario: Wide detail column
- **WHEN** gift-card details render in a sufficiently wide cart panel or desktop review description
- **THEN** the labels align in their own column beside their values

#### Scenario: Narrow detail column
- **WHEN** the buyer views the sidebar or a phone cart
- **THEN** labels appear inline with long values wrapping without clipping, including separate For: and Email to: labels in the Budsies and Petsies cart
