## Purpose

Give Budsies gift card buyers the approved Christmas presentation while keeping seasonal marketing content replaceable by the content team.

Approved V5 references: [desktop step 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-2823), [desktop step 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-4621), [mobile step 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-6416), [mobile step 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-8068).

## ADDED Requirements

### Requirement: Approved responsive page presentation

Budsies `/giftcards/` SHALL match the approved V5 layouts and final copy between the existing site header and footer at desktop and mobile widths, subject to the explicit exceptions in this specification and `gift-card-constructor`. Layouts between the reference widths SHALL remain usable without horizontal page scrolling.

#### Scenario: Desktop and mobile comparison
- **WHEN** the page is viewed at 1440 px and 375 px
- **THEN** the hero, constructor, How it works, reviews and FAQ match the corresponding V5 references in layout, artwork, colors and copy
- **AND** Gotham Rounded remains the site font rather than V5's substitute Nunito, allowing font-dependent line-break differences
- **AND** the existing header, promo bar and footer remain unchanged
- **AND** mobile step 1 continues beyond the cropped reference with the full summary in desktop order, followed by the seasonal Creativity Kit block when available
- **AND** desktop columns retain normal page scrolling, with the full summary and its Next action reachable on short screens
- **AND** mobile step 2 omits the surrounding hero and bottom marketing sections, as its frame shows, while desktop step 2 retains them

#### Scenario: Accepted differences from the reference
- **WHEN** the buyer views the page at either reference width
- **THEN** FAQ rows retain the site's accordion chevron rather than V5's “+”
- **AND** time zones retain Magento's labels, such as “Eastern Standard Time (America/New_York)”, rather than being renamed to “Eastern Time (ET)”
- **AND** the green sections use flat green backgrounds without the paper texture
- **AND** decorative artwork keeps short descriptive alt text required by Storyblok

#### Scenario: Mobile bar clearance follows the complete page content
- **WHEN** step 1 shows the Creativity Kit followed by How it works on mobile
- **THEN** those sections retain normal section spacing without an extra fixed-bar-sized gap between them
- **AND** the fixed bar's reserved space is at the end of the page's content, not between the constructor and bottom marketing sections
- **AND** the final controls remain reachable and unobscured by the fixed bar, including when the seasonal kit is hidden or step 2 is active

### Requirement: Accessible colors stay local to the page

The page SHALL use V5's primary green `#10743C` for buttons, links, prices, step circles and selected states, and `#8F967F` for input underlines. Page controls and text SHALL retain the design notes' contrast, without changing colors or inputs elsewhere on the site.

#### Scenario: Form and selected controls
- **WHEN** a buyer views either step or selects a gift, design or delivery choice
- **THEN** the page uses the specified green and underline colors, retaining the notes' white-on-green 5.9:1 and underline-on-white 3:1 contrast
- **AND** labels, errors, focus indicators and selected states remain perceivable and operable
- **AND** the same controls on another page keep their existing appearance

### Requirement: Seasonal marketing content belongs to Storyblok

The hero SHALL come from `blocks/gift_cards_page_top`; How it works, reviews and FAQ SHALL come from `blocks/gift_cards_page_bottom`. Their copy, artwork and section composition SHALL be editable or replaceable through Storyblok without a code release.

#### Scenario: Replace Christmas content
- **WHEN** the content team replaces the published top or bottom block using supported Storyblok content
- **THEN** the storefront shows the replacement through its existing content-refresh process without rebuilding the app
- **AND** the constructor's purchase state, route and product metadata remain unchanged

### Requirement: Christmas hero and illustrated explanation

The hero SHALL use V5's Christmas artwork with live heading, subline, delivery line and rating line. How it works SHALL show the three illustrated steps on the Christmas green background, side by side on desktop and stacked on mobile.

#### Scenario: Mobile marketing content
- **WHEN** the page is viewed at 375 px
- **THEN** the hero uses the mobile artwork and shorter mobile copy, not a scaled desktop text image
- **AND** How it works shows the V5 illustrations and copy in a vertical sequence

### Requirement: Live gift reviews

Families love their Budsies SHALL show the V5 rating line, Read all reviews → linking to `/reviews/`, and the site's existing testimonial carousel unchanged, with its current review selection and appearance. This change SHALL NOT filter reviews, restyle review cards or change Fera widgets/branding. Exact sample reviews in Figma SHALL NOT be hardcoded.

#### Scenario: Existing carousel unchanged
- **WHEN** the review widget loads
- **THEN** the section uses the existing testimonial carousel's current reviews and look, with the surrounding V5 section and all-reviews link
- **AND** the shared widget's selection, card styling, branding and carousel interaction remain unchanged on this and other pages

