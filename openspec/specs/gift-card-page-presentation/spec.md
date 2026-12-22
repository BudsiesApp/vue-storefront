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
- **THEN** all three steps show the hero, How it works, reviews and FAQ on mobile and desktop
- **AND** on Budsies only, mobile uses the desktop hero subtitle, introduction, in-season Creativity Kit and How it works copy, with the shorter rating and no hero delivery paragraph
- **AND** on Petsies, mobile keeps the full desktop wording, including the rating and hero delivery paragraph, and neither layout shows the Creativity Kit
- **AND** Personalize, Amount and Delivery fit on mobile without abbreviations and the current step is identified

#### Scenario: Reach the seasonal promotion below the entire form
- **WHEN** a Budsies buyer scrolls past the form on any step in season on desktop or mobile
- **THEN** the Creativity Kit appears once after the complete form, including any calculation and action bar, and before How it works
- **AND** the bar stops before the promotion so its image, text and link are unobstructed

### Requirement: Page-specific styling stays local

The gift card page's colors and input styling SHALL apply only within that page, without changing shared controls or other pages. Text SHALL meet WCAG 2.1 AA contrast and input boundaries, focus indicators and selected states SHALL have at least 3:1 contrast against adjacent colors, subject to the Petsies exceptions below. Labels, errors, focus indicators and selected states SHALL remain perceivable and operable.

#### Scenario: Petsies design colors
- **WHEN** the mockup differs slightly from the existing Petsies styling
- **THEN** the page keeps the existing theme colors and controls, including darker gray radio and checkbox boundaries for 3:1 contrast
- **AND** the existing text exceptions are the customization system's error color (3.75:1 on white), the How it works eyebrow (4.18:1 on its background) and the review rating line (1.85:1 on white)
- **AND** the existing pale border exception (1.61:1 on white) applies to unselected product cards, amount buttons and switched-off upgrade switches

#### Scenario: Local styling does not leak
- **WHEN** a buyer views any constructor step or selects a gift, design or delivery choice
- **THEN** the page's buttons, links, prices, step indicators, selected states and input underlines use its local styling
- **AND** the same controls elsewhere on the site keep their own appearance

#### Scenario: Contrast survives a page-color change
- **WHEN** the page is rendered with its current or replacement colors
- **THEN** normal text has at least 4.5:1 contrast and large text at least 3:1 against its background, except the error text, eyebrow and rating colors taken from the design
- **AND** input boundaries, focus indicators and selected states have at least 3:1 contrast against adjacent colors, except the pale borders taken from the design

### Requirement: Constructor controls stay compact and steady

The message field SHALL grow from three rows. Country, US state and time-zone lists SHALL open without clipping and scroll to every option. A control's selected state SHALL change only its colours, never its size or position. Outlines and focus rings SHALL stay clear of text. Product and design focus rings SHALL appear only for keyboard focus. On all steps and screen sizes, spacing SHALL be consistent for equivalent controls and greater between groups than within them.

#### Scenario: Message grows and shrinks
- **WHEN** the buyer types a message longer than three rows and then shortens it
- **THEN** the field shows the whole message without an inner scrollbar, then returns to three rows

#### Scenario: First open of a long list
- **WHEN** the buyer opens the shipping-country, US state or time-zone list for the first time
- **THEN** the page moves no further than needed to show the list, and the list scrolls to the selected option
- **AND** the list and its scroll controls remain visible without clipping by the form or obstruction by the bottom bar

#### Scenario: Select a state near the end of the list
- **WHEN** a buyer opens the optional state list at the bottom of Shipping & tax on desktop or mobile
- **THEN** they can scroll past the first few states, reach and select the last option by keyboard, pointer or touch, and see the selection in the field
- **AND** reopening the list brings the selection into view and the buyer can return to “I don't know”

#### Scenario: Selecting the commission
- **WHEN** the buyer switches between Specialty Commission and another Budsies product
- **THEN** the Specialty Commission card gains or loses its selected border while keeping its full row, size and position
- **AND** the amount buttons above the product choices stay in place
- **AND** neither the selected border nor the keyboard focus ring overlaps the heading above the card

