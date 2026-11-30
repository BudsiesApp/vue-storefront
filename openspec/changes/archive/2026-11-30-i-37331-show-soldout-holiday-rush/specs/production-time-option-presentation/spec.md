# Spec Delta

## MODIFIED Requirements

### Requirement: Standard is the initial production-time selection
The storefront SHALL select Standard when a production-time customization has no selected value. Outside Holiday mode, it SHALL retain any selected value valid and visible for the resolved mode; this change SHALL NOT introduce sold-out selection fallback there. In Holiday mode, it MUST defer defaulting and reconciliation until browser location and applicable saved customization restoration are ready; only in that mode SHALL it retain a selected value only when it has a selectable, non-sold-out card for the resolved location, and select Standard when the ready selection is empty, missing or sold out. A display-only Holiday Rush card SHALL NOT validate a Holiday-mode selection. Loading SHALL NOT clear or replace an existing selection, and a temporarily empty card list SHALL NOT trigger reconciliation.

#### Scenario: New product configuration has no production-time value
- **WHEN** the production-time customization is available and its selection is empty, with browser location and saved customization restoration complete for Holiday mode
- **THEN** the storefront selects the Standard option

#### Scenario: Existing upgrade selection is restored
- **WHEN** a product outside Holiday mode is loaded with a Rush or Super Rush value that is valid and visible for the resolved mode
- **THEN** the storefront retains that selected option

#### Scenario: Selectable Holiday upgrade selection is restored
- **WHEN** a product in Holiday mode is loaded with a Rush value having a selectable, non-sold-out card for the ready location after draft restoration settles
- **THEN** the storefront retains that selected option

#### Scenario: Non-Holiday restored sold-out Rush stays selected
- **WHEN** a product outside Holiday mode restores a valid and visible Rush value whose card has zero slots
- **THEN** the existing selection is retained with its existing disabled card, without a new fallback to Standard

#### Scenario: Location change invalidates the selected upgrade
- **WHEN** a customer changes the ready Holiday location and the selected upgrade has no selectable, non-sold-out card in the new location
- **THEN** the storefront selects the Standard option for the new location

#### Scenario: Holiday data is not ready
- **WHEN** SSR, initial hydration, persisted shipping-country loading or applicable saved-form restoration is in progress
- **THEN** the Holiday widget does not default, clear, overwrite or persist a replacement for an existing production-time selection
- **AND** a temporarily empty or incomplete visible-options list is not treated as evidence that the selection is invalid

#### Scenario: Shipping country and saved selection arrive in either order
- **WHEN** a valid saved Holiday Rush selection and its applicable persisted shipping country become available asynchronously in either order
- **THEN** the storefront waits for both readiness boundaries and retains that Rush selection without an intervening Standard replacement

#### Scenario: Location update preserves a shared valid Rush value
- **WHEN** the ready Holiday location changes and the selected Rush value is selectable and not sold out in both locations, including records sharing the same underlying SKU
- **THEN** the selected value remains unchanged while its displayed terms update to the new location

#### Scenario: Unreadable saved data preserves a valid current selection
- **WHEN** saved customer or applicable saved-form data cannot be read and the current production-time selection remains valid for the resolved fallback location
- **THEN** the storefront retains that selection without an intervening Standard replacement
- **AND** failed reads do not keep selection reconciliation pending indefinitely

#### Scenario: Location switch makes the selected Rush sold out
- **WHEN** a ready Holiday location switch leaves the selected Rush with a zero-slot regular card in the new location
- **THEN** the storefront selects Standard even though that Rush value still has a visible card

#### Scenario: Restored Rush is sold out
- **WHEN** location and draft restoration settle in Holiday mode with a selected Rush whose only selectable-kind card has zero slots
- **THEN** the storefront selects Standard

#### Scenario: Pre-cutoff Holiday Rush restores as regular Rush
- **WHEN** a saved Holiday Rush value restores after cutoff in Holiday mode and a regular Rush card with the same underlying value has slots available or no capacity count
- **THEN** the regular Rush card is selected without changing the saved underlying value
- **AND** the sold-out Holiday Rush card is not selected

### Requirement: Production-time upgrades use reverse turnaround order in every layout
The production-time widget SHALL display named cards by configured turnaround time from longest to shortest, producing Standard, Rush, and Super Rush outside Holiday Period mode when all are available. In Holiday Period mode before a location's cutoff, it SHALL display Standard followed by applicable Holiday Rush when both are available. For post-cutoff rows with equal turnaround times, the Holiday card SHALL precede the regular card, producing Standard, sold-out Holiday Rush, and regular Rush for the post-cutoff contract. Both modes MUST render correctly when fewer cards are available, on desktop and mobile.