#### Scenario: Hero rating maintenance
- **WHEN** the hero is rendered
- **THEN** its V5 rating line is editable Storyblok text, not an automatically synchronized rating widget
- **AND** the content team can update that text without a code release

### Requirement: Six editable gift card answers

Gift card questions SHALL be an accordion with the six desktop V5 questions on both desktop and mobile. Its answers SHALL use the approved copy below, remain editable through Storyblok and include a Contact Us link for further questions.

#### Scenario: Open each answer
- **WHEN** a buyer opens the questions in their displayed order
- **THEN** the question and answer pairs are:
  - “How do gift cards get delivered?” — “By email, right after checkout, on Christmas morning, or on a date you pick.”
  - “Can the gift card be used on any product?” — “Yes — Budsies, Selfies, Specialty Commissions, pillows and more. If the chosen creation costs more, the difference is simply paid at checkout.”
  - “What if prices change before it’s used?” — “The card holds a dollar balance. If the chosen creation costs more, the difference is paid at checkout.”
  - “What happens to any leftover balance?” — “It stays on the card for their next order.”
  - “Is there a fee? What’s the fine print?” — “No fees, and the card doesn't expire.”
  - “Have additional questions?” — a Contact Us link to the site's existing contact destination
- **AND** each question can be opened and closed with the site's accessible accordion controls

#### Scenario: Closed FAQ rows occupy only their closed content
- **WHEN** a FAQ row is initially closed or is closed after opening
- **THEN** it shows its question and existing chevron without extra bottom space reserved for the hidden answer
- **AND** opening it still reveals the full answer with normal readable spacing

### Requirement: Gift-oriented upgrade presentation

Upgrade rows SHALL use the live product upgrade images and approved gift-oriented names/descriptions rather than product-page option descriptions. Mobile SHALL show upgrade names without descriptions. The existing single switch SHALL still include both upgrades together.

#### Scenario: Budsie and Selfie upgrade copy
- **WHEN** the selected plush is Budsie on desktop
- **THEN** the rows are “Faux Fur Fabrics” — “Specialty faux fur, matched as closely as possible to the drawing.” and “Sneak Peek + Design Guarantee” — “A preview photo before it’s finished, plus a few rounds of changes.”
- **AND** selecting Selfie shows “Sneak Peek” — “A preview photo before it's finished.” and “Voice Recorder + Sewn-in Pouch” — “A recorded message they can play from a pouch inside their Selfie.”
- **AND** only the selected plush's existing live prices contribute to the value

### Requirement: Mode-aware step-one summary copy

Step 1 SHALL use V5's Your gift summary, What your gift covers heading for product gifts, explanation below the value, Next action and email-delivery reassurance. Amount gifts SHALL show their amount and the approved general-use explanation, without wording that promises product coverage or adds shipping, tax or rounding.

#### Scenario: Product gift summary
- **WHEN** a product gift has a valid value
- **THEN** the explanation reads “Covers the plushie, shipping & tax, rounded up to the nearest $5. Every dollar stays part of the gift — any leftover can be spent at budsies.com.”
- **AND** the action is followed by “Arrives by email in minutes — or on the date you choose.”

#### Scenario: Amount and undrawn states
- **WHEN** an amount is selected, or a selected chip, Other amount field/error, commission summary, loading or error state has no V5 frame
- **THEN** that state follows V5's page-local visual language while retaining existing behavior
- **AND** an amount explanation reads “Good for anything they dream up at budsies.com: Budsies, Selfies, puppets, pillows and more.”
- **AND** a commission summary names the gift and reads “Our most detailed plushie — custom pattern, specialty furs, progress photos and two rounds of changes included.”

#### Scenario: Other amount feedback does not stretch price chips
- **WHEN** the buyer selects Other amount and its input or validation error is visible
- **THEN** all price chips retain their normal height
- **AND** the custom amount field and its error sit next to or below the chips without stretching them at desktop or mobile widths

### Requirement: Personalization layout and copy

Step 2 SHALL place Live card preview and Choose a design before the form on mobile and in its left column on desktop. The form SHALL follow V5's field order, plain delivery radio list, time-zone help, short editable recap, balance line and Add to Cart action. Existing delivery sublines, including the printable-PDF promise, SHALL be removed.

