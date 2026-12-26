# Spec Delta

## ADDED Requirements

### Requirement: Product details do not determine the result of a Magento operation

The storefront SHALL preserve accepted cart changes, login, registration, reorder and cart recovery when a catalog refresh fails or the index lacks a cart product. Lines SHALL retain existing details where fresh details are unavailable. Cart write, stock and totals failures SHALL keep their existing reporting.

#### Scenario: An accepted change awaits a failed refresh
- **WHEN** Magento accepts a cart edit and the subsequent product batch rejects
- **THEN** the edit completes without a false failure, including when some line products are unknown in this tab

#### Scenario: Authentication, reorder or recovery loads a partially indexed cart
- **WHEN** registration, login, reorder or recovery succeeds and a cart product is absent from a successful refresh
- **THEN** the normal success flow continues, the customer retains the session and the affected line keeps its details while other products can refresh

#### Scenario: A separate operation fails
- **WHEN** a cart write, stock check or totals refresh fails
- **THEN** the existing failure handling still runs even if product details are also unavailable

### Requirement: A failed import is distinct from a customer removal

After a product lookup fails during cart import, subsequent changes in that tab SHALL preserve the affected Magento item. The next cart change after lookup recovery SHALL restore it with its server quantity and options. A deliberate removal of a visible item SHALL still delete it from Magento.

#### Scenario: Partial or complete import failure
- **WHEN** a pull cannot load a simple item or a bundle with options and the customer edits the cart while search still fails
- **THEN** Magento receives no deletion for either skipped line, including when no earlier lines were imported
- **AND** other items still synchronize

#### Scenario: Search recovers before the next change
- **WHEN** the customer next edits the cart and the previously skipped item's product is available
- **THEN** the item appears once with its original Magento identity, quantity and options, without a new add event or duplicate server write

#### Scenario: The customer adds the skipped product again
- **WHEN** the customer adds a product whose Magento line was skipped and is still missing from the visible cart
- **THEN** the line keeps its Magento identity and options, and its quantity becomes the server quantity plus the added quantity
- **AND** later synchronizations do not add the quantity again, and removing the line deletes it from Magento

#### Scenario: An extra-charge link is opened while its unpaid charge is hidden
- **WHEN** the customer opens the same or a revised extra-charge link and the previous charge for that plushie was skipped during import
- **THEN** the cart holds one charge with the quantity and selections of the opened link, as after a single submission

#### Scenario: Magento rejects the addition to a skipped line
- **WHEN** the customer adds a product whose Magento line was skipped and Magento rejects the write
- **THEN** the failure is reported and the cart shows the line with its original quantity and selections, including after a rejected replacement

#### Scenario: The customer removes a recovered item
- **WHEN** the customer removes a restored item while another item still cannot be imported
- **THEN** Magento deletes only the deliberately removed item