#### Scenario: All three production-time options are available
- **WHEN** Standard, Rush, and Super Rush are available outside Holiday Period mode
- **THEN** the widget displays them from longest to shortest turnaround as Standard, Rush, and Super Rush in every layout

#### Scenario: Super Rush is unavailable for the product
- **WHEN** only Standard and Rush are available outside Holiday Period mode
- **THEN** the widget displays both options without an empty Super Rush position

#### Scenario: Two Holiday options are available
- **WHEN** Standard and one Holiday Rush option apply to the selected location before its cutoff
- **THEN** the widget displays Standard followed by Holiday Rush in every layout

#### Scenario: Post-cutoff Rush cards share a turnaround time
- **WHEN** the selected location has regular Standard and both sold-out Holiday Rush and regular Rush with equal turnaround times
- **THEN** the widget displays Standard, sold-out Holiday Rush, and regular Rush in that order on desktop and mobile

### Requirement: Production-time cards use duration-first shipping information
Outside Holiday Period mode, each displayed card SHALL show a bold first line containing the duration followed by the option name and a muted second line containing its calculated ship date. Within Holiday Period mode, a row with `is_holiday_offer: false` SHALL use that same regular presentation, using the row's name. A row with `is_holiday_offer: true` or without the field SHALL retain Holiday presentation: “In time for Christmas” when `is_in_time_for_christmas` is true and “After Christmas” otherwise, without a duration, calculated ship date, or Domestic or International label. The optional field SHALL NOT enable Holiday presentation outside Holiday Period mode.

#### Scenario: Configured turnaround time is presented
- **WHEN** an available option has a configured turnaround time outside Holiday Period mode
- **THEN** its card displays that duration before the option name and the corresponding target ship date below it

#### Scenario: Configured turnaround time changes
- **WHEN** an option's configured turnaround time changes outside Holiday Period mode
- **THEN** the card reflects the updated duration and target ship date without relying on a hard-coded value

#### Scenario: Holiday promise is presented
- **WHEN** an option with `is_holiday_offer: true` or without the field is displayed in Holiday Period mode
- **THEN** its card displays the promise determined by `is_in_time_for_christmas` and no duration, calculated ship date, or location qualifier

#### Scenario: Post-cutoff Standard and Rush use regular wording
- **WHEN** the Holiday widget displays Standard and Rush rows with `is_holiday_offer: false`
- **THEN** their titles use “{weeks} Week {optionName}” with the row's name and configured duration, and their subtitles use “Ships {date}” with the calculated ship date
- **AND** neither card shows “After Christmas” or “In time for Christmas”, even when the shared option value retains a Holiday name

#### Scenario: Mixed destination phases are displayed independently
- **WHEN** the ready customer switches from post-cutoff US rows to international rows still in Holiday Rush phase
- **THEN** the cards change from mixed regular/Holiday presentation to the current international Holiday presentation without a reload

#### Scenario: Responses predate the new field
- **WHEN** returned rows omit `is_holiday_offer`
- **THEN** each mode retains its existing wording: Holiday promises in Holiday mode and duration plus ship date outside it

### Requirement: Existing production-time commercial and availability behavior is retained
The storefront SHALL preserve production-time prices and submit selected underlying option values unchanged. Regular cards, including rows with `is_holiday_offer: false` in Holiday mode, SHALL retain existing prices, slot counts, sold-out disabling and selection interaction. Missing capacity SHALL mean “Always Available”; zero SHALL mean “Sold out”; one SHALL use “Only 1 slot left”; other positive counts SHALL use “Only {count} slots left”. Null `slots_left` and null `is_holiday_offer` SHALL be accepted as missing metadata, without rejecting the row or preventing Rush options from loading; only supplied, non-null values of the wrong type SHALL fail these optional-field checks. Holiday rows with zero slots SHALL stay hidden except in a post-cutoff location, where the sold-out Holiday Rush card SHALL be shown as display-only. Available Holiday Rush SHALL retain its existing holiday-spots wording. “Sold out” SHALL take precedence over Holiday count wording. “Fastest available” SHALL be awarded only among cards the customer can select.

#### Scenario: A production-time upgrade is sold out
- **WHEN** a regular option has no remaining slots, outside Holiday mode or as a regular row within it
- **THEN** it remains visibly sold out and cannot be selected

#### Scenario: A Holiday option is unavailable
- **WHEN** a Holiday row has zero slots and its selected location contains no row explicitly marked `is_holiday_offer: false`
- **THEN** that Holiday card is not displayed

#### Scenario: Holiday Rush has customer-facing slots
- **WHEN** an available Holiday Rush option has a customer-facing slot count
- **THEN** its card retains “Only {count} holiday spots left at this price” with the returned count

#### Scenario: Customer selects a production-time upgrade
- **WHEN** the customer selects an available Rush option
- **THEN** its existing price and underlying checkout value are retained