#### Scenario: Form ordering and approved exceptions
- **WHEN** the buyer views step 2
- **THEN** recipient name and active recipient email precede the email-to-me control, followed by Your name, conditional Your email, Your message, delivery, recap, balance and Add to Cart
- **AND** Your email is shown only when email-to-me is checked; the hidden recipient-email field is not required
- **AND** the counter shows `<count> / 240`, not the mockup's `/ 80`
- **AND** delivery shows Right after checkout, Christmas morning with the configured Magento delivery time when available, and Pick a date when available, preserving the existing eligibility rules
- **AND** the Christmas label is “Christmas morning (Dec 25, {time})”, formatting Magento's time in 12-hour lowercase form without a space: `07:00` → `7am`, `07:30` → `7:30am`, `13:30` → `1:30pm`, `00:00` → `12am`
- **AND** no delivery-option subtitle or printable-PDF claim is shown

#### Scenario: Short recap for every gift kind
- **WHEN** the buyer chooses one unupgraded Budsie, two upgraded Selfies, one commission or a $100 amount
- **THEN** the recap respectively reads “Your gift: 1 Budsie · no upgrades”, “Your gift: 2 Selfies · popular upgrades”, “Your gift: 1 Specialty Commission” or “Your gift: $100 gift card”
- **AND** Edit and the top back link return to step 1 with all choices retained

### Requirement: Recipient-aware text

Delivery heading, time-zone label/help and balance line SHALL use the entered recipient name, updating when it changes. Empty names SHALL use neutral they/their wording rather than an example person's name. The message field SHALL use the approved gift-specific example text below, replacing the previous examples without changing its 240-character limit.

#### Scenario: Name entered then cleared
- **WHEN** the buyer enters Sofia
- **THEN** the copy includes “When should Sofia get it?”, “Sofia's time zone” and “We’ll use it for Christmas morning and scheduled dates. Change it if Sofia lives somewhere else.”
- **AND** the desktop balance line reads “Sofia gets the full balance — any leftover can be spent on anything at budsies.com.”, while mobile includes the value: “Sofia gets the full {value} balance — any leftover can be spent on anything at budsies.com.”
- **AND** clearing the name changes these to “When should they get it?”, “Their time zone”, the same help with “they live somewhere else” and the corresponding balance line beginning “They get the full …”
- **AND** the preview and stored names remain the buyer's literal text

#### Scenario: Approved gift-specific message examples
- **WHEN** the buyer views an empty message field for the selected gift
- **THEN** Budsie and Specialty Commission show “Merry Christmas, sweetie! Can't wait to see what you draw. Love you!”
- **AND** Selfie shows “Merry Christmas, sweetie! Can't wait to see which photo you pick. Love you!”
- **AND** an amount gift shows “Merry Christmas, sweetie! Can't wait to see what you create. Love you!”
- **AND** these same examples apply at every quantity; they are field hints, never submitted or substituted for the card preview's empty-message placeholder

### Requirement: Mobile controls follow the V5 callouts

Mobile SHALL use the shorter Build / Personalize step labels, ← Back and “Email it to me — I'll give it in person”. Its fixed bottom bar SHALL show Gift card value, the current value and NEXT or ADD TO CART, while retaining the regular in-flow action. The preview jump SHALL sit after the message counter, before delivery.

#### Scenario: Mobile navigation and detected zone
- **WHEN** a buyer uses either step at 375 px
- **THEN** the fixed bar matches the V5 callout for that step and does not obscure the final controls
- **AND** step 2 shows “↑ See your card preview” after the counter and it scrolls to the existing preview without losing input
- **AND** an offered time zone selected from the browser is marked “· detected”; a manually changed selection is not falsely marked as browser-detected

#### Scenario: Wrapped detected time-zone label
- **WHEN** a browser-detected Magento time-zone label wraps onto two lines at 375 px
- **THEN** the complete label and “· detected” remain readable without clipping or overlapping the dropdown arrow
- **AND** the dropdown remains operable and the Magento label is not shortened or renamed to make it fit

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

### Requirement: Final content is prepared before release

The final top/bottom Storyblok content SHALL first be built in space `240095`, “Budsies - Staging”, and delivered as a stories/artwork export with transfer instructions. Before release, the live-read space SHALL hold the final content. Every write there, including asset uploads, copies, drafts and publication, SHALL be performed or explicitly approved by the operator as a production step.

#### Scenario: Coordinated release preparation
- **WHEN** the Christmas page is prepared for release
- **THEN** its staging content has been published, synced to the local Storyblok index and visually checked against V5
- **AND** the staging export/instructions cover the required live component schemas, asset re-upload/relinking and copying/drafting/publishing both stories
- **AND** the operator performs or explicitly approves those production writes so both final blocks are ready in the live-read space before release
- **AND** the FAQ's fee/expiry facts have been confirmed for production by Frankie before publication
- **AND** no Magento design renaming, reordering or reassignment is needed for this page
