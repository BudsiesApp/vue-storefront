# gift-card-preview-rendering Specification

## Purpose

Make the card shown while buying a Budsies gift card accurately represent the personalized image generated for the recipient's email.

## Requirements

### Requirement: Preview follows the exported card format

For each offered design, full, compact and enlarged previews SHALL reproduce the email image's geometry, fonts, sizes, colors, tilt, fitted text and line breaks for the same recipient, message, sender and USD value. Cards exported with `card_format: "budsies-3x2-v1"` SHALL follow that Magento rendering contract and take each drawn element's font, starting size, line height and colour from the export. Cards without that format SHALL retain their existing rendering semantics.

#### Scenario: All assigned designs
- **WHEN** a buyer selects any assigned Magento design and views any step or enlarges the card
- **THEN** the selected background and field treatment match that design's email image, using its exported dimensions, field boxes and styles rather than screenshot text or design-name guesses
- **AND** card-format rendering follows the shared [Magento contract](https://github.com/GorbunovStudio/budsies-store-m2/blob/102565dd050cdbc9203e766d972c3b3a5f9e0fff/openspec/changes/i-37352-christmas-gift-card-templates/storefront-contract.md)
- **AND** legacy/unmarked designs do not acquire card-format punctuation, fonts or fitting behavior
- **AND** selecting another design preserves the entered personalization and live value

### Requirement: Personalized text and placeholders

Card-format previews SHALL print recipient text as `<name>,`, sender text as `— <name>` and only the entered message. Each empty personal field SHALL retain its placeholder on all three steps: “Their name,”, “Your message will appear here.” or “— Your name”, in the card's field style. All buyer text SHALL remain inert plain text; generated punctuation and placeholders SHALL NOT modify submitted input.

#### Scenario: Placeholders become personal text
- **WHEN** the buyer enters Sofia, a message and Grandma in Personalize before choosing an amount
- **THEN** the card shows “Sofia,”, exactly that message and “— Grandma” immediately and on subsequent steps
- **AND** clearing any field restores only its placeholder
- **AND** placeholders and preview-only punctuation are not stored as buyer input or added a second time to the email

#### Scenario: Optional message remains empty on purchase
- **WHEN** the buyer leaves the optional message empty, including after clearing a previously entered message
- **THEN** every preview shows “Your message will appear here.” while that field is empty
- **AND** the placeholder only identifies the message area; the submitted message remains empty and the purchased card prints no message

#### Scenario: Literal markup-like content
- **WHEN** a buyer includes `<`, `>`, `&` or markup-like text in a name or message
- **THEN** preview and email display the same literal characters without interpreting them as markup

### Requirement: Fitted text matches the delivered image

Card-format preview text SHALL choose the same size and complete line content as Magento's height-limited fitting contract, using fonts from identical source revisions with unchanged glyph metrics. All accepted content SHALL stay inside its field without truncation, ellipsis, overlap or moving the fixed signature. Explicit message breaks SHALL be preserved only as allowed by that contract, without changing the saved message.

#### Scenario: Shared golden examples
- **WHEN** the preview renders the shared Magento golden fixtures using fonts with the contracted glyph metrics
- **THEN** it chooses the same sizes and line lists, including recipient “Sofia,” at 52 master px, “ALEXANDRIA SMITH,” at 38, and a 20-W sender plus generated prefix at 17
- **AND** value `$999.99` uses 25 master px and `$1,000.00` uses 20 for the contracted boxes
- **AND** the four-line message `Merry Christmas!⏎Hope you love it⏎Can't wait to see⏎Love,` keeps 26 master px and becomes three lines, with `Can't wait to see Love,` last

#### Scenario: Full-length messages and many breaks
- **WHEN** the preview renders the contract's exactly-240-character mixed-case, all-caps and widest-glyph messages
- **THEN** all characters appear in full at the same sizes and breaks as Magento: respectively 15 master px/five lines, 13/five and 10/seven for those fixtures
- **AND** many-short-lines and blank-line fixtures produce the same results as Magento without a universal three-line cap or shrinking merely to retain input breaks
- **AND** the stored message remains unchanged

#### Scenario: Characters the faces lack
- **WHEN** the message contains characters the shipped faces do not map, such as `Merry Christmas! 🎄 We love you! `
- **THEN** the preview measures each such character as a space, as Magento does, and keeps that message on one line at 26 master px
- **AND** it draws them as the face's missing-glyph shape, not with a browser fallback font: a box for the faces whose missing glyph is a box, and a box too for a face whose missing glyph is empty (La Belle Aurore), where Magento's image shows blank space
- **AND** the stored message remains unchanged

#### Scenario: Unprintable characters in names
- **WHEN** the recipient or sender name contains characters the card's fonts lack
- **THEN** all previews show a box for each such character, the same boxes as Magento's image except for a face whose missing glyph is empty (La Belle Aurore), where Magento's image leaves blank space of the same width
- **AND** the original names remain unchanged in the form and cart payload; rendering boxes does not strip, replace or reject the input

### Requirement: Responsive and first-render preview remain stable

The preview SHALL preserve the exported card proportions and unknown-value behavior from the constructor contract. Browser font loading and measurement SHALL NOT change its reserved height or reveal incorrectly fitted personalized text. Actual gift codes are unavailable before purchase; the preview SHALL retain a sample code in the code field.

#### Scenario: First paint then fitted text
- **WHEN** the server-rendered preview is first displayed and its matching fonts subsequently load in the browser
- **THEN** the selected background occupies the final responsive proportions throughout, with no crop or summary shift
- **AND** personalized text appears only with the correct loaded font and fit, not a transient fallback-font layout
- **AND** loading/failed included rates or invalid Other amount retain the card and unknown-value placeholder in Amount
- **AND** font loading and text measurement do not access browser globals during SSR

#### Scenario: Sharp background on high-density screens
- **WHEN** any step's inline preview is shown on a 2x screen
- **THEN** its background loads an image at least twice the card's laid-out width
- **AND** on a 1x screen it loads the card-size image

#### Scenario: Enlarge and close
- **WHEN** the buyer enlarges the compact card and returns to Amount
- **THEN** only the scale changes; the same background, line breaks, sample code, message and current value or placeholder remain throughout

### Requirement: Each card field is drawn in its design's font

A card-format preview SHALL draw each field in its exported `font_family` with the same font files, licenses and glyph metrics as Magento. The preview's empty boxes and the form's unsupported-character note SHALL identify characters the field's own face does not map, rather than using one shared character list.

#### Scenario: Shipped faces
- **WHEN** the preview loads a card-format design
- **THEN** the available faces are `MontserratExtraBold`, `MontserratMediumItalic`, `MontserratSemiBold`, `MontserratBold`, `MontserratRegular`, `PlayfairDisplaySemiBold` and `LaBelleAuroreRegular`

#### Scenario: Petsies card with three faces
- **WHEN** the selected design exports Playfair Display SemiBold for the recipient, Montserrat Regular for the message and La Belle Aurore for the sender
- **THEN** each field is measured, fitted and drawn in its own face, with text shown only once those faces have loaded
- **AND** the Budsies faces and designs keep their existing sizes, line breaks and boxes

#### Scenario: Printed text sits where the preview draws it
- **WHEN** Magento prints a field in Playfair Display or La Belle Aurore
- **THEN** its first baseline lies where the preview draws it, within half a pixel of the 580 px canvas, because Magento's card format shifts each face's line by that face's own baseline offset
- **AND** Montserrat fields are positioned exactly as before

#### Scenario: A character one face lacks
- **WHEN** the buyer types a Cyrillic name in the sender field of such a design, and the same text in the recipient and message fields
- **THEN** only the sender's characters draw as boxes in the preview and only the sender field shows the unsupported-character note
- **AND** the printed card may leave those characters out, because La Belle Aurore's missing-glyph shape is empty; the preview's boxes show which characters are affected
- **AND** the entered and submitted text remains exactly as typed

#### Scenario: Family unknown to the preview
- **WHEN** a field exports a family the preview does not ship
- **THEN** its characters are judged with the Montserrat character list, as before
