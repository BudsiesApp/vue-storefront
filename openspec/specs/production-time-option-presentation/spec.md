# production-time-option-presentation Specification

## Purpose
TBD - created by archiving change i-36870-refine-production-time-option-display. Update Purpose after archive.
## Requirements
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

### Requirement: Holiday Period mode is explicitly configured
The storefront SHALL use the Holiday Period presentation only when the Production Time widget is configured with the Holiday Period value. When that value is absent, the storefront MUST use the regular Production Time presentation.

#### Scenario: Holiday Period value is configured
- **WHEN** a Production Time widget is configured for Holiday Period mode
- **THEN** the widget uses the location-aware Holiday option presentation

#### Scenario: Holiday Period value is absent
- **WHEN** a Production Time widget has no Holiday Period configuration
- **THEN** the widget retains its regular duration-and-ship-date presentation

### Requirement: Holiday delivery location is resolved and selectable
The Holiday widget SHALL remain neutral during SSR/initial hydration. Once the browser shipping-country attempt settles, it SHALL use persisted country when available, otherwise detected country then US, using nonblank sources. Unreadable saved data SHALL resolve via detected country/US rather than indefinite loading. Unrelated customer-data reads SHALL NOT delay resolution. The widget SHALL allow manual location changes and retain them over later automatic updates.

#### Scenario: Previously selected shipping country exists
- **WHEN** browser shipping-data loading completes and a previously selected shipping country is available
- **THEN** the widget derives its initial US or international location from that country without consulting lower-priority sources

#### Scenario: Only detected country exists
- **WHEN** browser shipping-data loading completes without a nonblank previously selected shipping country and the detected-country cookie contains a country
- **THEN** the widget derives its initial location from the detected country

#### Scenario: No customer country data exists
- **WHEN** browser shipping-data loading completes and neither a nonblank previously selected shipping country nor a detected country is available
- **THEN** the widget initializes its location as US

#### Scenario: Customer changes delivery location
- **WHEN** the customer changes the ready widget location between US and international
- **THEN** the visible Holiday options update to the selected location
- **AND** later persisted-country changes do not overwrite that manual choice

#### Scenario: Pending shipping data is distinct from absent shipping data
- **WHEN** the browser has mounted but its persisted shipping-country read has not completed
- **THEN** the widget remains neutral instead of briefly choosing the detected country or US fallback
- **AND** loading ends when that read succeeds, is absent, fails or reaches the existing storage fallback

#### Scenario: Saved country cannot be read
- **WHEN** the browser shipping-country attempt fails or reaches the existing storage fallback without a usable saved country
- **THEN** the widget resolves from a nonblank detected country or US when that is absent/blank, instead of remaining in loading
- **AND** applicable labels/options and the manual location control become available without clearing a valid current selection once any required draft removal has settled

#### Scenario: Unrelated saved customer fields do not block location
- **WHEN** the shipping-country attempt has settled but an email, name, phone, VAT or legacy-email read is still pending or has failed
- **THEN** Holiday location resolves from the available country sources without waiting for those unrelated fields

#### Scenario: Late saved-country completion follows fallback
- **WHEN** fallback has completed and an earlier storage attempt returns a late result after the customer changes location manually
- **THEN** that result does not replace the resolved manual location or reset a valid selection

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

### Requirement: Cart items use the Magento shipment promise
The cart SHALL continue to render the `shipment_promise_template` supplied for each cart item without constructing a Holiday promise on the client.

#### Scenario: Checkout refreshes an item promise for the shipping country
- **WHEN** Magento returns a recalculated `shipment_promise_template` after the checkout shipping country is submitted
- **THEN** the cart item displays that returned template

### Requirement: Ambiguous saved draft absence permits normal persistence

When a saved-draft result cannot distinguish an unreadable draft from absence, the storefront SHALL treat it as absent and allow normal persistence after readiness. It SHALL NOT add driver or read-status metadata checks to distinguish those cases. Normal saving is permitted even if it overwrites an unreadable draft; pending-read guards and valid current selection protection SHALL remain in effect.

#### Scenario: Ambiguous empty result follows ordinary absent-draft behavior
- **WHEN** draft restoration settles with a result indistinguishable from an absent draft
- **THEN** the storefront completes readiness and follows ordinary absent-draft defaulting and persistence
- **AND** ordinary saving is allowed despite the accepted risk of overwriting an unreadable draft, without a failure-specific write veto or new driver/metadata checks

#### Scenario: Valid current selection remains protected while saving is allowed
- **WHEN** draft restoration settles ambiguously as absent and the current production-time selection is valid for the ready location
- **THEN** the storefront retains that selection and allows its normal persistence
- **AND** it does not replace the valid selection with Standard merely because no saved draft was returned

### Requirement: Concurrent saved-data timeout callbacks are independent

Saved-data reads sharing a storage instance SHALL have independent timeout callbacks at the existing 800 ms duration. Each supplied callback SHALL receive the existing success/fallback result at most once; another read MUST NOT cancel or reset its timeout. The shared returned promise SHALL retain its existing contract, including remaining pending when backend work hangs; timeout SHALL NOT force its settlement.

