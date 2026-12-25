# Spec Delta

## REMOVED Requirements

### Requirement: Added cart items use synchronized pricing
**Reason**: The merge could report an add after a failed cart read without any successful write. A direct add has no such outcome.
**Migration**: Use the saved line from the write or its verifying read and the shopper's added quantity under “Confirmed additions use saved line pricing”.

## ADDED Requirements

### Requirement: Confirmed additions use saved line pricing

For any product, the add action SHALL report `add_to_cart` once when the write or its single recovery pull confirms the add, without waiting for totals for analytics. The event SHALL use amounts from the confirming line, the shopper's added quantity and the added product's categories. When the saved item lacks usable amounts, the item SHALL use the tax-exclusive unit price derived from the product data and, for a bundle, from the options the customer selected.

#### Scenario: Cart restored from the server
- **WHEN** startup, reconnect, an ordinary recovery or tab confirmation read, cart recovery, or login with or without a guest cart restores lines from the server
- **THEN** the lines are restored as usual without any `add_to_cart` push or extra request

#### Scenario: Cart pulled after Re-order
- **WHEN** Re-order adds an item on the server and the resulting cart is pulled
- **THEN** the cart shows the resulting lines and quantities without any `add_to_cart` push, including for the reordered item
- **AND** tracking only the quantity actually added by Re-order is deferred to a follow-up

#### Scenario: Undiscounted product with quantity two
- **WHEN** a product with a unit price of 100 is added with quantity 2
- **THEN** the item reports `price: 100`, `discount: 0`, and `quantity: 2`

#### Scenario: Discounted taxed product
- **WHEN** a product with net price 80, gross price 96, and gross original price 120 is added
- **THEN** the item reports `price: 80` and `discount: 20`

#### Scenario: Adding to an existing line
- **WHEN** a product already in the cart is added again
- **THEN** the item reports only the added quantity

#### Scenario: Name of a selected variant
- **WHEN** a configured product retains its parent display name on the product page
- **THEN** `add_to_cart` uses the same selected-variant name as `view_cart`, without waiting for catalog hydration

#### Scenario: Existing line with no usable amounts in the write response
- **WHEN** an existing line carries an earlier item totals DTO but its successful write does not supply usable amounts
- **THEN** the event uses selected-option pricing instead of the retained DTO
- **AND** unrelated writes cannot supply its price, including writes for the same SKU with a different line identity

#### Scenario: Add rejected by the server
- **WHEN** the server rejects the added item, for example with "Provided email is not valid"
- **THEN** no `add_to_cart` event is reported

#### Scenario: Verification confirms a lost add response
- **WHEN** a shopper adds one configured unit to two, loses the response and the verifying read confirms three alongside other products
- **THEN** exactly one `add_to_cart` reports one added unit with the confirming line's price or the existing fallback
- **AND** unrelated lines, subsequent reads, tab delivery and totals emit no add events

#### Scenario: Add remains unconfirmed
- **WHEN** the pull fails, finds no matching line or finds less than the previous quantity plus the added units
- **THEN** neither the failed attempt nor a later background read reports an add

#### Scenario: Cart not found during add
- **WHEN** the add request reports the current cart missing
- **THEN** the cart is cleared with the local change, the add reports a friendly translated cart-lost error rather than the backend's raw message, and no `add_to_cart` event is reported

#### Scenario: Accepted Add while totals refresh in the background
- **WHEN** an Add to an existing or newly created quote is accepted by the item write and no pending coupon requires the Add to wait
- **THEN** the Add action completes and the event reports the write-updated price and added quantity without waiting for methods or totals
- **AND** a subsequent background 404 can clear the cart without changing the completed Add's result or event

#### Scenario: Add operation rejects before writing
- **WHEN** an add's quote creation rejects while a cart view or checkout start is waiting
- **THEN** Add processing is released when the operation settles, and the Add button is not left disabled by that rejection
- **AND** the waiting page can finish its bounded event flow with the resulting cart

