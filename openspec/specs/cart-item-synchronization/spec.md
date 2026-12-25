# cart-item-synchronization Specification

## Purpose

Send one server-confirmed cart write for each line the shopper chose to add, change or remove, and replace the cart from the server with reads that write nothing back.

## Requirements

### Requirement: Select items for update

Adding a product, saving an edit, removing or restoring an option, or changing quantity SHALL mark the affected item with `isModified`. Importing an item from the server SHALL NOT mark it. When synchronization runs, it SHALL send one `/api/cart/update` request per marked item with its current quantity and options, skipping unmarked items except for never-sent additions described below. Existing handling of marked items missing from the server remains unchanged.

#### Scenario: Edit one item in a cart loaded from the server
- **WHEN** the shopper saves new options on one of three imported items without changing quantity
- **THEN** the only update request carries the edited item's current quantity and new options

#### Scenario: Remove or restore an option
- **WHEN** the shopper removes or restores an option on one item in an otherwise synchronized cart
- **THEN** that action sends one update for that item alone

#### Scenario: Add a product or change quantity
- **WHEN** the shopper adds a product, adds more of an existing product or changes one item's quantity in a synchronized cart
- **THEN** only the resulting item is updated, once, with its current quantity and options

### Requirement: Keep the mark until the write finishes

If a failed cart read prevents a write, the item SHALL retain its mark for the next synchronization that runs. When the update request finishes, the mark SHALL clear on success, rejection or transmission failure. The merge SHALL NOT overwrite a marked or just-sent item with the snapshot read before the writes.

#### Scenario: A failed read leaves an edit unsent
- **WHEN** the cart read fails while saving A and the next successful synchronization also includes a change to B
- **THEN** that synchronization sends A and B once each with their current values and skips unchanged items

#### Scenario: An accepted edit survives the merge
- **WHEN** the storefront reads the previous options and then successfully writes the edited options
- **THEN** the cart displays the accepted options and a later change to another item does not resend this edit

#### Scenario: An unsuccessful update finishes
- **WHEN** an item update is rejected or fails during transmission
- **THEN** the existing failure handling runs and a later synchronization does not send the item again solely because of that attempt

### Requirement: Reconcile unmarked items without writing them back

An unmarked item with a different server quantity SHALL take the server quantity. An unmarked, previously confirmed item missing from a successful read SHALL be removed locally without a request for it. Other items SHALL remain in the cart and continue through synchronization. A local addition that never reached the server SHALL still be sent.

#### Scenario: The server has a different quantity
- **WHEN** a pull returns quantity three for an unmarked item with local quantity two
- **THEN** the local quantity becomes three without an update request for that item

#### Scenario: A confirmed item has disappeared
- **WHEN** a successful pull has no match for an unmarked item previously present on the server
- **THEN** only that item is removed locally, no request is sent for it and remaining marked items still synchronize

#### Scenario: A local addition has never reached the server
- **WHEN** a successful pull has no match for a local addition without a server item ID, including one cached before marks existed
- **THEN** synchronization submits it once as a new item
