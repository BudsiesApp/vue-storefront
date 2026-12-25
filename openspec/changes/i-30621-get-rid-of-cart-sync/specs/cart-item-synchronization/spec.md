# Spec Delta

## MODIFIED Requirements

### Requirement: Select items for update

For each accepted shopper action the storefront SHALL send exactly one `update` (add, edit, remove or restore an option, set quantity) or `delete` (remove a line) for the chosen item without a preceding cart read. Validation and authentication renewal still apply. Confirmed items in memory and storage SHALL change only on a write response or authoritative read.

#### Scenario: Guest adds the first item
- **WHEN** a guest without a cart adds a product
- **THEN** the storefront creates the cart, sends the update and starts a refresh without pulling
- **AND** failed validation or failed creation prevents the write and leaves the cart empty

#### Scenario: Edit one item in a cart loaded from the server
- **WHEN** another device added a line and the shopper saves new options on a known line without changing quantity
- **THEN** only that line's current ID, full target quantity and applicable options are sent in one update
- **AND** the additional line remains in Magento and appears locally when the refresh reveals it

#### Scenario: Remove or restore an option
- **WHEN** the shopper removes or restores one option on a line
- **THEN** a single update sends the changed options for that line alone

#### Scenario: Add a product or change quantity
- **WHEN** the shopper adds a product or changes a quantity
- **THEN** only the resulting line is updated, using the add rules below or the current item ID and full requested quantity for a quantity change

#### Scenario: Standard product without options
- **WHEN** the local cart has one unit, Magento has two and the shopper adds three
- **THEN** the update sends three without an `item_id` and the saved line replaces the old line with quantity five

#### Scenario: Custom, gift card or option-bearing product
- **WHEN** the shopper deliberately adds two more units equal under the existing product comparison to a line with quantity one
- **THEN** the update sends the existing line ID and quantity three
- **AND** an existing Amasty gift card retains its saved choices without resubmitting its gift card options, builder choices or memorial answer

#### Scenario: Different customizations
- **WHEN** a custom product has different options or a different image and no equal line
- **THEN** the update omits `item_id` and its saved line appears separately

#### Scenario: Remove one of several lines
- **WHEN** the shopper removes a line while another line shares a SKU or parent
- **THEN** only the selected ID is deleted and only that line disappears on confirmation

#### Scenario: A request fails during a multi-product add
- **WHEN** the server rejects the second of three sequential additions
- **THEN** the first confirmed addition remains, the second is reported as failed and the third is never sent
- **AND** if the second instead loses its response and the verifying read confirms it, the third proceeds once

## REMOVED Requirements

### Requirement: Keep the mark until the write finishes
**Reason**: Direct requests have individual outcomes and no dirty marks.
**Migration**: Submit each requested change once and recover through a read after failure.

### Requirement: Reconcile unmarked items without writing them back
**Reason**: Every successful cart read is authoritative, including for previously unsent local additions.
**Migration**: Replace local contents from the read as specified in `cart-synchronization-recovery`. Never replay a cached item.

## ADDED Requirements

### Requirement: Apply the saved line in request order

Each tab SHALL run cart writes and full cart reads one at a time in submission order, including after a failure. Queued work SHALL resolve the current line when it runs, following a changed ID by `plushie_id`. A successful update SHALL apply the returned ID, quantity and options, merge returned extension attributes over the submitted ones and keep the product's catalog data and storefront SKU.

#### Scenario: A write waits for a read
- **WHEN** a shopper requests a change during the startup pull and the pull returns a new ID for the same plushie
- **THEN** the write uses the new ID after the pull and preserves any unrelated lines

#### Scenario: Magento replaces the quote item
- **WHEN** an edit, quantity change or addition to an equal line returns a new item ID
- **THEN** the saved line replaces the sent line once, retaining images, customization definitions and the original bundle SKU
- **AND** if another tab already replaced the sent line, the returned ID identifies the line to replace

#### Scenario: Missing target on edit
- **WHEN** a confirmed edit or quantity change finds no line to replace
- **THEN** the normal follow-up reads the cart without appending a second line

#### Scenario: Add returns a known ID
- **WHEN** an addition sent without an ID returns an ID already present locally
- **THEN** the returned quantity replaces the local quantity without adding it again

### Requirement: Pending quantities belong to the tab and line

