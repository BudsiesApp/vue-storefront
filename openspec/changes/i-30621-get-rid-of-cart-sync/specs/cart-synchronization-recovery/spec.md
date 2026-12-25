# Spec Delta

## MODIFIED Requirements

### Requirement: Preserve an existing cart when its pull fails without confirming absence

If a pull fails without establishing that the current cart is missing, the storefront SHALL keep that cart's ID and items, permit direct changes, and retry the read after the next change. It SHALL NOT create a replacement because of that failure or record a successful read.

#### Scenario: Authenticated customer's cart pull fails
- **WHEN** the customer's startup read fails after connection to the same cart
- **THEN** the cached lines remain visible and no further creation request follows the failure
- **AND** a new add can succeed before another read, then the next successful read supplies the other server lines

#### Scenario: Guest cart pull fails
- **WHEN** a guest's pull fails with a server or connection error
- **THEN** the guest keeps the stored cart and can send an edit directly, followed by another pull

#### Scenario: The ID changed before the read failed
- **WHEN** login or a recovery link selects a different cart and its pull fails
- **THEN** neither items nor amounts of the previous cart remain visible or available for payment

### Requirement: Preserve successful and missing-cart synchronization paths

A successful ordinary pull SHALL replace the cart in memory and storage without sending item updates or deletions. Only a confirmed missing current cart SHALL cause the storefront to clear that cart and reconnect as recovery. A missing cart discovered during page load SHALL be silent.

#### Scenario: Existing cart pulls successfully
- **WHEN** Magento returns a new line, a changed quantity and no match for an old local line
- **THEN** the new contents replace the old ones, including removal of any cached unsent additions
- **AND** the storefront sends no write to reconcile the differences

#### Scenario: Pull returns 404
- **WHEN** a startup pull reports the current cart missing
- **THEN** the storefront clears its connection, items and totals and resumes normal initialization without a shopper error

#### Scenario: Login, reorder and recovery
- **WHEN** a guest with items logs in, an order is added from history or a recovery link supplies a cart
- **THEN** the appropriate merge, reorder or recovery request is followed by a read and one ordinary refresh for nonempty results
- **AND** login merges only once without doubling quantities and recovery's additional refresh check sends no requests after success

## ADDED Requirements

### Requirement: Restore a display copy while loading

The storefront SHALL show the stored cart ID's items, pending coupon and matching totals before the startup read finishes. Stored totals SHALL require the same cart ID, complete item ID set and quantities. Only the display may use them. Fresh server items and totals SHALL replace the respective copies in memory and storage. Clearing a cart or changing its ID SHALL remove the previous items and totals before reading another cart.

#### Scenario: Delayed startup
- **WHEN** a guest with a cart reloads or a customer reloads and reconnects to the same cart
- **THEN** the cached cart and matching amounts appear while the guest pulls or the customer connects and pulls
- **AND** the storefront refreshes the nonempty result and replaces the provisional amounts

#### Scenario: Unusable stored amounts
- **WHEN** stored totals lack a cart ID, belong to another cart or differ by any line ID or quantity
- **THEN** the display calculates amounts from the items until current totals arrive

#### Scenario: Catalog changes
- **WHEN** the cart is read after a product name or image changes and the catalog lookup succeeds
- **THEN** all lines get current catalog data, retaining existing data for matching IDs while it loads, without delaying the refresh
- **AND** the storefront uses the part before the first hyphen of a returned bundle SKU and hides products missing from the catalog

#### Scenario: New product data arrives after totals
- **WHEN** a pull returns a line without reusable catalog data and its catalog lookup is slower than the methods and totals refresh
- **THEN** the refresh starts immediately for the nonempty response and the read stays busy until the line is resolved
- **AND** the storefront never renders or stores an incomplete line or calculates a nonnumeric amount from it
- **AND** it publishes the line with its catalog details and current pricing once ready, excluding a product absent from the catalog
- **AND** no corrective pull starts while the product is loading

#### Scenario: Catalog lookup fails after totals arrive
- **WHEN** a successful pull returns a known line with a changed quantity and a new line without product data, and the catalog request fails after totals arrive
- **THEN** the storefront keeps the known line with its existing catalog details and server quantity, omits only the unresolved new line and sends no deletion
- **AND** it applies the current totals and completes the read without sending checkout away or treating the cart as missing
- **AND** the usual item ID and payment readiness checks still apply

#### Scenario: Cart lifetime ends
- **WHEN** logout, order placement or replacement ends the previous cart
- **THEN** its lines, waiting quantities and totals cannot populate the next cart

### Requirement: Report the failed request and recover only the current cart

A failed write SHALL leave confirmed contents unchanged until a successful cart read replaces them. The storefront SHALL report the API message or “Something went wrong. Please try again.” and then pull once, except for a missing or replaced cart. An add without a usable answer SHALL await that pull before reporting its result. Failed cart creation SHALL stop the add without an update or pull.

#### Scenario: Rejection or missing item
- **WHEN** a write is rejected, including a missing or renumbered line (404) or a deleted customization (400)
- **THEN** the shopper sees the API text once and the follow-up read displays the remaining or renumbered lines
- **AND** a guest retains the cart ID and any unaffected lines

#### Scenario: Missing cart on a write
- **WHEN** an add, edit, quantity change or removal reports the current cart itself missing
- **THEN** the storefront clears it, reconnects and shows “Your cart is no longer available. Please add your items again.”
- **AND** only this failure may also show the API's separate notification

#### Scenario: Expired login
- **WHEN** the login expires during update or delete
- **THEN** successful renewal and retry are silent
- **AND** if renewal fails, the customer is logged out, the cart stays empty, the queue's error message appears and no pull uses the old ID

#### Scenario: The cart was replaced
- **WHEN** login, logout or recovery replaces the cart while an item change waits or runs
- **THEN** the shopper sees “Your cart is no longer available. Please add your items again.”
- **AND** the change neither modifies nor pulls the new cart and sends no shopper event

#### Scenario: Immediate connection error
- **WHEN** an edit, option change, removal or quantity change loses its response
- **THEN** the shopper sees the connection message immediately, before recovery finishes
- **AND** a later read cannot turn that attempt into a success

### Requirement: Resolve an uncertain add from one recovery pull

For every product, if the add's `update` request rejects, returns a non-JSON gateway page or fails without a text message, the storefront SHALL await the one recovery pull. It SHALL count the add as saved only if the existing product comparison finds a line with at least the quantity before the add (zero if absent) plus the units requested. The storefront SHALL retain no information about the attempt for the next click.

#### Scenario: The pull confirms the add
- **WHEN** a shopper adds one unit to two and the pull finds a matching line with three or more
- **THEN** the usual next step runs once without error and one `add_to_cart` reports one added unit
- **AND** this applies equally to standard products, custom products, gift cards and products with options

#### Scenario: The pull cannot confirm the add
- **WHEN** the pull fails, finds too few units or returns no line recognized by the existing comparison
- **THEN** the shopper sees “Something went wrong. Please try again.” once, with no success feedback or add event
- **AND** the storefront sends no further request to verify or repeat the add

#### Scenario: The pull confirms a missing cart
- **WHEN** the recovery pull reports the current cart missing
- **THEN** the storefront clears it, reconnects and shows the missing-cart message without an add event
