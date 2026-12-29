# Spec Delta

## ADDED Requirements

### Requirement: Optional memorial answer for every Petsies gift

Step 1 SHALL start with one optional “Is this gift for someone who has lost a pet?” question above “Already have a budget in mind?” for every product, preset and custom amount. Neither Yes nor No SHALL be preselected. Buyers SHALL be able to skip it or switch between answers without a separate clear control. Both submit actions SHALL send the current answer independently of any builder choices.

#### Scenario: Skip the question
- **WHEN** a buyer proceeds without answering on any path
- **THEN** the buyer can personalize and submit an otherwise valid card with `budsies_gift_card_memorial_answer: "unanswered"`
- **AND** neither option is selected on returning to step 1

#### Scenario: Answer on one path and buy on another
- **WHEN** the buyer answers Yes and changes product, switches amount paths or returns via Back or Edit
- **THEN** the question stays first with Yes selected even on products without keepsakes, and the buyer can switch to No
- **AND** either submit action sends the latest answer as `yes` or `no` even without upgrades
- **AND** presets and valid custom amounts stay exact without upgrades or builder choices whatever the answer

## MODIFIED Requirements

### Requirement: Petsies upgrade selection

Each upgrade SHALL start off with its own switch, name, catalog image, per-unit price and gift-oriented description. Eligibility depends on product and size; memorial upgrades also require Yes. For two or more eligible upgrades, “Add our most popular upgrades” SHALL be checked exactly when all eligible upgrades are on. Turning it on SHALL enable those upgrades without changing hidden preferences. Turning it off SHALL clear every preference. Individual switches SHALL remain independent.

#### Scenario: Eligible upgrades by variant
- **WHEN** a buyer browses the Petsies products
- **THEN** Forevers 16" and 24" offer Sneak Peek + Design Guarantee, Toe Beans and Weighted Plush
- **AND** these regular upgrades use current catalog prices and remain independent of the memorial answer
- **AND** Forevers 10" offers Sneak Peek + Design Guarantee and Weighted Plush, and Huggables offers its own Sneak Peek and Weighted Plush
- **AND** Golf Head Covers shows only its individual Sneak Peek switch, without “Add our most popular upgrades”

#### Scenario: Offer the selected product's memorial options
- **WHEN** the buyer answers Yes for a calculated gift
- **THEN** all three Forevers sizes append Memory Pocket (`memory_pocket`) then Heartbeat Sound Insert (`heartbeat_insert`) after Weighted Plush in the existing list
- **AND** Huggables lists exactly Sneak Peek, Weighted Plush, Heartbeat Sound Insert in that order; the other four products add neither keepsake
- **AND** these upgrades start off and can be combined freely with each other and regular upgrades
- **AND** the catalog supplies the applicable options and current SKU prices; answering alone adds no cost or upgrade code even if all regular upgrades were selected
- **AND** the full set price includes all eligible upgrades per unit while only selected eligible upgrades contribute to goods, taxes, rounded value and saved codes; memorial options do not change shipping
- **AND** the page explains that upgrades help estimate the gift and the recipient can use the full balance on any product

#### Scenario: Expand and adjust a previously selected set
- **GIVEN** a Forevers buyer enabled “Add our most popular upgrades” before answering
- **WHEN** the buyer chooses Yes
- **THEN** the shortcut becomes unchecked, the selected count and full set price reflect the expanded set and the current selections and estimate stay the same
- **AND** turning the shortcut on selects the full set once; switching off Memory Pocket removes only its contribution and unchecks the shortcut
- **AND** the breakdown, rounded gift value, mobile bar, preview, recap, submitted amount and upgrade codes follow the active selections

#### Scenario: Remove memorial suggestions
- **WHEN** the buyer changes Yes to No
- **THEN** all memorial preferences clear, including hidden ones, and the estimate, recap, saved codes and full set return to regular upgrades only, as for an unanswered question
- **AND** regular preferences remain intact and another Yes cannot reactivate a previously selected keepsake

#### Scenario: Explain the new upgrades as gifts
- **WHEN** the buyer reads the eligible upgrade descriptions
- **THEN** Toe Beans describes silicone paw pads and explains that the recipient chooses the color when ordering the plush
- **AND** Weighted Plush describes a sewn-in insert that gives the plush a heavier feel when hugged, without promising a specific weight