#### Scenario: Add rejected locally
- **WHEN** the cart does not add the item, for example because it fails validation, including a quantity increase of a line that is already in the cart
- **THEN** no `add_to_cart` event is reported

#### Scenario: Bundle without item totals
- **WHEN** a bundle whose default child costs 80 (regular 100) is added with a selected child that costs 120 (regular 140), and the cart line has no item totals
- **THEN** the item reports `price: 120` and `discount: 20`
- **AND** product and listing events of the same bundle keep the default option prices

#### Scenario: Categories of the added product
- **WHEN** the synchronized cart line does not yet carry categories
- **THEN** the item reports the categories of the added product

## MODIFIED Requirements

### Requirement: Existing event and integration behavior is preserved

Payload updates SHALL preserve event names and firing points except for the confirmed cart actions and readiness changes in this spec. They SHALL preserve SKU, internal ID, composed variant, purchase flow, and integration-specific custom fields. Each ecommerce event SHALL clear stale `ecommerce` data immediately before its payload push, without adding new events. GTM loading through the configured script source SHALL remain supported.

#### Scenario: Confirmed removal
- **WHEN** the server confirms the shopper's deletion for the current cart
- **THEN** one `remove_from_cart` uses the line data from before removal

#### Scenario: Edit, quantity or upgrade
- **WHEN** an edit, quantity change or upgrade removal or restoration succeeds, even with a replacement line ID
- **THEN** no add or removal event fires and each upgrade action sends its existing event only after confirmation

#### Scenario: No confirmed shopper action
- **WHEN** a change fails, remains unconfirmed after a lost response, completes for a replaced cart or arrives from another tab
- **THEN** no GTM event is sent for that change

#### Scenario: Checkout funnel and purchase verification
- **WHEN** the existing checkout actions complete and an order is placed
- **THEN** `begin_checkout`, `add_shipping_info`, `add_payment_info`, and `purchase` retain their intended event counts
- **AND** each event follows an `ecommerce: null` push
- **AND** item identifiers and variants remain unchanged

#### Scenario: Customized bundle variant
- **WHEN** a customized bundle with several selected option SKUs is reported
- **THEN** `item_variant` is its composed SKU and `item_internal_id` and `purchase_flow` are reported

#### Scenario: Consumer migration and Analytics receipt
- **WHEN** the payload correction is prepared for rollout
- **THEN** Redmine notes document before/after discount, category, and email-hash shapes and retained value/currency sources, including empty/no-totals omissions and same-quote failure fallback
- **AND** GA4 DebugView verifies purchase value, shipping, tax, coupon, currency, and items

### Requirement: Cart views wait for actual cart operations

Each client-side mounted cart-page visit SHALL emit at most one `view_cart` after initial restoration and connection, and active add, connection/pull, queued cart, totals, and coupon operations have settled, including failures. The event SHALL use current items and the same-quote totals policy below. Visual loading SHALL remain independent of analytics readiness.

#### Scenario: Full reload with an applied coupon
- **WHEN** cached cart items load while the quote ID or initial cart connection is still being restored
- **THEN** no cart view is emitted in the gaps before the first pull and refresh settle
- **AND** once the operations settle successfully, one view contains the applied coupon and synchronized item prices

#### Scenario: Empty local cache with a customer's full server cart
- **WHEN** a logged-in customer's restored local cart is empty and the initial connection is still fetching their server cart
- **THEN** no empty cart view is emitted while the connection or pull is pending
- **AND** the normal business refresh makes one totals request for the resulting cart and applies the coupon, discount and totals before reporting those items without any additional analytics wait

#### Scenario: Guest-cart merge or reorder repopulates the cart
- **WHEN** login merge or reorder pulls server items into the local cart
- **THEN** the normal post-pull methods and totals refresh supplies the resulting cart without a second refresh from the pull caller

#### Scenario: Startup or connection fails
- **WHEN** initial restore or an active connection rejects
- **THEN** its operation boundary still settles and does not leave the visit waiting forever
- **AND** the view follows the same-quote totals policy with the resulting local cart

