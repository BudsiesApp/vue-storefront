## Purpose

Keep the Budsies gift card page's marketing content replaceable, its styling isolated and its purchase guidance usable on desktop and mobile.

## ADDED Requirements

### Requirement: Marketing content belongs to Storyblok

The hero SHALL come from `blocks/gift_cards_page_top`; How it works, reviews and FAQ SHALL come from `blocks/gift_cards_page_bottom`. Their copy, artwork and section composition SHALL be editable or replaceable through Storyblok without a code release. Both blocks SHALL load for page readiness even when hidden on mobile.

#### Scenario: Replace Christmas content
- **WHEN** the content team replaces the published top or bottom block using supported Storyblok content
- **THEN** the storefront shows the replacement through its existing content-refresh process without rebuilding the app
- **AND** the constructor's purchase state, route and product metadata remain unchanged

#### Scenario: Marketing visibility across steps
- **WHEN** a buyer views the constructor on mobile or desktop and changes steps
- **THEN** mobile step 1 shows both marketing blocks and mobile step 2 hides both
- **AND** desktop shows both blocks in either step
- **AND** both blocks still load and participate in page readiness regardless of visibility

### Requirement: Page-specific styling stays local

The gift card page's colors and input styling SHALL apply only within that page, without changing shared controls or other pages. Text SHALL meet WCAG 2.1 AA contrast: at least 4.5:1 against its background, or 3:1 for large text. Input boundaries, focus indicators and selected states SHALL have at least 3:1 contrast against adjacent colors. Labels, errors, focus indicators and selected states SHALL remain perceivable and operable.

#### Scenario: Local styling does not leak
- **WHEN** a buyer views either constructor step or selects a gift, design or delivery choice
- **THEN** the page's buttons, links, prices, step indicators, selected states and input underlines use its local styling
- **AND** the same controls elsewhere on the site keep their own appearance

#### Scenario: Contrast survives a page-color change
- **WHEN** the page is rendered with its current or replacement colors
- **THEN** normal text has at least 4.5:1 contrast and large text at least 3:1 against its background
- **AND** input boundaries, focus indicators and selected states have at least 3:1 contrast against adjacent colors

### Requirement: Constructor controls stay compact and steady

The message field SHALL grow with its text from three rows. Opening the country or time-zone list SHALL move the page no further than needed to show the list. A control's selected state SHALL change only its colours, not its size or position. Selected outlines and focus rings SHALL stay clear of neighbouring text, and the focus ring of a product card or design thumbnail SHALL show only for keyboard focus. Mobile step 1 sections SHALL be spaced further apart than elements within a section.

#### Scenario: Message grows and shrinks
- **WHEN** the buyer types a message longer than three rows and then shortens it
- **THEN** the field shows the whole message without an inner scrollbar, then returns to three rows

#### Scenario: First open of a long list
- **WHEN** the buyer opens the shipping-country or time-zone list for the first time
- **THEN** the page moves no further than needed to show the list, and the list scrolls to the selected option

#### Scenario: Selecting the commission
- **WHEN** the buyer selects or deselects the Specialty Commission link
- **THEN** the link shows or loses its selected outline, and the link and the amount chips after it keep their position
- **AND** neither the selected outline nor the keyboard focus ring overlaps the line above the link

#### Scenario: Selected product card or design
- **WHEN** the buyer clicks a product card in step 1 or a design thumbnail in step 2
- **THEN** it shows only its selected border, with no focus ring
- **AND** when the buyer reaches it with the keyboard, the focus ring shows around it

#### Scenario: Mobile step 1 sections
- **WHEN** a mobile buyer views step 1 with a plush gift selected
- **THEN** the gap from the quantity help text to the shipping-country label is larger than the gap from the quantity stepper to its help text

### Requirement: Field errors and the address switch keep the form in place

Showing a one-line field error or switching between the recipient's and the buyer's email SHALL NOT move other fields, and no error or note SHALL cover another field.

#### Scenario: Field errors appear in place
- **WHEN** a required field, the delivery date or the Other amount shows its error after blur or Add to Cart
- **THEN** a one-line error shows under its field and the fields and content below keep their position
- **AND** an error that wraps to more lines pushes the content below down and never covers the next field

#### Scenario: Email it to me instead
- **WHEN** the buyer ticks or unticks "Email it to me instead"
- **THEN** Your email takes the place of Recipient email, or the reverse, and the other fields keep their position

### Requirement: Non-blocking unsupported-character note

When recipient name, message or sender name contains characters the selected card cannot print, the page SHALL show beneath that field: “Emoji and some special characters can't be printed on the card and will show as boxes.” The note SHALL disappear once those characters are removed. It SHALL NOT change input, validation, Next or Add to Cart eligibility.

#### Scenario: Each personal field warns independently
- **WHEN** a buyer enters a character missing from the card's fonts, such as an emoji or Chinese text, in recipient name, message or sender name
- **THEN** the exact note appears beneath each affected field and not beneath unaffected fields
- **AND** the card preview continues showing the same empty boxes as Magento's image, rather than a browser fallback glyph
- **AND** the entered and submitted text remains exactly as typed

#### Scenario: Correcting the text removes only its note
- **WHEN** the buyer removes the unprintable characters from one field or clears it
- **THEN** that field's note disappears without waiting for submission, and any other affected field keeps its note
- **AND** supported text does not show the note; clearing a required name still follows its existing required-field validation

#### Scenario: Advisory does not prevent purchase
- **WHEN** the constructor is otherwise valid and a personal field has the note
- **THEN** regular and fixed mobile Next and Add to Cart actions retain their existing behavior
- **AND** the note introduces no rejection, character stripping or replacement in the saved message or names

### Requirement: Mobile fixed bar leaves page content reachable

The mobile fixed action bar SHALL NOT prevent buyers from viewing or operating rendered page content. This SHALL apply to both steps, including step 1's bottom Storyblok content, whether or not the seasonal Creativity Kit promotion is visible, and step 2 with both marketing blocks hidden.

#### Scenario: Reach the end of either step
- **WHEN** a mobile buyer scrolls through either step to the end of the rendered page content
- **THEN** the final content and controls can be brought clear of the fixed bar and operated
- **AND** showing, hiding or replacing the bottom marketing content does not leave the final controls obscured
