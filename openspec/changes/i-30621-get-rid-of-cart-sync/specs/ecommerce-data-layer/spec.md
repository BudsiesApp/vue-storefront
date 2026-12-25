# Spec Delta

## REMOVED Requirements

### Requirement: Added cart items use synchronized pricing
**Reason**: An unconfirmed add can no longer produce a shopper add event.
**Migration**: Use the saved line returned by Magento and the quantity the shopper added.

## ADDED Requirements

### Requirement: Report confirmed cart actions
The storefront SHALL emit `add_to_cart` once per confirmed add using the added quantity, product categories, selected variant name and the saved line's unit amounts. It SHALL emit `remove_from_cart` for the original line only after confirmed deletion. Neither event SHALL require a totals refresh.

#### Scenario: Repeat add
- **WHEN** the shopper adds two more units of an existing product
- **THEN** the event reports quantity two and prices from that write, even while totals are refreshing
- **AND** the event value still comes from the added product's cart price

#### Scenario: The response lacks item amounts
- **WHEN** the confirmed line has no usable item totals
- **THEN** the event uses tax-exclusive product pricing with the selected bundle options, ignoring any earlier line amounts

#### Scenario: No confirmed shopper action
- **WHEN** an item request is rejected locally or by Magento, loses its response or targets a replaced cart
- **THEN** no add or removal event fires
- **AND** edits, quantity changes, storage events and pulls, including after reorder, also produce neither event

## MODIFIED Requirements

### Requirement: Cart views wait for actual cart operations
On Petsies, Budsies, Budsies Education and Waggables, each mounted cart visit SHALL emit `view_cart` once after startup, connections, item requests, pending quantities, coupons and totals settle, including failures. Visual loading SHALL remain independent of analytics.

#### Scenario: Full reload with an applied coupon
- **WHEN** stored lines appear before startup finishes
- **THEN** the event waits for the current coupon, items and prices

#### Scenario: Empty local cache with a customer's full server cart
- **WHEN** the customer's cart is still loading or a pull is resolving products
- **THEN** the event waits for the resulting items, prices and coupon without requesting another refresh

#### Scenario: Guest-cart merge or reorder repopulates the cart
- **WHEN** a pull supplies the resulting lines
- **THEN** the event uses the pull's normal totals refresh

#### Scenario: Startup or connection fails
- **WHEN** startup or a connection settles without fresh totals
- **THEN** the visit uses the existing same-quote fallback without waiting for another request

#### Scenario: Navigation and subsequent synchronization
- **WHEN** the cart changes after a reported visit
- **THEN** no second view fires until the page mounts again

#### Scenario: Add or coupon processing when navigating
- **WHEN** the page opens during stock checks, cart creation or coupon processing
- **THEN** the event waits for that work and uses the resulting cart

#### Scenario: Metadata after shipping or catalog hydration
- **WHEN** product metadata or shipping estimates change
- **THEN** the next visit waits for active totals work without requesting a further refresh for metadata alone

#### Scenario: Empty cart after a prior coupon
- **WHEN** a visit settles with an empty cart
- **THEN** the event has `items: []` without `value` or `coupon`

#### Scenario: Server rendering or leaving before settlement
- **WHEN** rendering on the server or leaving before readiness
- **THEN** no visit event fires

### Requirement: Totals refreshes retain cart correctness guards
Analytics SHALL wait through methods preparation, requests and application of prices and totals. Only the latest refresh started for the current quote SHALL supply new amounts.

#### Scenario: Refresh in progress when the page mounts
- **WHEN** a page mounts during methods preparation
- **THEN** the event waits for the refresh to succeed or fail, even if earlier totals exist

#### Scenario: Overlapping refreshes
- **WHEN** the newer refresh finishes first
- **THEN** events wait for both, and an older result cannot replace the newer result or supply a fallback after the newer refresh fails

#### Scenario: Late response for a replaced quote
- **WHEN** a totals response arrives for a replaced quote
- **THEN** it cannot clear or change the current quote

#### Scenario: Missing current cart during synchronization
- **WHEN** Magento reports the requested quote missing
- **THEN** the storefront clears and reconnects a still-current quote even if another refresh started, and waiting events include that work

### Requirement: Checkout start waits for its entry sequence
On Petsies, Budsies, Budsies Education and Waggables, standard `begin_checkout` SHALL fire once per eligible mounted visit after checkout entry and active cart work settle. Analytics SHALL reuse the resulting totals or same-quote fallback without starting a request or delaying entry. Express checkout retains its existing trigger and flag.

#### Scenario: Quantity immediately followed by checkout
- **WHEN** checkout opens with a waiting or running quantity request
- **THEN** entry waits for the write, keeps the quantity batch's totals refresh and handles any pending coupon before the nonempty cart's entry refresh
- **AND** the event uses confirmed quantities, including when Magento rejected a change

#### Scenario: Checkout's asynchronous idle gap
- **WHEN** earlier totals exist but checkout has yet to start its entry refresh
- **THEN** the event waits for entry to settle

#### Scenario: Checkout reuses its entry refresh
- **WHEN** checkout entry succeeds or fails
- **THEN** analytics uses the result or same-quote fallback without another request

#### Scenario: Empty, success, or direct server-rendered checkout
- **WHEN** checkout is empty, displaying success, server rendered or left before readiness
- **THEN** no standard checkout start fires; direct server requests still redirect to the cart and an empty success reload without order data still redirects home with the empty-cart notice

#### Scenario: Missing totals in a checkout event
- **WHEN** a checkout event has no usable totals
- **THEN** it still fires without inventing a value or coupon