#### Scenario: Production-time widget is rendered responsively
- **WHEN** the widget is displayed on desktop or mobile on Budsies or Petsies
- **THEN** it retains the ordering required by its mode and usable selection controls

#### Scenario: Sold-out Holiday Rush is displayed after cutoff
- **WHEN** a post-cutoff location returns Holiday Rush with zero slots and a regular Rush row sharing its SKU
- **THEN** Holiday Rush keeps its Holiday name, “In time for Christmas” and existing option price, with the existing disabled/muted sold-out styling and “Sold out” availability text
- **AND** it has no holiday-spots text or “Fastest available” badge and cannot be selected or focused for selection
- **AND** selecting regular Rush never checks or visually selects the Holiday card

#### Scenario: Regular Rush capacity is available or absent
- **WHEN** post-cutoff regular Rush has positive slots or omits capacity fields
- **THEN** its regular slots text or “Always Available” is shown, with no holiday-spots text
- **AND** the customer can select it and add the product using its real `basic_rush*` upgrade

#### Scenario: Sold-out cards do not win the fastest badge
- **WHEN** sold-out Holiday Rush and regular Rush share the fastest turnaround and regular Rush is selectable
- **THEN** only regular Rush receives “Fastest available”
- **AND** if regular Rush is also sold out, neither sold-out card receives the badge

#### Scenario: Display-only card never becomes customization data
- **WHEN** the widget shows Holiday Rush and regular Rush sharing an underlying option value
- **THEN** prices, defaults, saved customization and cart submission still use the existing option value, with no new placeholder value or identifier

#### Scenario: Null optional metadata behaves as absent
- **WHEN** an otherwise-valid Rush response row supplies null for `slots_left`, `is_holiday_offer`, or both
- **THEN** the row is accepted and Rush loading continues as with the corresponding fields omitted
- **AND** null capacity has the existing no-capacity meaning and a null Holiday flag does not mark the row as regular or make its location post-cutoff

### Requirement: Holiday options are filtered by location and phase
In Holiday Period mode, the storefront SHALL retain an underlying SKU while preparing customization values whenever any returned row for that SKU is regular (`is_holiday_offer: false`) or a Holiday row has slots available or no capacity count. Regular zero-slot rows SHALL NOT remove their SKU. Displayed cards SHALL be derived from the selected location's rows, without collapsing distinct Holiday and regular rows sharing a SKU. A location is post-cutoff when its own rows include `is_holiday_offer: false`; only there SHALL zero-slot Holiday Rush remain visible as a sold-out card. Before location readiness, the widget SHALL show neutral loading instead of country-dependent options. Once ready, cards MUST retain the required ordering and remain usable on desktop and mobile.

#### Scenario: Standard meets the selected location cutoff
- **WHEN** the location is ready and the API supplies an available Holiday Standard record with `is_in_time_for_christmas: true` and no Holiday Rush record for that location
- **THEN** the widget displays only the Standard option with that promise

#### Scenario: Only Holiday Rush meets the selected location cutoff
- **WHEN** the location is ready and the API supplies Holiday Standard with `is_in_time_for_christmas: false` and one available Holiday Rush record with `is_in_time_for_christmas: true` for that location
- **THEN** the widget displays Standard followed by that Holiday Rush option

#### Scenario: Holiday Rush is closed
- **WHEN** the location is ready, none of its rows is explicitly regular, and the API supplies Holiday Standard with no available Holiday Rush for that location
- **THEN** the widget displays only Standard, including when another location has slots on the shared Rush SKU

#### Scenario: Other-location records are returned
- **WHEN** the location is ready and the API response also contains records for the other location
- **THEN** none of those other-location records is displayed or makes the current location count as post-cutoff

#### Scenario: Location variants share a Rush SKU
- **WHEN** the location is ready and domestic and international Holiday Rush records share a SKU
- **THEN** the widget displays the text and terms from the selected location's record while retaining the shared underlying option-value ID

#### Scenario: Post-cutoff rows share a Rush SKU
- **WHEN** the selected location returns regular Standard, zero-slot Holiday Rush and regular Rush with the same SKU as Holiday Rush
- **THEN** both Rush cards are shown from their respective rows, regardless of response order
- **AND** the widget stays in Holiday mode with its working location selector

#### Scenario: Both Rush rows have zero slots
- **WHEN** the selected post-cutoff location returns zero slots on both Holiday Rush and regular Rush
- **THEN** the underlying Rush value is retained and both sold-out cards are shown, with neither selectable