#### Scenario: Two concurrent hanging reads keep their own deadlines
- **WHEN** two saved-data reads on the same storage instance start at different times and their backing readiness or reads never complete
- **THEN** each supplied callback independently receives the existing fallback at its own unchanged 800 ms deadline
- **AND** neither read cancels or resets the other's timeout
- **AND** returned promises retain the existing pending behavior rather than being forced to settle on timeout

#### Scenario: Completing one read leaves another timeout active
- **WHEN** concurrent reads share a storage instance and one returns successfully before the other hanging read's deadline
- **THEN** the successful read keeps its existing result and the hanging read's supplied callback still receives its fallback at its own unchanged deadline

#### Scenario: Backend completion after timeout cannot deliver a duplicate callback
- **WHEN** a backing read resolves or rejects after its callback has already received the timeout fallback
- **THEN** that callback is not invoked again and the returned promise retains its existing eventual success/error behavior

#### Scenario: Promise-only read does not cancel another read's callback
- **WHEN** a promise-only read starts while another read on the same storage instance is waiting for its timeout callback
- **THEN** the earlier callback still receives its existing fallback at its own unchanged deadline
- **AND** the promise-only read retains its existing contract without timeout-forced settlement

### Requirement: Late reads cannot restore cache invalidated by same-key mutation

A backend read started before a same-key write or removal SHALL NOT later repopulate local cache with its old result. Other keys and reads without intervening same-key mutation SHALL retain existing cache behavior. The guard SHALL preserve the original read's promise/callback contract and timeout duration and SHALL NOT add timers or draft-failure classification metadata.

#### Scenario: Timed-out read completes after removal
- **WHEN** a read times out, the same key is removed, the old backend read returns and the key is read again
- **THEN** the old result does not resurrect removed local data and the reread uses the post-removal state or existing fallback, not a cache entry restored by that old read
- **AND** the original read retains its existing returned-promise behavior

#### Scenario: Timed-out read completes after a new write
- **WHEN** a read times out, a new value is written to that key, the old backend read returns and the key is read again
- **THEN** the late result does not displace the new cached value, including an allowed falsy or memory-only value
- **AND** the reread retains existing value/fallback behavior without reviving the old cached result

#### Scenario: Unrelated mutation does not suppress ordinary cache fill
- **WHEN** a backend read completes with no intervening mutation of its key, including when a different key was written or removed
- **THEN** its ordinary cache-fill behavior and unrelated cached entries remain unchanged

### Requirement: Required draft removal stays ordered before readiness

Required draft removal SHALL stay ordered before restoration readiness and later draft saving, including after read fallback. Rejection SHALL be handled so the current flow can resume; a never-settling removal SHALL keep readiness/saving gated to prevent late deletion of new data. No timer or detached delete SHALL bypass that gate. Existing captured-key and stale-restoration guards SHALL remain.

#### Scenario: A pending delete cannot be overtaken by a new save
- **WHEN** restoration requires draft removal and that removal is still pending
- **THEN** restoration readiness and later saving remain gated rather than allowing new data to be saved ahead of the delete
- **AND** successful removal allows the current restoration flow to proceed in order

#### Scenario: Rejected draft removal releases the current flow
- **WHEN** a required draft removal rejects
- **THEN** the failure is handled, the existing operation lock is released and only the current restoration flow can resume readiness without clearing valid current selections

#### Scenario: Never-settling delete retains the accepted loading state
- **WHEN** a required draft removal never settles
- **THEN** the widget may remain loading and new saving remains gated to avoid a later delete removing newly saved data
- **AND** no timer, detached delete or early readiness release is introduced to force progress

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

### Requirement: Empty alteration Production Time sections are absent

When Holiday and destination filtering plus existing alteration-option rules leave no selectable Production Time upgrade, the order-history alteration form SHALL omit the whole Production Time section, including its heading and empty controls. Other eligible upgrades SHALL remain visible and purchasable through the existing cart flow. No replacement message SHALL be displayed.

#### Scenario: Only synthetic Standard remains after Holiday cutoffs

- **WHEN** Holiday restrictions remove Rush for the order's destination and only the non-purchasable Standard bookkeeping option remains
- **THEN** the form shows no Production Time section or heading
- **AND** a different eligible upgrade can still be selected and added to the cart

#### Scenario: Existing alteration rules remove the remaining upgrades

- **WHEN** the order's remaining Production Time choices are all excluded by existing purchased-option or availability rules
- **THEN** the form omits that customization rather than rendering its heading without choices
- **AND** unrelated customization visibility and submission remain unchanged

#### Scenario: A selectable Production Time upgrade remains

- **WHEN** the order has at least one eligible, not-already-purchased Production Time upgrade after filtering
- **THEN** the Production Time section and that upgrade remain usable
- **AND** the empty-section fix does not hide other upgrades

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
