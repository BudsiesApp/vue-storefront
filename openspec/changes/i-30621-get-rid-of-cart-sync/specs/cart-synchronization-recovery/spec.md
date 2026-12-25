# Spec Delta

## MODIFIED Requirements

### Requirement: Preserve successful and missing-cart synchronization paths
The storefront SHALL pull the connected cart on page load, login, reorder, cart recovery and return online. A successful pull SHALL replace the stored lines without writing items back. Only a confirmed missing cart SHALL cause a pull to clear the connection and restart cart initialization.

#### Scenario: Page load with a stored cart
- **WHEN** the server has yet to answer
- **THEN** the stored items and matching totals are visible and the pending coupon is restored
- **AND** if the pull fails without confirming a missing cart, the stored items and cart ID remain available

#### Scenario: Login with a guest cart
- **WHEN** a customer signs in with a nonempty guest cart
- **THEN** Magento merges the carts and the storefront pulls the resulting cart

#### Scenario: Existing cart pulls successfully
- **WHEN** the server returns a different quantity and omits a previous line
- **THEN** the local cart takes the returned quantity and drops the absent line without sending an update or deletion

#### Scenario: Pull returns 404
- **WHEN** a 404 identifies the current cart as missing
- **THEN** the storefront clears the cart and reconnects without pulling the old cart again

## ADDED Requirements

### Requirement: Resolve product data for pulled items
The storefront SHALL request all distinct non-configurable SKUs together, using the part before the first hyphen for bundles. Configurable lines SHALL use the existing variant lookup.

#### Scenario: A product is unavailable in the catalog
- **WHEN** either lookup supplies no product
- **THEN** the line uses stored product data for the same item ID with the server's current quantity and options
- **AND** the storefront omits a line without stored product data

### Requirement: Report the outcome of an item request
The storefront SHALL distinguish a rejection from a missing cart or a lost response. An item response for an ID replaced during the request SHALL leave the new cart untouched.

#### Scenario: Magento rejects a change
- **WHEN** Magento returns a rejection message for an existing cart
- **THEN** the shopper sees that text and the cart keeps its confirmed lines without a recovery pull

#### Scenario: Magento reports a missing cart
- **WHEN** a change targets a cart that no longer exists
- **THEN** the storefront clears it, reconnects without pulling the old cart and shows “Your cart is no longer available. Please add your items again.”

#### Scenario: The response is lost
- **WHEN** a sent change has no usable response
- **THEN** the storefront pulls once and shows “Something went wrong. Please try again.” regardless of the resulting lines

#### Scenario: Logout during a request
- **WHEN** a write or pull returns after logout changed the cart ID
- **THEN** the response cannot restore the previous cart's items
