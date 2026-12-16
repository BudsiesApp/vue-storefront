# Spec Delta

## MODIFIED Requirements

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
- **THEN** both previews show a box for each such character, the same boxes as Magento's image except for a face whose missing glyph is empty (La Belle Aurore), where Magento's image leaves blank space of the same width
- **AND** the original names remain unchanged in the form and cart payload; rendering boxes does not strip, replace or reject the input

## ADDED Requirements

### Requirement: Each card field is drawn in its design's font

A card-format preview SHALL draw each field in the `font_family` Magento exports for it. The preview SHALL ship the faces `MontserratExtraBold`, `MontserratMediumItalic`, `MontserratSemiBold`, `MontserratBold`, `MontserratRegular`, `PlayfairDisplaySemiBold` and `LaBelleAuroreRegular`, as the same font files and licenses Magento prints with and with unchanged glyph metrics. A character is missing when the field's own face does not map it: the preview's empty boxes and the form's note about characters the card cannot print SHALL follow the font of the field the character is typed in, not one shared character list.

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
