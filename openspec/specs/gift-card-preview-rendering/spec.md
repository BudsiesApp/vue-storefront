# gift-card-preview-rendering Specification

## Purpose

Make the card shown while buying a Budsies gift card accurately represent the personalized image generated for the recipient's email.

## Requirements

### Requirement: Preview follows the exported card format

For each offered design, full, compact and enlarged previews SHALL reproduce the email image's geometry, text fonts, sizes, colors, tilt, fitted text and line breaks for the same recipient, message, sender and USD value. Cards exported with `card_format` `budsies-3x2-v1` or `petsies-3x2-v1` SHALL follow that format's Magento rendering contract and take each drawn element's font, starting size, line height and colour from the export, not from a storefront table. Other designs SHALL retain their existing rendering semantics.

#### Scenario: All assigned designs
- **WHEN** a buyer selects any assigned Magento design and views any step or enlarges the card
- **THEN** the selected background and field treatment match that design's email image, using its exported dimensions, field boxes and styles rather than screenshot text or design-name guesses
- **AND** the [original Budsies contract](https://github.com/GorbunovStudio/budsies-store-m2/blob/102565dd050cdbc9203e766d972c3b3a5f9e0fff/openspec/changes/i-37352-christmas-gift-card-templates/storefront-contract.md) applies with the emoji rules below; Petsies keeps straight text, visible overflow and its exported starting sizes
- **AND** legacy/unmarked designs do not acquire card-format punctuation, fonts, fitting or emoji substitution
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

Card-format preview text SHALL choose the same size and complete line content as Magento's height-limited fitting contract, using fonts from identical source revisions with unchanged glyph metrics. Fitting SHALL preserve all accepted content without truncation, ellipsis, overlap or moving the fixed signature, retaining the format's existing overflow treatment. Explicit message breaks SHALL be preserved only as allowed by that contract, without changing the saved message.

Each substituted emoji and each generated fallback box SHALL count as one indivisible character, advancing by 1.2 em and 0.5 em respectively at every candidate size. The Budsies format SHALL start recipient fitting at the rounded exported size × 40/52 (minimum 1) only when the trimmed, substituted name exceeds 12 code points, excluding the comma. The Petsies format SHALL always start at the exported size.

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
- **WHEN** the message contains ordinary missing characters such as `你好` after substitution
- **THEN** the preview measures each as a space in the field's face and draws one missing-glyph box per code point rather than using a browser fallback font
- **AND** the stored message remains unchanged

#### Scenario: Unprintable characters in names
- **WHEN** the recipient or sender name contains characters still missing after substitution
- **THEN** all previews show a box for each such character, the same boxes as Magento's image except for a face whose missing glyph is empty (La Belle Aurore), where Magento's image leaves blank space of the same width
- **AND** the original names remain unchanged in the form and cart payload; rendering boxes does not strip, replace or reject the input

#### Scenario: Count before punctuation
- **WHEN** the default Budsies recipient is `👨‍👩‍👧 Annabelle`
- **THEN** the name counts as 11 characters and starts at 52 master px; the comma contributes only to fitted width
- **AND** adding one letter still starts at 52 and adding two starts at 40, while neither addition reduces the Petsies starting size
- **AND** a name of twelve letters followed by a space and U+FE0F keeps the space after the selector disappears, so it counts as 13, starts at 40 on Budsies and prints the space before the comma

#### Scenario: Wrap at an image or box boundary
- **WHEN** the default Budsies 205 × 56 message contains thirteen consecutive `🎄` followed immediately by `👩🏽‍💻`
- **THEN** size 26 fits thirteen trees on line one and the whole profession emoji on line two
- **AND** forty copies of `🫪` followed immediately by `END` in set `16.0.0-1` fit at 26 with 32 boxes on line one and eight boxes followed by `END` on line two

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

A card-format preview SHALL draw each text field in its exported `font_family` with the same font files, licenses and glyph metrics as Magento. The preview's empty boxes and the form's unsupported-character note SHALL identify generated fallback boxes and ordinary non-control characters the field's own face does not map after emoji substitution.

#### Scenario: Shipped faces
- **WHEN** the preview loads a card-format design
- **THEN** the available faces are `MontserratExtraBold`, `MontserratMediumItalic`, `MontserratSemiBold`, `MontserratBold`, `MontserratRegular`, `PlayfairDisplaySemiBold` and `LaBelleAuroreRegular`

#### Scenario: Petsies card with three faces
- **WHEN** the selected design exports Playfair Display SemiBold for the recipient, Montserrat Regular for the message and La Belle Aurore for the sender
- **THEN** each field is measured, fitted and drawn in its own face, with text shown only once those faces have loaded
- **AND** the Budsies faces and designs keep their existing sizes, line breaks and boxes for ordinary text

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

### Requirement: Local emoji substitution in personal fields

In both card formats the browser SHALL match the longest sequence in the shared gift card emoji index at each position from left to right in the trimmed recipient and sender names and the message as entered, before adding punctuation. Typing SHALL send no requests to Magento. Bare `© ® ™ ↔ ↕ ↖ ↗ ↘ ↙ ▶ ◀` SHALL remain text where the field's face supports them and otherwise use their U+FE0F emoji form. Unmatched U+200D and U+FE0F SHALL disappear without advance. Each unmatched code point above U+FFFF and each buyer-supplied U+E000–U+F8FF SHALL produce one generated box, never artwork.

#### Scenario: Keyboard spellings and literal text
- **WHEN** a buyer enters `🏳️‍🌈 🏳‍🌈 1️⃣ 1⃣ ❤ ❤️ © ™ ↔ ©️ ™️ ↔️ <img>🎁&amp;` in a Montserrat message
- **THEN** each pair of flags, keycaps and hearts maps to the same respective image, the three bare symbols stay text and their explicit emoji forms occupy image advances
- **AND** the gift is surrounded by literal `<img>` and `&amp;`; the original text remains in the field and cart

#### Scenario: Bare symbols depend on the face
- **WHEN** a Petsies sender in La Belle Aurore contains `↔` and the recipient in Playfair Display contains `▶`
- **THEN** the sender shows `↔️` in the device emoji font and the recipient shows the `▶️` sheet cell once ready
- **AND** bare `↔` remains text in Playfair Display and `©` stays text in every shipped face

#### Scenario: Partial matches and unsupported characters
- **WHEN** a message contains `🎄` + U+200D + `🎁` followed by `A` + U+FE0F
- **THEN** it renders exactly as `🎄🎁A`
- **AND** with set `16.0.0-1`, `🫪` followed by U+E000 and U+F8FF yields three boxes and `𝓜𝓮𝓻𝓻𝔂` yields five

### Requirement: Emoji and boxes preserve the fitted line

One em SHALL equal the final fitted field size. Each available popular-sheet image SHALL be a 1.1 em Noto square centred in its advance with its bottom 0.13 em below the baseline. Without a ready cell the preview SHALL centre the matching device emoji at about 1.1 em in the same advance. Each generated box SHALL be a 0.4 × 0.7 em outline centred in its advance, bottom on the baseline, with a 0.05 em inward stroke in the field colour. Neither treatment SHALL change line height or cause browser rewrapping.

#### Scenario: Popular emoji on both cards
- **WHEN** the buyer enters `🎄 😊 👍🏽 🇺🇸` in all three personal fields on a Budsies Christmas design or a Petsies 3:2 design
- **THEN** every preview shows the four corresponding Noto cells once decoded, matching that format's printed positions, sizes and line breaks
- **AND** a middle line containing only `🎄` in `First⏎🎄⏎Last` leaves the first and last baselines where `First⏎Text⏎Last` puts them at the same fit

#### Scenario: Pending, absent or failed artwork
- **WHEN** `🎄👨‍👩‍👧🇨🇦` is entered before the sheet is ready
- **THEN** all three use device emoji; only the tree switches to its cell upon decode, without moving text or changing the fit
- **AND** if the sheet fails to load or decode all three continue using device emoji
- **AND** on devices supporting the complete sequences, the family and flag each render as a single emoji even when the surrounding field disables ligatures

#### Scenario: Consecutive generated boxes
- **WHEN** a field contains `🫪🫪🫪🎁` or `🫪🫪🫪END` with set `16.0.0-1`
- **THEN** three distinct outlines occupy 1.5 em before the gift or `E`, without overlap or clipping

### Requirement: One versioned sheet per constructor page

The constructor SHALL ship the full unchanged #37483 index with its code and use unchanged AVIF and WebP sheets from the same set, with the licence. After document load, when any offered design uses a supported format, the browser SHALL request one versioned, cacheable sheet at low priority and decode it without waiting for input. The app and theme tests together SHALL detect a missing or mismatched sheet version for either encoding.

#### Scenario: First and subsequent views
- **WHEN** the page has loaded and eligible designs are available, in either order, even if the buyer types nothing
- **THEN** an AVIF-capable browser requests only the AVIF sheet and a browser without AVIF requests only WebP
- **AND** changing designs or steps reuses the same sheet and a returning buyer can reuse the cached version

#### Scenario: No supported designs
- **WHEN** every offered design is a legacy template
- **THEN** the page does not request an emoji sheet

#### Scenario: Incompatible set
- **WHEN** either theme sheet is available only under a version different from the app index
- **THEN** the version check fails
