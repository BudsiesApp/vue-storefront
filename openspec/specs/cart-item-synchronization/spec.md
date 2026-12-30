# cart-item-synchronization Specification

## Purpose

Send one server-confirmed cart write for each line the shopper chose to add, change or remove, and replace the cart from the server with reads that write nothing back.

## Requirements

### Requirement: Select items for update
The storefront SHALL send one item request per add, edit, quantity change or removal without a routine pull, persist the affected line's result and refresh totals. Totals requested before an accepted change SHALL be ignored. Removing the last line SHALL clear totals without requesting them.

#### Scenario: Add a product or change quantity
- **WHEN** a guest adds a product, then adds more
- **THEN** the first add creates the cart if needed; the repeat sends the existing ID and combined quantity
- **AND** a quantity edit sends the requested total

#### Scenario: Edit one item in a cart loaded from the server
- **WHEN** Magento accepts an edit
- **THEN** the saved line replaces the original even if its ID changed; deletion uses the current ID

#### Scenario: Change a product that never reached Magento
- **WHEN** a shopper removes a stored line without a Magento item ID
- **THEN** only that line is removed, without a deletion request
- **AND** a quantity change of such a line is ignored, and a saved product replaces it only if it is the same product
- **AND** the next pull drops such lines, because Magento does not have them, also when refreshed totals show the difference right after an add

#### Scenario: The cart has two products for one ordered plushie
- **WHEN** a shopper adds an extra charge while the cart has an upgrade for the same plushie, or the other way round
- **THEN** the added product gets its own line, because products for one plushie are equal only with the same SKU
- **AND** refreshed totals change only the line with their item ID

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

### Requirement: Send waiting quantities in sequence
The storefront SHALL keep the latest quantity per line outside the confirmed cart and send the waiting values one second after the last quantity change. Checkout entry and other in-app departures from the cart SHALL trigger immediate submission. A batch with no saved quantity SHALL NOT refresh totals.

#### Scenario: One of two quantities is rejected
- **WHEN** Magento rejects the first change
- **THEN** the shopper sees the error and the confirmed quantity, the second change still runs and totals refresh once after both requests

#### Scenario: Checkout starts during a quantity change
- **WHEN** a quantity is waiting or already being sent
- **THEN** checkout waits for the write without duplicating it and continues with confirmed quantities

#### Scenario: Checkout sends a waiting quantity
- **WHEN** checkout entry itself sends a waiting quantity and Magento saves it
- **THEN** one refresh of shipping methods, payment methods and totals covers the quantity and the entry, and it still detects additions and removals on another device
- **AND** that refresh also runs when the shopper leaves checkout or the entry ends early after the save

### Requirement: Detect additions and removals on another device
The storefront SHALL compare item IDs in both directions after a successful totals refresh following a change. It SHALL also pull then if a line has no product details. Failed refreshes and refreshes following pulls SHALL NOT trigger a pull.

#### Scenario: A line appears on only one side
- **WHEN** the cart is idle and an ID appears only in fresh totals or only in the local cart
- **THEN** the storefront pulls once and refreshes the resulting totals
