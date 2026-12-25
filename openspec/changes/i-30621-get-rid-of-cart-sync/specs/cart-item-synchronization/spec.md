# Spec Delta

## MODIFIED Requirements

### Requirement: Select items for update
The storefront SHALL send one item request for each add, edit, option change, quantity change or removal. It SHALL apply the response only to the chosen line, persist the result and refresh totals. An ordinary change SHALL require no cart pull.

#### Scenario: Add a product or change quantity
- **WHEN** a guest adds a product and later adds more of the same product
- **THEN** the first add creates a cart if needed and appends the saved line
- **AND** the repeat add sends the matching line's ID and combined quantity and replaces that line
- **AND** setting a quantity sends the requested total for that line

#### Scenario: Edit one item in a cart loaded from the server
- **WHEN** Magento accepts an edit
- **THEN** the saved line replaces the original even if its ID changed
- **AND** a subsequent confirmed deletion removes only that line by ID

#### Scenario: Remove or restore an option
- **WHEN** a shopper removes or restores an upgrade
- **THEN** one update sends the affected line's current quantity and new selections

#### Scenario: Last line removed
- **WHEN** a confirmed deletion leaves the cart empty
- **THEN** the storefront clears totals without requesting them

## REMOVED Requirements

### Requirement: Keep the mark until the write finishes
**Reason**: Each item request has its own result.
**Migration**: Apply the saved line on success and report failures to the caller.

### Requirement: Reconcile unmarked items without writing them back
**Reason**: Magento supplies the complete list on a pull.
**Migration**: Replace local lines from the pull without sending local additions or deletions.

## ADDED Requirements

### Requirement: Send waiting quantities in sequence
The storefront SHALL keep the latest quantity per line outside the confirmed cart and send the waiting values one second after the last quantity change. Checkout entry and other in-app departures from the cart SHALL trigger immediate submission.

#### Scenario: One of two quantities is rejected
- **WHEN** Magento rejects the first change
- **THEN** the shopper sees the error and the confirmed quantity, the second change still runs and totals refresh once after both requests

#### Scenario: Checkout starts during a quantity change
- **WHEN** a quantity is waiting or already being sent
- **THEN** checkout waits for the write without duplicating it and continues with confirmed quantities

### Requirement: Include items added on another device
The storefront SHALL use the item IDs in refreshed totals to detect an extra server line. A refresh following a pull SHALL NOT trigger another pull.

#### Scenario: Another device has added an item
- **WHEN** a change finishes, the cart is idle and the refreshed totals include an unknown item ID
- **THEN** the storefront pulls the server cart once and refreshes the resulting totals
