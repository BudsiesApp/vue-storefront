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

The storefront SHALL reconcile cart contents after a successful pull. When a pull returns 404, the storefront SHALL use its existing cart initialization flow.

#### Scenario: Existing cart pulls successfully

- **WHEN** a cart pull succeeds
- **THEN** the storefront reconciles the returned cart contents with the local cart

#### Scenario: Pull returns 404

- **WHEN** a cart pull returns 404
- **THEN** the storefront clears the previous cart connection and follows its existing cart initialization flow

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