#### Scenario: Adjust the shortcut selection
- **WHEN** the buyer turns on “Add our most popular upgrades” for Forevers 16" without answering and then turns off Sneak Peek
- **THEN** Toe Beans and Weighted Plush stay on, and the shortcut turns off
- **AND** turning Sneak Peek back on individually turns the shortcut back on
- **AND** turning the shortcut off clears all three
- **AND** selecting Toe Beans alone and then turning the shortcut on selects all three without charging twice

#### Scenario: Change size or product
- **WHEN** the buyer selects all three regular upgrades on Forevers 24" without answering and switches to Forevers 10" or Huggables
- **THEN** Sneak Peek and Weighted Plush stay selected and the shortcut stays on; Toe Beans is hidden, uncharged and absent from the recap and saved codes
- **AND** Sneak Peek uses the current product's name, description, price and code, including when switching to Golf Head Covers
- **AND** Forevers describes Sneak Peek + Design Guarantee, Golf describes the finished cover preview and revisions, and Huggables distinguishes the finished plush preview from its included artwork preview

#### Scenario: Turning the shortcut off clears hidden preferences
- **GIVEN** the buyer selected all three regular upgrades on Forevers 24" without answering and switched to Huggables, where Toe Beans is hidden
- **WHEN** the buyer turns off “Add our most popular upgrades” and returns to Forevers 24"
- **THEN** all three upgrades and the shortcut are off, with no upgrade charge, recap names or saved upgrade codes

#### Scenario: Turning the shortcut on selects only currently eligible upgrades
- **GIVEN** all upgrades are off on a new Forevers 10" gift
- **WHEN** the buyer turns on “Add our most popular upgrades” and switches to Forevers 16" or 24"
- **THEN** Sneak Peek and Weighted Plush stay on, but Toe Beans and the shortcut are off
- **AND** Toe Beans contributes no charge, recap name or saved code until selected

#### Scenario: An individual edit does not clear other preferences
- **GIVEN** the buyer selected all three regular upgrades on Forevers 24" without answering and switched to Huggables
- **WHEN** the buyer turns off Weighted Plush individually and returns to Forevers 24"
- **THEN** Sneak Peek and Toe Beans stay selected, while Weighted Plush and the shortcut are off

#### Scenario: Switch to a product without upgrades
- **WHEN** the buyer chooses Pajamas, Pet Pillows, Pet Photo Blankets or an amount after selecting upgrades
- **THEN** no upgrade controls, line, charge or recap names appear; product gifts save an empty upgrade list and amount gifts omit builder choices
- **AND** returning to an eligible product restores the individual preferences, as does returning from personalization, unless the buyer cleared them

### Requirement: Assigned designs and two-step live preview

The picker SHALL show all product 740 designs as named thumbnails without a count limit, in Magento order except for Petsies after Yes. The default SHALL be the first design in picker order. Changing gift kinds alone SHALL preserve the selection. Both previews SHALL use the selected template's rendering contract, live USD value and personal-field placeholders. Selected-product catalog failure MAY hide the step 1 summary/preview.

#### Scenario: Placeholder becomes personal text
- **WHEN** either step's preview is rendered before personalization
- **THEN** its preview shows placeholders for empty recipient, message and sender fields
- **AND** editing/clearing a field in step 2 immediately replaces/restores only its placeholder in either step
- **AND** returning to step 1 retains the text; placeholders are never submitted as personal text

#### Scenario: New design IDs and safe text
- **WHEN** product 740 lists unfamiliar design IDs and the buyer edits a name/message or changes design/value
- **THEN** exactly those designs are offered without an ID allowlist and preview updates at the indexed positions/styles and exported rendering profile
- **AND** buyer markup-like input remains inert text
- **AND** the picker preserves the complete assigned list and Magento titles, in Magento order unless Petsies prioritizes memorial designs

#### Scenario: Complete Admin titles
- **WHEN** an assigned design has a long Admin title
- **THEN** its full title is shown, wrapping within the picker as needed rather than shortening, renaming or truncating it
- **AND** a later Admin title change is reflected once the updated catalog data reaches the page, without a frontend release

### Requirement: Petsies personalization and delivery

Only after Yes SHALL Petsies show `is_memorial: true` designs first, preserving order within each group. Selection SHALL follow the first design in picker order until a manual pick. Answer changes SHALL preserve any manual pick, including the current design. Both previews, the picker and either submit action SHALL share the selection. Both steps SHALL share value and personal fields. Delivery SHALL follow Petsies settings and the constructor's scheduling rules.