#### Scenario: Navigation and subsequent synchronization
- **WHEN** a cart page mounts with current-quote totals and no pending operations
- **THEN** it emits one cart view without an additional analytics refresh
- **AND** subsequent cart work, coupon changes, or login after a genuinely empty emitted view do not emit another view
- **AND** a new cart-page visit can emit its own view

#### Scenario: Add or coupon processing when navigating
- **WHEN** a cart or checkout page mounts while an add is still creating a quote, or a coupon operation is active
- **THEN** the event waits for that entire operation, even before the item request starts
- **AND** on success it reports the resulting items and applied totals

#### Scenario: A pulled product is still loading
- **WHEN** a pull introduces a line without catalog data and the totals response arrives first
- **THEN** neither `view_cart` nor `begin_checkout` fires while the line is being resolved
- **AND** after settlement the eligible visit reports once with each resolved product's name, internal ID, available category and applied price
- **AND** if the catalog lookup fails, the visit includes lines with reusable product data and omits unresolved new lines

#### Scenario: Metadata after shipping or catalog hydration
- **WHEN** shipping estimates change after shipping totals complete, or catalog hydration finishes before or after totals
- **THEN** metadata changes do not suppress the next cart view or checkout start
- **AND** any active shipping totals operation still completes before the event
- **AND** updating catalog or pricing data alone triggers no additional cart operation

#### Scenario: Empty cart after a prior coupon
- **WHEN** restored cart state is empty but the application previously held a cart value and coupon
- **THEN** its cart view contains `items: []` without `value` or `coupon`

#### Scenario: Server rendering or leaving before settlement
- **WHEN** a page is server rendered, or its client visit ends before event readiness
- **THEN** no cart/checkout visit event is emitted for that rendering or ended visit
- **AND** completion of a shared request later does not emit the ended visit's event

### Requirement: Visits observe business totals with a same-quote fallback

After required operations settle, cart views and checkout starts SHALL reuse successfully applied current-quote totals without making analytics-specific totals requests. Failed operations SHALL allow same-quote last-known successful totals, or local-item reporting without an invented event value or coupon. No cart or checkout event SHALL use another quote's totals or amounts restored for display.

#### Scenario: Another tab supplies refreshed totals
- **WHEN** live totals for the same cart, item IDs and quantities arrive after this tab has successfully refreshed the cart
- **THEN** the next eligible event uses the received totals and coupon, with no event triggered by receipt
- **AND** a tab without a successful refresh of its own still excludes those amounts and coupon

#### Scenario: Display cache only
- **WHEN** the first business refresh fails after stored totals were displayed
- **THEN** `view_cart`, `begin_checkout`, `add_shipping_info` and `add_payment_info` omit the cached value and coupon

#### Scenario: Failed business refresh without last-known totals
- **WHEN** the business refresh rejects or returns an error or unusable response without earlier applied totals for the current quote
- **THEN** the event is still emitted once after active work settles, using local items and no unavailable event value or coupon
- **AND** the visit makes no follow-up totals request and does not remain blocked waiting for a success

#### Scenario: Refresh fails after earlier successful totals
- **WHEN** an active refresh fails after a coupon change or another cart operation, and successful totals of the same quote exist
- **THEN** those last-known totals remain available and the visit reports them once after processing settles
- **AND** the failure does not invalidate those totals or count as a successful refresh

#### Scenario: Offline, disabled, or disconnected cart
- **WHEN** totals synchronization is offline or disabled, or the settled cart has no server connection
- **THEN** the visit makes no analytics totals request and reports local items
- **AND** it uses only available same-quote totals, without inventing missing event value or coupon

#### Scenario: Quote replaced or explicitly cleared
- **WHEN** quote B replaces quote A, or the cart is cleared
- **THEN** A's totals, coupon, and successful-totals evidence are invalidated for further reporting
- **AND** if B's business refresh fails before B has totals, the event uses local items without A's value or coupon
- **AND** committing the unchanged quote identity does not discard that quote's totals