#### Scenario: Selected product card or design
- **WHEN** the buyer clicks a product card in Amount or a design thumbnail in Personalize
- **THEN** it shows only its selected border, with no focus ring
- **AND** when the buyer reaches it with the keyboard, the focus ring shows around it

#### Scenario: Mobile step 1 sections
- **WHEN** a mobile buyer opens Personalize or edits the card from Delivery
- **THEN** the design picker and personal fields are separated more than the controls within each group

#### Scenario: Group related fields on desktop and mobile
- **WHEN** a buyer enters names and a message or fills out delivery details
- **THEN** labels, help and feedback sit closer to their field than to neighbouring fields
- **AND** the two name fields and message field use consistent gaps, including when there are no errors

#### Scenario: Read a calculation and choose delivery
- **WHEN** a buyer reviews the Amount breakdown or opens the estimate on Delivery
- **THEN** related cost rows sit closer together than the gap separating them from the total
- **AND** on Delivery the review is separated from the delivery question by more space than the question is from its choices

#### Scenario: Mobile Amount sections
- **WHEN** a mobile buyer views Amount with a plush gift selected
- **THEN** the gap from the quantity help text to the shipping and tax section is larger than the gap from the quantity stepper to its help text

### Requirement: Field errors and the address switch keep the form in place

Showing a one-line field error SHALL NOT move other fields. Switching between recipient and buyer delivery SHALL keep the email field in place. No error or note SHALL cover another field.

#### Scenario: Field errors appear in place
- **WHEN** Other amount shows its error on blur or a required personal or delivery field shows its error on blur or validation
- **THEN** a one-line error shows under its field and the fields and content below keep their position
- **AND** an error that wraps to more lines pushes the content below down and never covers the next field

#### Scenario: Email it to me instead
- **WHEN** the buyer switches between the two delivery destinations
- **THEN** Your email takes the place of the named recipient's email field, or the reverse, with recipient scheduling controls appearing only below the email field

### Requirement: Non-blocking unsupported-character note

For `budsies-3x2-v1` and `petsies-3x2-v1` on Budsies and Petsies the page SHALL show “Some characters can't be printed on the card and will show as boxes.” beneath a recipient name, message or sender name if and only if substitution leaves a generated fallback box or an ordinary non-control character missing from that field's face. The note SHALL follow the selected design and disappear once the affected characters are removed. It SHALL NOT change input, validation, Next or Add to Cart eligibility.

#### Scenario: Each personal field warns independently
- **WHEN** a buyer enters `🫪` (absent from set `16.0.0-1`), a private-use character or `你好` in any personal field
- **THEN** the exact note appears beneath and is associated with each affected field and not beneath unaffected fields
- **AND** the preview shows one box per such character and the entered and submitted text remains unchanged

#### Scenario: Device rendering does not determine printability
- **WHEN** a field contains only printable text, indexed emoji, bare symbols resolved to emoji or ignored joiners and selectors
- **THEN** no note appears even if the sheet fails, an emoji has no cell or the device cannot display it
- **AND** the 240-unit message limit and counter still count UTF-16 units, including eight for `👨‍👩‍👧`

#### Scenario: Correcting the text removes only its note
- **WHEN** the buyer removes the unprintable characters from one field or clears it
- **THEN** that field's note disappears without waiting for submission, and any other affected field keeps its note
- **AND** supported text does not show the note; clearing a required name still follows its existing required-field validation

#### Scenario: Advisory does not prevent purchase
- **WHEN** the constructor is otherwise valid and a personal field has the note
- **THEN** the buyer can still advance, save an edit and add the card to the cart using the single primary action for each step
- **AND** the note introduces no rejection, character stripping or replacement in the saved message or names

#### Scenario: Switch to a legacy design
- **WHEN** the buyer selects a design without a card format
- **THEN** no unsupported-character note appears

