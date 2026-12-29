# cart-synchronization-recovery Specification

## Purpose

Defines when the storefront may replace a server cart during synchronization and how it preserves an existing cart when a pull fails.

## Requirements

### Requirement: Preserve an existing cart when its pull fails without confirming absence

When a cart pull returns a response other than 200 or 404, the storefront MUST retain the stored cart reference and the local items of that cart, MUST NOT create a replacement customer or guest cart because of that response, and MUST NOT record the pull as a successful synchronization. A later eligible synchronization MUST be able to attempt another pull with the current customer context or guest cart reference.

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

#### Scenario: Another cart cannot be loaded
- **WHEN** a recovery link, a login merge or the connection of a signed-in customer selects another cart and its pull fails
- **THEN** the storefront keeps the new cart reference and drops the lines of the previous cart
- **AND** stored lines without a stored cart reference count as lines of another cart

#### Scenario: Pull returns 404
- **WHEN** a 404 identifies the current cart as missing
- **THEN** the storefront clears the cart and reconnects without pulling the old cart again

### Requirement: Resolve product data for pulled items
The storefront SHALL request distinct non-configurable SKUs together, using the part before the first hyphen for bundles. Configurable lines SHALL use parallel variant lookups, and SHALL take their name and picture from the selected variant's own catalog product, or keep what they have when it cannot be loaded.

#### Scenario: A product is unavailable in the catalog
- **WHEN** either lookup supplies no product, even if a product list has loaded a shortened one
- **THEN** the storefront applies current quantities and options to stored product data for that item ID, or shows the line with the data from Magento if none exists

### Requirement: Report the outcome of an item request
The storefront SHALL show Magento's rejection text for an existing cart and pull only for a 404 on an existing line or a lost response. Responses for a replaced cart SHALL leave the new cart untouched.

#### Scenario: Magento rejects a change
- **WHEN** Magento rejects a change to an existing line
- **THEN** a 404 triggers one pull; any other rejection keeps the confirmed lines without a pull

#### Scenario: Another device removed or replaced the changed line
- **WHEN** a change gets a 404 and the pull shows that the cart no longer has the line's item ID
- **THEN** an add starts over once with the pulled cart, and a removal succeeds if no equal product is left; products for the same plushie are equal only with the same SKU
- **AND** any other change shows “Your cart has changed. Please check it and try again.” instead of Magento's text

#### Scenario: Magento reports a missing cart
- **WHEN** a change targets a cart that no longer exists
- **THEN** the storefront clears it, reconnects without pulling the old cart and shows “Your cart is no longer available. Please add your items again.”

#### Scenario: Another cart replaces the changed one during the pull
- **WHEN** the pull after a 404 or a lost response ends with another cart, for example after a logout
- **THEN** the change is neither repeated nor confirmed, and the storefront shows “Your cart is no longer available. Please add your items again.”

#### Scenario: Lost response
- **WHEN** a sent change has no usable response
- **THEN** the storefront pulls once and treats an add as successful if the matching line has exactly the previous quantity plus the added units
- **AND** it treats a quantity change as successful if the line has the sent quantity, and a removal under the same condition as after a 404
- **AND** otherwise, and for every edit, it shows “Something went wrong. Please try again.” No attempt is retained for the next click.

### Requirement: Product details do not determine the result of a Magento operation

The storefront SHALL preserve accepted cart changes, login, registration, reorder and cart recovery when a catalog refresh fails or the index lacks a cart product. Lines SHALL retain existing details where fresh details are unavailable. Cart write, stock and totals failures SHALL keep their existing reporting.

#### Scenario: An accepted change awaits a failed refresh
- **WHEN** Magento accepts a cart edit and the subsequent product batch rejects
- **THEN** the edit completes without a false failure, including when some line products are unknown in this tab

#### Scenario: Authentication, reorder or recovery loads a partially indexed cart
- **WHEN** registration, login, reorder or recovery succeeds and a cart product is absent from a successful refresh
- **THEN** the normal success flow continues, the customer retains the session and the affected line keeps its details, or shows the data from Magento, while other products can refresh

#### Scenario: A separate operation fails
- **WHEN** a cart write, stock check or totals refresh fails
- **THEN** the existing failure handling still runs even if product details are also unavailable

### Requirement: An item without product details stays in the cart

When the product lookup of a Magento cart item fails, or a successful search does not find the product, the storefront SHALL show the item in the cart and the checkout order summary with the name, price and quantity from Magento. It SHALL use the customer's first uploaded photo or the image Magento sent, or otherwise the existing placeholder image. The item SHALL behave like any other cart item, and Magento SHALL receive its deletion only when the customer removes it.

#### Scenario: The product lookup fails while the cart loads
- **WHEN** Magento returns a simple product, a product with sizes or colors, a bundle or a gift card and its product lookup fails
- **THEN** the cart and the checkout order summary show the item with Magento's name, price and quantity
- **AND** the "Customizations" list and the size or color label can be missing, without an added message

#### Scenario: A successful search does not find the product
- **WHEN** Magento returns an item of any product type and a successful search does not find its product
- **THEN** the item is shown in the same way, and later cart changes do not delete it from Magento

#### Scenario: The item has an uploaded photo
- **WHEN** Magento returns a custom product with uploaded photos and the item is shown without product details
- **THEN** the cart and the checkout order summary show the first uploaded photo

#### Scenario: The customer changes the quantity
- **WHEN** the customer changes the quantity of an item shown without product details
- **THEN** Magento receives the new quantity with the unchanged selections
- **AND** if Magento rejects it, the failure is reported and the item stays with its previous quantity

#### Scenario: The item is an extra charge or a post-checkout upgrade
- **WHEN** an extra charge or a post-checkout upgrade is shown without product details
- **THEN** its quantity is shown without a quantity control, while other products, including customizable bundles, keep theirs

#### Scenario: The customer adds the same product again
- **WHEN** the customer adds the same product with the same selections as an item shown without product details
- **THEN** the cart holds one item with the combined quantity
- **AND** it shows the added product's name and category, also while search is still unavailable

#### Scenario: The customer removes the item
- **WHEN** the customer removes an item shown without product details
- **THEN** Magento deletes only that item

#### Scenario: Search recovers
- **WHEN** the customer next changes the cart after search recovers
- **THEN** the item gets its product details with its Magento identity, quantity and selections unchanged, without a duplicate or an add-to-cart event
- **AND** the label of a size or color can stay missing

### Requirement: A rejected change returns the item to its accepted state

When Magento rejects an update of an item it already has, the storefront SHALL report the failure and SHALL show the item with the quantity and choices Magento last accepted. This applies to items with and without product details.

#### Scenario: Magento rejects the first quantity change
- **WHEN** Magento rejects the first quantity change of an item after the cart loads
- **THEN** the item stays in the cart with its previous quantity

#### Scenario: Magento rejects edited choices
- **WHEN** Magento rejects an edit of an item's choices
- **THEN** the cart shows the previous choices and quantity
- **AND** the next quantity change sends the previous choices