### Requirement: Totals refreshes retain cart correctness guards

Analytics readiness SHALL track totals processing through method preparation, request completion, and synchronous application of item prices, totals, and successful refresh evidence, independently of shopper-facing busy flags. Only the latest-started refresh of the current quote still valid after shared changes SHALL apply a successful result. Missing-cart handling SHALL preserve replacement carts and defer reconnect behind active queued work without waiting on itself.

#### Scenario: Refresh in progress when the page mounts
- **WHEN** a page mounts during a forced refresh after an earlier success
- **THEN** no event is emitted in a methods/request/application gap
- **AND** after success the event contains the newly applied prices and totals
- **AND** request failure releases all busy holds

#### Scenario: Overlapping refreshes
- **WHEN** a newer totals refresh starts before an older refresh finishes
- **THEN** the older response cannot overwrite the newer refresh's totals, regardless of response arrival order
- **AND** events wait until both operations settle
- **AND** if the newer refresh fails, only a previously applied same-quote result is available for fallback; the superseded response is not promoted

#### Scenario: Late response for a replaced quote
- **WHEN** a totals request for quote A returns success, failure, or a cart-lost 404 after quote B replaced it
- **THEN** B is not cleared, and its own item prices, totals, and successful-sync evidence are unchanged by A's response

#### Scenario: Missing current cart during synchronization
- **WHEN** a totals refresh reports the current quote missing while a cart operation waits for totals
- **THEN** the quote is cleared even if a newer refresh of that same quote started
- **AND** the operation finishes, releases busy state, and reconnects afterwards without a circular wait
- **AND** a waiting event includes the deferred reconnect in the work it waits to settle

### Requirement: Checkout start waits for its entry sequence

Standard `begin_checkout` SHALL report once for an eligible mounted visit, waiting independently for checkout entry and active cart work. In-app checkout SHALL await outstanding quantity writes and handle a pending coupon before requesting checkout totals, without waiting for analytics or startup. Express-checkout triggering and its flag SHALL remain unchanged.

#### Scenario: Checkout's asynchronous idle gap
- **WHEN** checkout mounts while payment details are still being prepared and its entry refresh has not started
- **THEN** no `begin_checkout` is emitted in that idle interval, even if earlier totals exist
- **AND** after the entry operation and active work settle, it reports once using the resulting totals policy

#### Scenario: Quantity immediately followed by checkout
- **WHEN** the shopper changes quantity and enters checkout before the cart's one-second debounce runs
- **THEN** the edited quantity is sent to the server before checkout's forced totals request
- **AND** cart unmount does not cancel its only delivery or let that totals response restore the previous quantity
- **AND** `begin_checkout` reports the edited quantity and successful corresponding totals

#### Scenario: Checkout catches a running quantity write
- **WHEN** checkout starts while a quantity write from a timer or earlier flush is running
- **THEN** entry waits for that write without duplicating it and `begin_checkout` reports once after active work settles

#### Scenario: A quantity is rejected on entry
- **WHEN** the shopper enters checkout and a waiting quantity fails
- **THEN** checkout continues with confirmed quantities and reports them after entry work settles

#### Scenario: Checkout reuses its entry refresh
- **WHEN** checkout entry settles after a successful or failed refresh, or fails before its refresh
- **THEN** analytics does not initiate a totals request
- **AND** failures follow the same-quote fallback policy

#### Scenario: Empty, success, or direct server-rendered checkout
- **WHEN** checkout is empty or displays the success page
- **THEN** no standard `begin_checkout` is emitted
- **AND** reloading the success URL with neither saved order data nor cart items shows the empty-cart notice and redirects home
- **AND** a direct server request to checkout retains its redirect to the cart rather than emitting checkout start

#### Scenario: Missing totals in a checkout event
- **WHEN** a checkout event is emitted without usable totals
- **THEN** the event is pushed without throwing and does not invent a coupon or monetary total