### Requirement: Mobile fixed bar leaves page content reachable

The bottom action bar SHALL stay in view while buyers use Amount on desktop or any step on mobile. It SHALL cast a shadow only while floating over content. It SHALL stop at the end of the constructor and leave all controls and subsequent content unobstructed, including the seasonal Creativity Kit promotion, How it works, Reviews and FAQ.

#### Scenario: Reach the end of either step
- **WHEN** a mobile buyer scrolls through either Personalize or Amount to the end of the rendered page content
- **THEN** the bar stops with the constructor and the buyer can read and operate the sections below it without the bar covering them

#### Scenario: Scroll with the fixed action visible
- **WHEN** a buyer scrolls through Amount on desktop or any step on mobile, including a mobile Delivery estimate with details open
- **THEN** the current value or placeholder and action stay at the bottom of the screen while the constructor is in view, and all fields, errors and estimate details can scroll clear of the bar
- **AND** opening the enlarged preview leaves its zoom and close controls unobstructed
- **AND** scrolling past the constructor moves the bar out of view; scrolling back restores it on the applicable steps

#### Scenario: Dock the action bar at the end of the constructor
- **WHEN** the bar floats over content on desktop Amount or any mobile step
- **THEN** a subtle shadow separates it from the content behind it
- **WHEN** the bar reaches its place at the end of the constructor
- **THEN** only the top line remains, without a shadow, until the bar floats over content again

### Requirement: Shared responsive layout across storefronts

Petsies and Budsies SHALL share the [approved layout](../../mockups/gift-card-personalization.html) for product and price spacing, dividers, the fixed bar and its button width. Amount SHALL show two products per row from about 560 px of page width and one below that. Photos and design thumbnails SHALL keep their proportions. Each store SHALL retain its colors, typography, control styling, artwork, marketing and promotions.

#### Scenario: Compare products at different widths
- **WHEN** a buyer narrows or widens the Amount form within the desktop grid or the stacked mobile layout
- **THEN** each photo takes 35% of the product card's inner width up to 120 px at the default text size, about 80 px in the desktop grid and 100–110 px on a typical phone
- **AND** names, descriptions and prices remain readable without clipping, overlap or horizontal scrolling

#### Scenario: Browse products on a tablet
- **WHEN** the page is 768 px wide and the preview and form are stacked
- **THEN** the product grid still shows two cards per row, with a lone final product spanning the row
- **AND** narrowing the page below 560 px stacks the products in reading order

#### Scenario: Desktop product groups
- **WHEN** a buyer opens gift selection on desktop
- **THEN** both stores use the same two-column grid, gaps, price alignment and separation between groups
- **AND** a product alone in the final row spans both columns, so Budsie and Selfie sit side by side and Specialty Commission fills the row below its heading
- **AND** each Petsies group still shows four products in two rows

#### Scenario: Mobile actions on both steps
- **WHEN** a buyer uses Amount and Delivery on either storefront below 560 px of page width
- **THEN** products stack in reading order and the fixed bar shows the value or placeholder and the current step's action with the same sizing rules on both stores
- **AND** the value and action fit without clipping, and neither the form nor the summary repeats the bar's button

#### Scenario: Proportional design thumbnails
- **WHEN** a buyer opens the design picker on either storefront
- **THEN** each thumbnail shows the full design without cropping or stretching
- **AND** the picker requests 256 × 171 for a 580 × 387 design and 256 × 114 for a 580 × 259 design, reusing any matching preload

#### Scenario: Brand identity and form feedback
- **WHEN** a buyer selects a product, triggers a field error or moves between steps on either storefront
- **THEN** the page retains that store's colors, fonts and familiar form controls, with readable prices, labels and messages and visible selection and keyboard focus indicators
- **AND** the hero, card artwork and marketing remain specific to that store, and the in-season Creativity Kit stays below the form on Budsies across all three steps

### Requirement: Petsies responsive constructor layout