### Requirement: Holiday alteration options follow the owning order destination
On order-history alteration forms, the storefront SHALL offer only Holiday Production Time choices applicable to the owning order's shipping destination, using Magento's domestic/international classification. Both the order-history list and single-item customize-upgrades entry point SHALL use that order, not browser location, a saved checkout country, or another order. After destination filtering, a regular row (`is_holiday_offer: false`) SHALL take precedence over a Holiday row sharing its SKU, regardless of response order. The form SHALL offer that regular Rush using its regular row name, subject to existing purchased-option and other eligibility rules. It SHALL preserve current rendering without displaying slot counts or a display-only sold-out Holiday card. The existing underlying option identity and price SHALL be preserved.

#### Scenario: International cutoff has passed while domestic Rush remains open
- **WHEN** a Holiday alteration bundle has domestic Rush available but no international Rush record after the international cutoff
- **THEN** an international order's alteration form does not offer Rush
- **AND** a domestic order's form still offers that Rush when other existing eligibility rules permit it

#### Scenario: Domestic cutoff has passed while international Rush remains open
- **WHEN** a Holiday alteration bundle has international Rush available but no domestic Rush record after the domestic cutoff
- **THEN** a domestic order's alteration form does not offer Rush
- **AND** an international order's form still offers that Rush when other existing eligibility rules permit it

#### Scenario: Domestic cutoff supplies regular Rush alongside sold-out Holiday Rush
- **WHEN** a domestic order's bundle returns domestic regular Rush and sold-out Holiday Rush sharing a SKU after cutoff, while international Holiday Rush remains open
- **THEN** both alteration entry points offer the domestic regular Rush with its regular name, regardless of which domestic row arrives first
- **AND** an international order still uses its own Holiday Rush row and terms
- **AND** neither form displays a slot count or an extra sold-out Holiday card

#### Scenario: Orders share an alteration bundle
- **WHEN** domestic and international orders using the same alteration bundle appear together or are visited consecutively through list and single-item entry points
- **THEN** each form independently retains only its own destination's choices
- **AND** preparing one order's choices does not remove choices from the shared product or another order's form

#### Scenario: Browser location differs from the order destination
- **WHEN** browser location or saved checkout country differs from the viewed order's shipping destination
- **THEN** the alteration form uses the order's shipping destination without a destination toggle
- **AND** it does not overwrite saved checkout country or product-page location selection

#### Scenario: Order has no shipping address or country
- **WHEN** an available order has a null or absent shipping address or no shipping country
- **THEN** both alteration entry points classify it as international, matching Magento, without throwing an error
- **AND** that order does not prevent other orders' alteration forms from rendering their own choices

#### Scenario: Location presentations share an underlying Rush option
- **WHEN** domestic and international Holiday records share a Rush SKU
- **THEN** the order's form uses only its destination's preferred record and label
- **AND** selecting it keeps its original customization value, bundle selection and price

### Requirement: Order-specific filtering preserves unaffected Production Time flows
The storefront SHALL preserve regular-purchase location toggles and Holiday timeline behavior except for the specified post-cutoff presentation and sold-out reconciliation changes, non-Holiday alteration choices, and existing price/submission handling on Petsies, Budsies and Education. Alteration labels SHALL remain as before except that an explicitly regular row takes precedence over a Holiday row sharing its SKU. Alteration forms SHALL retain their current rendering with no slot-count display, and slot counts SHALL NOT exclude or disable otherwise-eligible options. Destination-specific availability SHALL NOT require enabling timeline presentation or adding server-side cutoff validation.

#### Scenario: Regular purchase uses its Holiday location toggle
- **WHEN** a customer changes a regular-purchase product page's Holiday destination toggle
- **THEN** ready-location filtering and selectable-card reconciliation apply
- **AND** no viewed order's shipping destination restricts that page

#### Scenario: Alteration bundle has no active Holiday membership
- **WHEN** an alteration bundle is unassigned to a Holiday group or outside its active group window and receives ordinary Production Time data
- **THEN** its existing options, labels, slot behavior and submission are preserved for domestic and international orders

#### Scenario: Holiday Rush count is zero on an alteration form
- **WHEN** Rush otherwise applies to the order's destination and the alteration form receives a zero Holiday slot count
- **THEN** this change does not introduce slot-count-based exclusion or disablement
- **AND** the form retains its existing rendering without a slot-count display

#### Scenario: Regular Rush count is zero on an alteration form
- **WHEN** post-cutoff regular Rush has zero slots and otherwise satisfies the order's existing alteration eligibility rules
- **THEN** the regular Rush remains listed with its regular name, independent of row order, without a slot-count display
- **AND** zero slots do not introduce exclusion or disablement on that form

#### Scenario: The order's Holiday cutoff passes while the page stays open
- **WHEN** an alteration form remains open across a cutoff without a normal data refresh
- **THEN** this change adds no timer or server-side rejection mechanism
- **AND** the next normal load uses the currently exported destination-specific choices
