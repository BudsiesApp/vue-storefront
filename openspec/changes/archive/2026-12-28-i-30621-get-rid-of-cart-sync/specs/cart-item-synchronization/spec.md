# Spec Delta

## MODIFIED Requirements

### Requirement: Select items for update
The storefront SHALL send one item request per add, edit, quantity change or removal without a routine pull, persist the affected line's result and refresh totals. Totals requested before an accepted change SHALL be ignored. Removing the last line SHALL clear totals without requesting them.

#### Scenario: Add a product or change quantity
- **WHEN** a guest adds a product, then adds more
- **THEN** the first add creates the cart if needed; the repeat sends the existing ID and combined quantity
- **AND** a quantity edit sends the requested total

#### Scenario: Edit one item in a cart loaded from the server
- **WHEN** Magento accepts an edit
- **THEN** the saved line replaces the original even if its ID changed; deletion uses the current ID

#### Scenario: Remove or restore an option
- **WHEN** a shopper removes or restores an upgrade
- **THEN** one update sends the affected line's current quantity and new selections

#### Scenario: Older totals arrive while another item is being sent
- **WHEN** Magento accepted quantity two of A, B is still being sent, and totals requested before that with quantity one of A arrive
- **THEN** A keeps quantity two, and adding a unit sends quantity three

#### Scenario: A later product of the same add is rejected
- **WHEN** several products are added together and Magento rejects one after accepting another
- **THEN** the shopper sees the error, the accepted line stays and its totals are refreshed

#### Scenario: Magento returns a numeric customization value
- **WHEN** a cart item from Magento has a number as a customization value and the shopper adds the same product with that value as a string
- **THEN** the storefront treats both as the same line and sends the combined quantity

#### Scenario: Save your spot in line
- **WHEN** a cart action occurs during the production spot countdown
- **THEN** only a confirmed custom product add SHALL end it; edits, quantity changes, pulls and reorders leave it running

## REMOVED Requirements

### Requirement: Keep the mark until the write finishes
**Reason**: Each item request has its own result.
**Migration**: Apply the saved line on success and report failures to the caller.

### Requirement: Reconcile unmarked items without writing them back
**Reason**: Magento supplies the complete list on a pull.
**Migration**: Replace local lines from the pull without sending local additions or deletions.

## ADDED Requirements

### Requirement: Send waiting quantities in sequence
The storefront SHALL keep the latest quantity per line outside the confirmed cart and send the waiting values one second after the last quantity change. Checkout entry and other in-app departures from the cart SHALL trigger immediate submission. A batch with no saved quantity SHALL NOT refresh totals.

#### Scenario: One of two quantities is rejected
- **WHEN** Magento rejects the first change
- **THEN** the shopper sees the error and the confirmed quantity, the second change still runs and totals refresh once after both requests

#### Scenario: Checkout starts during a quantity change
- **WHEN** a quantity is waiting or already being sent
- **THEN** checkout waits for the write without duplicating it and continues with confirmed quantities

### Requirement: Detect additions and removals on another device
The storefront SHALL compare item IDs in both directions after a successful totals refresh following a change. It SHALL also pull then if a line has no product details. Failed refreshes and refreshes following pulls SHALL NOT trigger a pull.

#### Scenario: A line appears on only one side
- **WHEN** the cart is idle and an ID appears only in fresh totals or only in the local cart
- **THEN** the storefront pulls once and refreshes the resulting totals
