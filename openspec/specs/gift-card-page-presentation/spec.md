# gift-card-page-presentation Specification

## Purpose

Keep the Budsies gift card page's marketing sections server-rendered and translatable, its styling isolated and its purchase guidance usable on desktop and mobile.

## Requirements

### Requirement: Marketing sections are rendered by the page

On both Budsies and Petsies the page SHALL render its hero above the constructor, and How it works, the reviews section and the FAQ below it, from its own theme components, without reading Storyblok stories. Their copy SHALL come from the theme's translation resources and their artwork from the theme's assets, with decorative artwork hidden from assistive technology. Changing these sections requires a code release until they move back to Storyblok (#37452).

#### Scenario: Sections in the server-rendered page
- **WHEN** the server renders `/giftcards/`
- **THEN** the HTML contains the hero, How it works, the reviews heading with its link to `/reviews/`, and the FAQ questions
- **AND** no Storyblok story is requested for them on the server or in the browser

#### Scenario: Existing reviews widget and accordion
- **WHEN** the page renders the reviews section and the FAQ
- **THEN** the reviews section embeds the site's existing `testimonial_carousel` Fera widget at full page width, with the heading and link aligned to the FAQ
- **AND** the FAQ uses the site's existing accordion

#### Scenario: Decorative artwork
- **WHEN** a screen reader user reads the hero or How it works
- **THEN** the decorative artwork, the hero photo and the step illustrations are not announced, and the headings and texts are

#### Scenario: FAQ answers
- **WHEN** a buyer opens a FAQ question with a pointer or the keyboard
- **THEN** its answer shows, and the last question offers a Contact Us link that opens the support site in a new tab

#### Scenario: Marketing visibility across steps
- **WHEN** a buyer views the constructor on mobile or desktop and changes steps
- **THEN** both steps show the hero, How it works, reviews and FAQ on mobile and desktop
- **AND** on Budsies only, mobile uses the desktop hero subtitle, introduction, Creativity Kit and How it works copy, with the shorter rating and no hero delivery paragraph
- **AND** on Petsies, mobile keeps the full desktop wording, including the rating and hero delivery paragraph, and neither layout shows the Creativity Kit
- **AND** both step labels wrap to two lines on mobile without abbreviations

### Requirement: Page-specific styling stays local

The gift card page's colors and input styling SHALL apply only within that page, without changing shared controls or other pages. Text SHALL meet WCAG 2.1 AA contrast and input boundaries, focus indicators and selected states SHALL have at least 3:1 contrast against adjacent colors, subject to the Petsies exceptions below. Labels, errors, focus indicators and selected states SHALL remain perceivable and operable.

#### Scenario: Petsies design colors
- **WHEN** the Petsies design differs from the theme
- **THEN** the page follows the design, except that delivery radios and the checkbox keep the theme's darker gray for 3:1 boundaries
- **AND** the text exceptions are the customization system's error color (`#f53f00`, 3.75:1 on white), the How it works eyebrow (`#14809F`, 4.18:1 on its background) and the review rating line (`#F5B301`, 1.85:1 on white)
- **AND** the pale border exception (`#C9CCD5`, 1.61:1 on white) applies to unselected product cards, amount buttons and switched-off upgrade switches

#### Scenario: Local styling does not leak
- **WHEN** a buyer views either constructor step or selects a gift, design or delivery choice
- **THEN** the page's buttons, links, prices, step indicators, selected states and input underlines use its local styling
- **AND** the same controls elsewhere on the site keep their own appearance

#### Scenario: Contrast survives a page-color change
- **WHEN** the page is rendered with its current or replacement colors
- **THEN** normal text has at least 4.5:1 contrast and large text at least 3:1 against its background, except the error text, eyebrow and rating colors taken from the design
- **AND** input boundaries, focus indicators and selected states have at least 3:1 contrast against adjacent colors, except the pale borders taken from the design

### Requirement: Constructor controls stay compact and steady

The message field SHALL grow with its text from three rows. Opening the country or time-zone list SHALL move the page no further than needed to show the list. A control's selected state SHALL change only its colours, not its size or position. Selected outlines and focus rings SHALL stay clear of neighbouring text, and the focus ring of a product card or design thumbnail SHALL show only for keyboard focus. Mobile step 1 sections SHALL be spaced further apart than elements within a section.

#### Scenario: Message grows and shrinks
- **WHEN** the buyer types a message longer than three rows and then shortens it
- **THEN** the field shows the whole message without an inner scrollbar, then returns to three rows

#### Scenario: First open of a long list
- **WHEN** the buyer opens the shipping-country or time-zone list for the first time
- **THEN** the page moves no further than needed to show the list, and the list scrolls to the selected option

#### Scenario: Selecting the commission
- **WHEN** the buyer switches between Specialty Commission and another Budsies product
- **THEN** the Specialty Commission card gains or loses its selected border while keeping its full row, size and position
- **AND** the amount buttons above the product choices stay in place
- **AND** neither the selected border nor the keyboard focus ring overlaps the heading above the card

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

The mobile fixed action bar SHALL NOT prevent buyers from viewing or operating rendered page content. This SHALL apply to both steps, including the marketing sections below the constructor, whether or not the seasonal Creativity Kit promotion is visible.

#### Scenario: Reach the end of either step
- **WHEN** a mobile buyer scrolls through either step to the end of the rendered page content
- **THEN** the final content and controls can be brought clear of the fixed bar and operated

### Requirement: Shared responsive layout across storefronts

Petsies and Budsies SHALL use one responsive layout for both constructor steps, including product and price spacing, section dividers, the mobile fixed bar and its button width. Design thumbnails SHALL preserve the proportions of the artwork on both storefronts. Each storefront SHALL retain its colors, typography, artwork, marketing and promotions. Every existing choice, value and message SHALL remain visible in the same circumstances on each storefront.

#### Scenario: Desktop product groups
- **WHEN** a buyer opens gift selection on desktop
- **THEN** both stores use the same two-column grid, gaps, price alignment and separation between groups
- **AND** a product alone in the final row spans both columns, so Budsie and Selfie sit side by side and Specialty Commission fills the row below its heading
- **AND** each Petsies group still shows four products in two rows

#### Scenario: Mobile actions on both steps
- **WHEN** a buyer uses either storefront on a narrow screen
- **THEN** products stack in reading order and the fixed bar shows the value and Next or Add to Cart with the same sizing rules on both stores
- **AND** the value and action fit without clipping, and the buyer can scroll the regular actions and final page content clear of the bar

#### Scenario: Proportional design thumbnails
- **WHEN** a buyer opens the design picker on either storefront
- **THEN** each thumbnail shows the full design without cropping or stretching
- **AND** the picker requests 256 × 171 for a 580 × 387 design and 256 × 114 for a 580 × 259 design, reusing any matching preload

#### Scenario: Brand identity and form feedback
- **WHEN** a buyer selects a product, triggers a field error or moves between steps on either storefront
- **THEN** the page retains that store's colors and fonts, with readable prices, labels and messages and visible selection and keyboard focus indicators
- **AND** the hero, card artwork and marketing remain specific to that store, and the seasonal Creativity Kit appears only on Budsies during step one when in season

### Requirement: Petsies responsive constructor layout

Petsies SHALL use the shared constructor layout and standard form controls in Petsies colors and fonts. Both viewport layouts SHALL use the same wording, including headings, explanations, product and upgrade descriptions, delivery guidance and marketing copy. Only plush products SHALL be described as plush in controls, hints, summaries and recaps. The page SHALL retain the existing contrast, focus, error placement and mobile action bar behavior.

#### Scenario: Browse the eight choices
- **WHEN** a buyer views step one on desktop
- **THEN** each group displays its four radio cards in two columns, and the secondary group has its own full-width heading
- **AND** the right panel shows Your gift, the selected card preview, applicable breakdown, value and Next, reachable even on short screens

#### Scenario: Compare and adjust upgrade prices
- **WHEN** a buyer views eligible upgrades on desktop or mobile
- **THEN** “Make it extra special (optional)” explains “We’ll add the cost to your gift card. Your friend gets to choose the upgrades when they order.”
- **AND** the rounded white panel separates rows with fine rules. Each row shows the thumbnail on the left, the name without an “Add” prefix above its description, and the price before a right-aligned switch. Prices move below the copy on mobile and indicate the per-unit cost for multiple units.
- **AND** when two or more upgrades are eligible, a pale blue header shows “Add our most popular upgrades”, the selected count below the title, the full set price per plush and a right-aligned switch. The count includes only eligible upgrades (e.g. “1 of 3 selected”). The panel has no subtotal footer.
- **AND** clicking anywhere on a row or header toggles its switch. Every switch has a label, a visible keyboard focus indicator and supports Space.
- **AND** long names and prices remain readable without clipping or horizontal scrolling

#### Scenario: Full set price per plush
- **GIVEN** eligible upgrades cost $89, $10 and $25 per plush in USD
- **WHEN** the buyer views “Add our most popular upgrades” with none, some or all selected, including at quantity two
- **THEN** the shortcut shows “Full set: $124.00 per plush” in USD, without a plus sign or suggestion of a charge on top of individual upgrades
- **AND** the figure uses all eligible upgrades for the current variant in the display currency, regardless of quantity or selection; only selected upgrades enter the breakdown

#### Scenario: Narrow screen
- **WHEN** a buyer uses either step on a phone
- **THEN** the cards stack in reading order, the step-one summary follows the controls and long names, variant descriptions and design titles wrap without clipping or horizontal page scrolling
- **AND** the step-two preview link moves to the existing preview, and the regular actions and final page content remain reachable above the fixed bar

### Requirement: Petsies photo-to-plush story

On both steps Petsies SHALL render a Christmas hero above the constructor and How it works, reviews and FAQ below it, using translated Petsies copy and theme artwork without loading CMS stories. The page SHALL NOT show Budsies product names, drawing instructions, Budsies site or support links, a Creativity Kit promotion or a Start your gift card button below How it works.

#### Scenario: Explain the gift
- **WHEN** the page renders on either screen size
- **THEN** “For your favorite pet person” accompanies the snowy Petsies hero and pet photo, with overlapping card artwork on desktop
- **AND** the page explains that no photo is needed to give the card; “From favorite photos to a familiar face” illustrates sending the card, the friend uploading photos of their pet and entering the gift card code at checkout, and the plush being handcrafted by Petsies artists with the envelope, photo and plush artwork respectively
- **AND** delivery copy only promises choices available under the store's settings

#### Scenario: Reviews and help
- **WHEN** a buyer reaches “Meet the pets behind the plushies” and “Gift card questions”
- **THEN** the carousel shows Petsies reviews with a link to `/reviews/`
- **AND** the accordion covers delivery, use across mypetsies.com, price differences including a more expensive variant, leftover balance, fees and validity, and contact through Petsies support