Petsies SHALL use the shared constructor layout and standard form controls in Petsies colors and fonts. Both layouts SHALL use the same headings, explanations, product and upgrade descriptions, delivery guidance and marketing copy. Only plush products SHALL be described as plush in controls, hints, summaries and recaps. The page SHALL retain existing contrast, focus and error placement and use the shared action bar.

#### Scenario: Browse the eight choices
- **WHEN** a buyer views Amount on desktop
- **THEN** each group displays its four radio cards in two columns, and the secondary group has its own full-width heading
- **AND** the preview panel holds the selected card and its links, the calculation follows the form and the bottom bar shows the value or placeholder and the only “Next: Delivery” button

#### Scenario: Compare and adjust upgrade prices
- **WHEN** a buyer views eligible upgrades on desktop or mobile
- **THEN** “Make it extra special (optional)” explains “We’ll add the cost to the card. {name} can choose the upgrades when ordering.” using the recipient's name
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
- **WHEN** a buyer uses any step on a phone below 560 px of page width
- **THEN** the cards stack in reading order and long names, variant descriptions and design titles wrap without clipping or horizontal page scrolling
- **AND** the bar contains the only primary action and leaves all fields and page content reachable

### Requirement: Petsies photo-to-plush story

On all three steps Petsies SHALL render a Christmas hero above the constructor and How it works, reviews and FAQ below it, using translated Petsies copy and theme artwork without loading CMS stories. The page SHALL NOT show Budsies product names, drawing instructions, Budsies site or support links, a Creativity Kit promotion or a Start your gift card button below How it works.

#### Scenario: Explain the gift
- **WHEN** the page renders on either screen size
- **THEN** “For your favorite pet person” accompanies the snowy Petsies hero and pet photo, with overlapping card artwork on desktop
- **AND** the page explains that no photo is needed to give the card; “From favorite photos to a familiar face” illustrates sending the card, the friend uploading photos of their pet and entering the gift card code at checkout, and the plush being handcrafted by Petsies artists with the envelope, photo and plush artwork respectively
- **AND** delivery copy only promises choices available under the store's settings

#### Scenario: Reviews and help
- **WHEN** a buyer reaches “Meet the pets behind the plushies” and “Gift card questions”
- **THEN** the carousel shows Petsies reviews with a link to `/reviews/`
- **AND** the accordion covers delivery, use across mypetsies.com, price differences including a more expensive variant, leftover balance, fees and validity, and contact through Petsies support

### Requirement: Consistent spacing across the three steps

