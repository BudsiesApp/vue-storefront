# cart-synchronization-recovery Specification

## Purpose

Defines when the storefront may replace a server cart during synchronization and how it preserves an existing cart when a pull fails.

## Requirements

### Requirement: Preserve an existing cart when its pull fails without confirming absence

When a cart pull returns a response other than 200 or 404, the storefront MUST retain the stored cart reference and local items, MUST NOT create a replacement customer or guest cart because of that response, and MUST NOT record the pull as a successful synchronization. A later eligible synchronization MUST be able to attempt another pull with the current customer context or guest cart reference.

#### Scenario: Authenticated customer's cart pull fails

- **WHEN** an authenticated customer's cart pull returns an error other than 404
- **THEN** the storefront retains the stored cart reference and local items
- **THEN** the storefront does not request customer or guest cart creation as recovery from that error
- **THEN** a later eligible synchronization can attempt another pull of the customer's active cart

#### Scenario: Guest cart pull fails

- **WHEN** a guest's existing cart pull returns an error other than 404
- **THEN** the storefront retains the current cart reference and local items
- **THEN** the storefront does not request a replacement cart because of that error
- **THEN** a later eligible synchronization can attempt another pull using the stored guest cart reference

### Requirement: Preserve successful and missing-cart synchronization paths
The storefront SHALL show stored items and matching totals on startup, restore the pending coupon and pull the connected cart. Login, reorder, recovery and return online SHALL also pull. Login with a nonempty guest cart SHALL merge it on Magento first.

#### Scenario: Existing cart pulls successfully
- **WHEN** Magento returns the current cart
- **THEN** its lines replace the stored list without sending item updates or deletions

#### Scenario: A change overtakes a pull
- **WHEN** a change is confirmed before a successful pull returns
- **THEN** the storefront discards the stale result, pulls again and stays busy until the last write or pull ends

#### Scenario: Pull returns 404
- **WHEN** a 404 identifies the current cart as missing
- **THEN** the storefront clears the cart and reconnects without pulling the old cart again

### Requirement: Resolve product data for pulled items
The storefront SHALL request distinct non-configurable SKUs together, using the part before the first hyphen for bundles. Configurable lines SHALL use parallel variant lookups.

#### Scenario: A product is unavailable in the catalog
- **WHEN** either lookup supplies no product
- **THEN** the storefront applies current quantities and options to stored product data for that item ID or omits the line if none exists

### Requirement: Report the outcome of an item request
The storefront SHALL show Magento's rejection text for an existing cart and pull only for a 404 on an existing line. Responses for a replaced cart SHALL leave the new cart untouched.

#### Scenario: Magento rejects a change
- **WHEN** Magento rejects a change to an existing line
- **THEN** a 404 triggers one pull; any other rejection keeps the confirmed lines without a pull

#### Scenario: Magento reports a missing cart
- **WHEN** a change targets a cart that no longer exists
- **THEN** the storefront clears it, reconnects without pulling the old cart and shows “Your cart is no longer available. Please add your items again.”

#### Scenario: Lost response
- **WHEN** a sent change has no usable response
- **THEN** the storefront pulls once and treats an add as successful if the matching line has exactly the previous quantity plus the added units
- **AND** otherwise it shows “Something went wrong. Please try again.” No attempt is retained for the next click.
