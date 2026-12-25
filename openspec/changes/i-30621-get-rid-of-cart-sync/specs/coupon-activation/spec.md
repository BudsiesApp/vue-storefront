# Spec Delta

## MODIFIED Requirements

### Requirement: Public browser coupon activation API
The storefront SHALL expose `window.budsies.applyCoupon(couponCode: string)` after client initialization. The method SHALL augment the existing `window.budsies` namespace, trim leading and trailing whitespace from the supplied code, reuse the existing cart coupon mechanics, and resolve an object with exactly one of the statuses `applied`, `saved`, `already-applied`, `conflict`, or `rejected`. It SHALL NOT be exposed or invoke coupon behavior during SSR or Storyblok preview mode.

#### Scenario: External integration applies a valid coupon
- **WHEN** an external browser integration calls `window.budsies.applyCoupon` with a valid code and a usable cart without an active coupon
- **THEN** the system MUST use the existing Magento coupon application and cart totals synchronization flow
- **THEN** the Promise MUST resolve with status `applied` only after that existing flow succeeds

#### Scenario: External integration requests a coupon before a usable cart exists
- **WHEN** an external browser integration requests a non-empty code before the cart has a usable server cart
- **THEN** the system MUST use the existing pending-coupon persistence behavior without sending a Magento coupon request
- **THEN** the Promise MUST resolve with status `saved`
- **THEN** the customer MUST receive the existing localized feedback that the coupon was saved for automatic application rather than applied

#### Scenario: External integration requests the active coupon
- **WHEN** an external browser integration requests the same code that is already active on the cart
- **THEN** the system MUST NOT issue a Magento replacement request
- **THEN** the Promise MUST resolve with status `already-applied`

#### Scenario: External integration requests a different active coupon
- **WHEN** an external browser integration requests a code that differs from the active cart coupon
- **THEN** the system MUST preserve the active coupon and MUST NOT issue a Magento replacement request
- **THEN** the customer MUST receive the existing localized active-coupon error feedback
- **THEN** the Promise MUST resolve with status `conflict`

#### Scenario: External integration requests a coupon during Cart synchronization
- **WHEN** an external browser integration requests a coupon while cart changes, reads or their refresh are pending
- **THEN** the system MUST wait for queued operations and the relevant refresh before evaluating the current cart
- **AND** only a successful current-cart refresh can establish whether a coupon is active; stored display totals cannot authorize a replacement

#### Scenario: Cart synchronization requests overlap
- **WHEN** a confirmed add or a page-load cart read leaves a nonempty cart with a saved coupon
- **THEN** the system MUST wait for the first successful refresh and preserve any coupon already active on the server
- **AND** if none is active it attempts the pending coupon once, clears it on success and refreshes again before later queued changes proceed

#### Scenario: A cart change makes a saved coupon eligible
- **WHEN** a shopper edits an item, removes a line or changes a quantity while a coupon is pending
- **THEN** the storefront leaves the code pending until the next confirmed add, page-load cart read or checkout entry

#### Scenario: An add with a pending coupon is confirmed by a read
- **WHEN** a lost add response is verified by reading the current cart with a pending coupon
- **THEN** the read's refresh supplies the coupon decision for the add, without a second initial refresh or duplicate application
- **AND** the add waits for the usual coupon processing and any resulting refresh

#### Scenario: Active synchronization reconnects the Cart
- **WHEN** cart work waiting for totals discovers a missing cart
- **THEN** the operation releases the queue so reconnect can finish and coupon decisions use the resulting cart

#### Scenario: Coupon controls during a totals refresh
- **WHEN** a totals refresh is running, including one that follows a quantity change or a removal
- **THEN** the coupon apply and remove controls stay unavailable until it ends

#### Scenario: Saved coupon at checkout entry
- **WHEN** the shopper enters checkout with a saved coupon
- **THEN** checkout awaits any outstanding quantity writes, handles the coupon using confirmed information and refreshes the nonempty cart
- **AND** it waits for a running totals refresh to end before applying the coupon
- **AND** it cannot replace an existing coupon on the strength of the display cache

#### Scenario: External integration requests a coupon during session startup
- **WHEN** an external browser integration requests a coupon before the user session has started
- **THEN** the system MUST wait for user session startup before evaluating Cart state
- **THEN** the system MUST apply, save, preserve, or reject the coupon according to the initialized Cart state

#### Scenario: External integration requests an invalid or unavailable coupon
- **WHEN** an external browser integration submits an empty or whitespace-only code, reaches the existing cart-operation guard after queued work completes, lacks confirmed coupon state for a populated cart after refresh failure, or Magento rejects the code
- **THEN** the system MUST NOT report the coupon as applied or saved after a usable cart exists
- **THEN** the Promise MUST resolve with status `rejected`

#### Scenario: Coupon activation is requested in Storyblok preview
- **WHEN** a browser API or URL coupon request is handled in Storyblok preview mode
- **THEN** the system MUST NOT persist a pending coupon, call Magento, or otherwise mutate cart state
- **THEN** a browser API request MUST resolve with status `rejected`