The storefront SHALL keep each pending quantity separate from confirmed items and persistent storage, dispatch it one second after that line's last change and queue it if busy. Navigation within the storefront SHALL flush waiting quantities immediately. Edit and checkout SHALL await the writes and continue with confirmed quantities even after rejection.

#### Scenario: Two lines and a background refresh
- **WHEN** a shopper changes two lines within a second and totals arrive before either write
- **THEN** both controls keep their requested values, both changes reach Magento in turn and each uses the latest line ID and options
- **AND** a failed write restores its confirmed quantity without dropping the other change

#### Scenario: Waiting line is replaced or removed
- **WHEN** the same plushie receives a new ID through a pull or another tab
- **THEN** its waiting quantity survives and uses that ID
- **AND** removing the line or receiving a cart without it cancels its unsent change; clearing or replacing the cart cancels all unsent changes

#### Scenario: Checkout joins an outstanding quantity
- **WHEN** a timer or an earlier navigation flush has already submitted a quantity when checkout begins
- **THEN** checkout awaits the write without resubmitting it and uses the confirmed quantity when refreshing totals

#### Scenario: Leave before expiry
- **WHEN** the shopper opens Edit, checkout or another storefront page before the delay ends
- **THEN** each waiting change is submitted once without waiting for the timer
- **AND** a tab closed or reloaded before submission restores only confirmed quantities

### Requirement: Refresh the confirmed cart

Each confirmed write and successful full read SHALL start the existing shipping methods, payment methods and shipping-information (or totals without selected shipping) refresh for a nonempty cart. An agreeing tab confirmation SHALL refresh only when a refresh is due. A read confirming a lost add SHALL supply the one refresh for that add. A refresh SHALL remain due until a current refresh succeeds. Data received from another tab SHALL NOT change that obligation. Session start, login, guest merge and explicit cart restoration SHALL wait for their refresh.

#### Scenario: Ordinary edit completes
- **WHEN** an add, edit, quantity change or removal succeeds through its write response, including the first guest add
- **THEN** the action finishes after its write without awaiting methods or totals
- **AND** a pending coupon makes an add wait for coupon processing and its refreshes, and removing or restoring an option waits for totals
- **AND** a later refresh failure cannot turn a confirmed write into a rejected write

#### Scenario: Verification confirms a lost add
- **WHEN** the current cart read confirms the add after its response was lost
- **THEN** the add completes without a second write, recovery pull or duplicate refresh and does not wait for background totals
- **AND** a pending coupon follows the same waits and application rules as on a directly confirmed add

#### Scenario: Empty cart
- **WHEN** a pull returns no items or the last item is deleted
- **THEN** the storefront clears totals in memory and storage, skips the entire refresh and signals deletion so checkout can leave
- **AND** a subsequent add cannot show the old amounts

#### Scenario: Totals reveal an unknown or missing item
- **WHEN** a current refresh and local items have different sets of item IDs after the pull has finished loading products and applying lines, with no queued, running or waiting change
- **THEN** the storefront pulls once and refreshes the resulting nonempty cart once more
- **AND** a persistent difference is logged and cannot cause further mismatch pulls until another cart change

#### Scenario: Custom line is changing
- **WHEN** a refresh shows different IDs while a cart change is running or waiting
- **THEN** the difference does not start a corrective pull during that change

### Requirement: Preserve cart integrations

The storefront SHALL retain traffic attribution on cart creation and connection, raffle processing before add, preparation of custom product fields and checkout's cart update and deletion signals. A confirmed custom add or a newly discovered custom line on a pull SHALL stop an active production spot countdown.

#### Scenario: Add confirmation
- **WHEN** a first or repeat add is confirmed for the current cart by the write response or its verifying read
- **THEN** the add button receives one “Product has been added to the cart!” notification alongside existing validation feedback
- **AND** a repeat add while that confirmation is still visible does not display a second copy
- **AND** failed or superseded adds, unrelated reads, edits and quantity changes provide no add confirmation

#### Scenario: Custom product added or discovered
- **WHEN** a custom add is pending or rejected
- **THEN** that attempt does not stop the countdown
- **AND** a confirmed add or a pull bringing a new custom product stops it without turning the pull into a shopper add

#### Scenario: Guest creates a cart
- **WHEN** the guest's first addition creates a cart
- **THEN** the existing raffle, traffic attribution and product preparation listeners still receive their inputs
