# ecommerce-data-layer Specification

## Purpose

Define the existing storefront ecommerce Data Layer's GA4-compatible item fields, event timing, and customer identifiers while preserving event value sources and non-GA integrations.

## Requirements

### Requirement: Event values keep their current sources

Existing ecommerce events SHALL keep their current `value` and `currency` sources when those values are available. Cart and checkout events SHALL use the cart grand total, purchase the order grand total, and item events the product or line price. The empty-cart and unavailable-totals reporting rules below SHALL NOT invent a replacement event value.

#### Scenario: Purchase value
- **WHEN** a confirmed purchase is reported
- **THEN** `value` is the order grand total and `currency` is the order currency
- **AND** shipping, tax, transaction ID, coupon, and items are reported separately
- **AND** shipping and tax are numeric, and an absent purchase coupon is reported as empty
- **AND** a grand total of 25.21 with shipping 6.95 and tax 2.06 reports `subtotal_value: 16.2`, not `16.200000000000003`
- **AND** purchase `custom_fields.subtotal_value` and `custom_fields.affiliate_total` remain rounded to cents

#### Scenario: Cart and checkout values
- **WHEN** `view_cart`, `begin_checkout`, `add_shipping_info`, or `add_payment_info` is emitted
- **THEN** when usable totals exist, `value` is the cart grand total and `currency` keeps its current source
- **AND** the sum of item revenue is not required to equal `value`

#### Scenario: Item event values
- **WHEN** `view_item`, `add_to_cart`, or `remove_from_cart` is emitted
- **THEN** `value` is the product price or the price of the added or removed line
- **AND** `add_to_cart` keeps deriving `value` from the cart item price of the added product, independently of the synchronized line used for its item

#### Scenario: Applied coupon in cart views
- **WHEN** a `view_cart` event is emitted for a cart with an applied coupon
- **THEN** `ecommerce.coupon` contains the applied code from the event's cart totals
- **AND** a later cart view after coupon removal does not retain the old code

### Requirement: Item prices and discounts are unit monetary values

Product and cart item payloads SHALL emit finite, non-negative, unlocalized, tax-exclusive unit `price` and numeric unit `discount`, zero when none applies, including merchandise discounts exactly once. The finite positive reported `quantity`, defaulting to 1, SHALL also derive the unit amounts. Latest applied server item totals SHALL take precedence, subject to the same-quote failure fallback below.

#### Scenario: Backend price already includes a coupon
- **WHEN** a backend item price already includes a transaction coupon discount
- **THEN** the payload uses that net price without subtracting the coupon a second time
- **AND** the monetary unit discount includes the applicable reduction
- **AND** this applies to cart, checkout, and purchase items, including transaction-level discounts allocated to items

#### Scenario: Custom totals across product types
- **WHEN** a simple or bundle cart or order item has server-calculated item totals
- **THEN** its unit price and unit discount derive from those totals
- **AND** standard row totals do not override its custom final price, and no further coupon subtraction or tax conversion is applied
- **AND** item amounts use unlocalized prices independently of the selected display currency

#### Scenario: Cart item without complete item totals
- **WHEN** a cart or order item has no server-calculated item totals, or totals without a regular or a final price, for example in an offline or unsynchronized cart
- **THEN** its unit price and unit discount derive from its product data with tax removed once: a taxed item with net price 80, gross price 96, and gross original price 120 reports `price: 80` and `discount: 20` at any quantity
- **AND** a bundle is priced with the options the customer selected

#### Scenario: Prices after a coupon change
- **WHEN** two cart units priced 100 each receive a coupon worth 20 in total, without a page reload
- **THEN** later cart, checkout, and purchase items report `price: 90`, `discount: 10`, and `quantity: 2`
- **AND** after the coupon is removed without a reload, items report `price: 100` and `discount: 0`

#### Scenario: Paid surcharge above the base price
- **WHEN** a cart item's base unit price is 100 and a paid option raises its paid unit price to 125
- **THEN** the item reports `price: 125` and `discount: 0`

#### Scenario: Bundle with a free campaign child
- **WHEN** a bundle product's default child has a campaign final price of 0, with a regular gross price of 120 and 20% tax
- **THEN** the item reports `price: 0` and `discount: 100`
- **AND** a child with a selection quantity greater than one contributes its price multiplied by that quantity

#### Scenario: Invalid cart item quantity
- **WHEN** a cart item quantity is zero, negative, missing, non-numeric, NaN, or infinite
- **THEN** the item reports `quantity: 1` and the unit `price` and `discount` of one unit
- **AND** a numeric string quantity is reported as its number and used for unit amounts

#### Scenario: Non-numeric amounts or product quantity
- **WHEN** item totals or catalog prices are NaN, infinite, or non-numeric, or a product event's quantity is missing, zero, NaN, or infinite
- **THEN** the item reports `price: 0` and `discount: 0` for the invalid amounts
- **AND** the product item reports `quantity: 1`, and a numeric string quantity is reported as its number

#### Scenario: Quantity and rounding
- **WHEN** a discounted line has multiple units and its total discount does not divide evenly into currency minor units
- **THEN** unit amounts retain enough precision for the line revenue to reconcile after currency rounding
- **AND** unit `price` and `discount` are rounded to four decimal places, without floating-point noise such as `0.9000000000000009`
- **AND** `discount` is a number rather than a percentage or an object

#### Scenario: Product without a discount
- **WHEN** an undiscounted product is included in an existing product event
- **THEN** its tax-exclusive unit price is emitted with `discount: 0`