Both stores SHALL use the [mockup's spacing scale](../../mockups/gift-card-personalization.html) across all steps. At the default text size, labels SHALL sit 4 px from their controls, headings 8 px from help text and 16 px from controls. Sections and the form's primary action SHALL be separated by 32 px. Desktop columns SHALL be 40 px apart.

#### Scenario: Enter personal details
- **WHEN** a buyer views the design picker and fields on Personalize
- **THEN** design thumbnails are 16 px apart on desktop and 8 px apart in the compact phone picker
- **AND** fields in one group have 24 px from one underline to the next label, including the space for a one-line error

#### Scenario: Compare options and read the breakdown
- **WHEN** a buyer compares product cards, selects delivery options or reviews a calculation
- **THEN** cards and options in a list are 16 px apart, with 16 px inside cards and 24 px inside the surrounding desktop panels
- **AND** rows within one list, including the Amount breakdown and expanded Delivery estimate, are 8 px apart

### Requirement: Mobile step titles share a row with Back

On phones and tablets, both stores SHALL use the theme's phone heading size (22 px at default text size) for step titles. Personalize SHALL keep its centered store-specific title. Where Back is available it SHALL sit beside the left-aligned step title.

#### Scenario: Read the current step on a phone
- **WHEN** a buyer moves from Personalize to Amount and then Delivery on a 390 px phone
- **THEN** Personalize has no Back button, and Back appears to the left of “Gift card amount” and “Send your gift card” on their respective steps
- **AND** each of those two titles fits on the same line as Back without clipping or overlap

### Requirement: Full-size printing guide

The guide SHALL match the desktop size and reading order of the [ticket's printing guide](https://redmine.gorbunov.studio/attachments/download/8135/37510-gift-card-mockup.html). It SHALL show the introduction, home instructions, numbered photo-print steps, practical tip and distinct nearby and online link groups in one readable view. The complete content SHALL remain reachable on short screens.

#### Scenario: Read the full guide on desktop or phone
- **WHEN** a buyer opens “How to print your card” from Personalize, Amount, buyer delivery or `/giftcards/#printing`
- **THEN** the guide opens at the beginning, about 590 px wide on a roomy desktop and full screen on phones and tablets
- **AND** the buyer can scroll through every section and use the links and close control without horizontal scrolling, clipping or interference from the constructor bar
- **AND** no method selector, collapsed instructions or second dialog stands between the buyer and the photo-print section

### Requirement: Full-screen dialogs on phones and tablets

In the storefront's mobile layout below 1024 px, the enlarged card dialog and the printing guide SHALL fill the visible screen edge to edge on both stores. The header and body SHALL align without outer gaps or exposed page content.

#### Scenario: Open and use either dialog on a phone or tablet
- **WHEN** a buyer opens View larger or How to print your card on a phone or tablet
- **THEN** the dialog stays aligned while the buyer scrolls the guide or zooms and pans the card
- **AND** the close control remains reachable and the page does not scroll sideways

### Requirement: Card stays available for review

On both stores the card panel SHALL stay to the left of the desktop form throughout the [approved flow](../../mockups/gift-card-personalization.html). It SHALL remain in view while scrolling when the panel fits. Narrower screens SHALL use the storefront's stacked layout. Every preview SHALL preserve the selected template's proportions. Buyers SHALL be able to enlarge the card on every step, read all text and return without changing their choices or step.

#### Scenario: Compare the visible card with the reference
- **WHEN** the buyer views any step with room for the full desktop panel
- **THEN** the visible artwork is about 495 px wide, excluding the surrounding panel, and about 330 px high for a standard 3:2 design
- **WHEN** the buyer uses a tablet or phone in the storefront's narrow layout
- **THEN** the preview and form stack so neither is squeezed into a narrow desktop column; the card is full width on Personalize and Delivery and compact on Amount
- **AND** on a 390 px phone with 24 px side margins the visible card is about 342, 106 and 342 px wide respectively, with the compact card using 31% of the row

#### Scenario: Switch between card shapes
- **WHEN** the buyer switches from a standard design to a wider design at the same preview width
- **THEN** the card becomes shorter to show the entire new design without stretching or cropping, including in the enlarged view

#### Scenario: Long desktop form
- **WHEN** a buyer scrolls through designs, products or delivery controls with room for the panel
- **THEN** only the card and its associated links stay in view on the left; the Amount breakdown follows the form in the right column and the Delivery review precedes its form in that column, both scrolling with the page
- **AND** on Amount the value or placeholder and the only Next button remain in the bottom bar

#### Scenario: Short desktop window
- **WHEN** the full-size panel would extend behind the site header or the Amount bar
- **THEN** the card shrinks proportionally just enough to keep the panel and its links, including View larger and Edit card when available, in view between them
- **WHEN** the window is too short to keep the panel in view at a readable size, as below about 570 px of window height in the approved mockup
- **THEN** the card returns to full size and the panel scrolls with the page, so all links remain reachable and the Amount bar stays available

#### Scenario: Review an estimate on mobile
- **WHEN** a buyer moves from Personalize through Amount to Delivery with a calculated value
- **THEN** the compact card leaves room for products on Amount and the full card returns on Delivery with the amount edit beside the value
- **AND** the buyer can expand the estimate details on Delivery without leaving the step

#### Scenario: Read a long message
- **WHEN** a keyboard or touch user enlarges the card, including from the compact view
- **THEN** they can zoom and reach every part of the current design and message without cropping text
- **AND** closing the enlarged view returns to the same control and keeps the form and preview unchanged