#### Scenario: Update the live preview before a manual pick
- **GIVEN** Magento lists A, B, C, D with B and D marked and the unanswered gift previews A
- **WHEN** the buyer answers Yes in step 1
- **THEN** the step 1 preview immediately shows B and step 2 shows B selected and previewed in the order B, D, A, C
- **AND** both previews honor `gift-card-preview-rendering` on calculated, preset and custom amount paths
- **AND** returning without picking a design and answering No restores A in both previews and the order A, B, C, D
- **AND** answering Yes again and submitting without a manual pick sends B

#### Scenario: No marked design
- **WHEN** the buyer answers Yes with no assigned design marked as memorial
- **THEN** the order stays the same and both previews keep showing the selected design; a missing flag counts as unmarked

#### Scenario: Explicitly choose the automatic selection
- **GIVEN** Yes automatically selected the first memorial design B instead of the usual first design A
- **WHEN** the buyer activates B in step 2, returns via Edit and answers No
- **THEN** A appears first again but B stays selected in the picker, both previews and the submitted card

#### Scenario: Choose another design
- **WHEN** the buyer picks C, uses Back and changes the answer from Yes to No and back to Yes
- **THEN** the picker reorders each time while both previews, the selected thumbnail and the submitted card keep C

#### Scenario: Choose a design without cropping
- **WHEN** the buyer browses the design picker on desktop or mobile
- **THEN** each thumbnail shows the complete design in its exported proportions, including wide 580 × 259 cards
- **AND** the selected design has a visible border that follows selection, and keyboard navigation shows a separate focus ring without shifting the layout

#### Scenario: Edit and return
- **WHEN** a buyer selects an assigned design, enters names and a message, then uses Back or Edit
- **THEN** both previews reflect that design's actual dimensions, field positions, personal text and USD value, with placeholders for empty fields and no generated coverage sentence
- **AND** changing the gift or answer and advancing again preserves the design and both steps' inputs, without relying on fixed design IDs, names or counts

#### Scenario: Personal fields and address switch
- **WHEN** the buyer personalizes the gift
- **THEN** both names are required, sender prefill respects typed edits, and the optional message has a 240-character limit and counter
- **AND** only checking “Email it to me instead” replaces Recipient email with Your email; only the visible address is required, validated and used for card delivery

#### Scenario: Send the card
- **WHEN** the buyer chooses delivery and submits from the form or mobile bar
- **THEN** Right after checkout is the default and only choice without valid scheduling settings; otherwise Pick a date and eligible Christmas morning use the configured time, recipient calendar day and required zone
- **AND** both actions use the same validation, first-error navigation and pending lock; success opens the cart and failure keeps the completed form visible with feedback

### Requirement: Stable cart identity and quantity-only updates

Cards with different amounts, personalization, designs, delivery modes, builder choices or memorial answers SHALL remain distinct. Otherwise-identical scheduled cards MAY merge despite different dates/zones. Cart quantity changes SHALL preserve stored choices, memorial answer, value and schedule.

#### Scenario: Round-trip and distinct choices
- **WHEN** Magento returns equivalent amount and builder choices with a nonempty date in any format and no scheduling flag
- **THEN** the card remains one scheduled line; different choices or immediate/scheduled mode remain distinct, and cards without choices remain supported

#### Scenario: Accepted scheduled-date merging
- **WHEN** otherwise-identical scheduled cards differ only by chosen date or zone
- **THEN** they may merge into one line with one stored date/zone; no new identity discriminator is required

#### Scenario: Existing line quantity update
- **WHEN** an otherwise identical gift card is added again or its cart quantity changes
- **THEN** only cart quantity is sent, preserving the stored amount, schedule, answer and builder quantity per card

#### Scenario: Memorial answers survive cart reconciliation
- **WHEN** otherwise identical Petsies cards carry `yes`, `no` and `unanswered` in `product_option.extension_attributes.budsies_gift_card_memorial_answer`
- **THEN** each matches only its own returned line after reload without another add, including for preset and custom amounts without builder choices
- **AND** the cart can name selected memorial upgrades from saved codes, but neither cart nor checkout displays the answer and checkout still omits upgrade names
- **AND** callers that omit the attribute keep their existing identity and payload