#### Scenario: Taxed catalog products and unit-price resolution
- **WHEN** catalog product prices include nonzero tax, with or without a special price or campaign override
- **THEN** item price and discount are tax-exclusive unit amounts with tax removed exactly once
- **AND** raw `regular_price`, cached display getter amounts, and product quantity do not change their monetary basis
- **AND** default bundle-option pricing, gift-card amounts, and zero-valued campaign overrides remain supported

### Requirement: Items report one category level

Item payloads SHALL report the name of the first named category assigned to the product as `item_category` and SHALL NOT report `item_category2` through `item_category5`, because product data does not identify the category hierarchy. Payloads SHALL NOT join category names into one field.

#### Scenario: Several assigned categories
- **WHEN** a product is assigned to "Accessories for Custom Products" and then "Petsies Accessories"
- **THEN** the item reports `item_category: "Accessories for Custom Products"` and no further category levels

#### Scenario: Missing or nameless categories
- **WHEN** a product has no categories, or only categories without a name
- **THEN** the item reports no category fields

### Requirement: Existing event and integration behavior is preserved

Payload updates SHALL preserve event names and firing points except for the Add and readiness changes in this spec. They SHALL preserve SKU, internal ID, composed variant, purchase flow, and integration-specific custom fields. Each ecommerce event SHALL clear stale `ecommerce` data immediately before its payload push, without adding new events. GTM loading through the configured script source SHALL remain supported.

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

### Requirement: Visits observe business totals with a same-quote fallback

After required operations settle, cart views and standard checkout starts SHALL reuse successfully applied current-quote totals without making analytics-specific totals requests. Failed operations SHALL allow same-quote last-known totals, or local-item reporting without an invented event value or coupon. Another quote's totals SHALL NOT be reused.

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

### Requirement: Customer email hashes

Customer-identifying events SHALL report hexadecimal SHA-256 of the trimmed, lowercased email as `customerEmailHashed` and hexadecimal SHA3-256 of the raw email as `customerEmailHashedSha3`. A blank email SHALL clear both fields with undefined. Hash input SHALL come from the relevant event's customer, order, or wizard email, and push order SHALL remain unchanged.

#### Scenario: Known digests
- **WHEN** the email is `buyer@example.com`
- **THEN** `customerEmailHashed` is `6a6c26195c3682faa816966af789717c3bfa834eee6c599d667d2b3429c27cfd`
- **AND** `customerEmailHashedSha3` is `d4b9c0cb38c01dfbde5eedb8053b34ca3e180b4a0646a168b39e899474c00887`

#### Scenario: Case and whitespace
- **WHEN** the email is ` Buyer@Example.COM `
- **THEN** `customerEmailHashed` equals the digest for `buyer@example.com`
- **AND** `customerEmailHashedSha3` is the SHA3-256 digest of the unmodified value

#### Scenario: Blank email
- **WHEN** the email is empty or contains only whitespace
- **THEN** the push sets `customerEmailHashed` and `customerEmailHashedSha3` to undefined
- **AND** the Data Layer no longer returns hashes from earlier pushes
- **AND** this includes cleared customer data after logout

#### Scenario: Customer-identifying push order
- **WHEN** login, customer-data, purchase, or wizard events identify a customer
- **THEN** login and customer-data pushes hash the customer's email, and the order of Data Layer pushes remains unchanged

#### Scenario: Purchase email differs from the account email
- **WHEN** an authenticated customer places an order with a different email
- **THEN** the purchase hashes the order email

#### Scenario: Wizard-supplied email
- **WHEN** the plushie wizard supplies a customer email
- **THEN** its event hashes the supplied email

### Requirement: Report confirmed cart actions
The storefront SHALL emit `add_to_cart` once per confirmed add using the added units, categories, variant name and saved line's unit amounts. Only confirmed deletion SHALL emit `remove_from_cart` for the original line. Analytics SHALL request no extra totals.

#### Scenario: Name and category of a cart line
- **WHEN** a product is added, or its line is restored by a cart pull
- **THEN** the cart and its events use the selected variant's name, the same as `add_to_cart`, and report the product's category
- **AND** the cart shows the variant's picture

#### Scenario: Repeat add
- **WHEN** a repeat add of two units is confirmed directly or by the pull after a lost response
- **THEN** one event reports quantity two and the saved line's prices, with event value from the added product's cart price

#### Scenario: The response lacks item amounts
- **WHEN** the confirmed line has no usable item totals
- **THEN** the event uses tax-exclusive product pricing with the selected bundle options, ignoring any earlier line amounts

#### Scenario: No confirmed shopper action
- **WHEN** a request is rejected, remains unconfirmed or targets a replaced cart
- **THEN** neither event fires; edits, quantity changes, storage events and ordinary pulls, including reorder, also emit neither

### Requirement: Purchase reporting is independent of product search

The storefront SHALL report a confirmed order to Google Tag Manager without requesting product search for the purchase event. It SHALL preserve the existing event count, ordering and complete payload for the same order and customer context.

#### Scenario: An ordered SKU is absent from the browser catalog
- **WHEN** an order is confirmed while one or more products are unknown in the browser and search is unavailable
- **THEN** the existing `purchase` event is pushed once without a product query, with the same transaction, monetary, item, customer and integration fields

#### Scenario: No confirmation
- **WHEN** the order placement event has no confirmation
- **THEN** no purchase is reported
