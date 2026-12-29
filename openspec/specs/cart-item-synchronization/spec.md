# cart-item-synchronization Specification

## Purpose

Limit cart update requests to items the shopper added or changed while preserving the existing synchronization flow.

## Requirements

### Requirement: Select items for update

Adding a product, saving an edit, removing or restoring an option, or changing quantity SHALL mark the affected item with `isModified`. Importing an item from the server SHALL NOT mark it. When synchronization runs, it SHALL select the items to send once, when the merge starts: the marked items and the never-sent additions described below. It SHALL send one `/api/cart/update` request per selected item with its current quantity and options. An item changed or added later SHALL be sent by the synchronization queued for that change. A synchronization SHALL run while any item is marked, even if the cart hash matches; checkout entry SHALL also synchronize then. A remaining mark SHALL NOT make the cart busy. Existing handling of marked items missing from the server remains unchanged.

#### Scenario: Edit one item in a cart loaded from the server
- **WHEN** the shopper saves new options on one of three imported items without changing quantity
- **THEN** the only update request carries the edited item's current quantity and new options

#### Scenario: Remove or restore an option
- **WHEN** the shopper removes or restores an option on one item in an otherwise synchronized cart
- **THEN** that action sends one update for that item alone

#### Scenario: Add a product or change quantity
- **WHEN** the shopper adds a product, adds more of an existing product or changes one item's quantity in a synchronized cart
- **THEN** only the resulting item is updated, once, with its current quantity and options

#### Scenario: Another item changes during synchronization
- **WHEN** the shopper changes B while A is being sent
- **THEN** that synchronization does not send B, B keeps its new values and the next synchronization sends B once

#### Scenario: The cart hash already includes an unsent change
- **WHEN** an item is marked and the recorded cart hash matches the cart
- **THEN** the next synchronization or checkout entry sends the item

### Requirement: Keep the mark until the write finishes

If a failed cart read prevents a write, the item SHALL retain its mark for the next synchronization that runs. When the update request finishes, the mark SHALL clear on rejection or transmission failure, and on success unless the item changed again after it was sent. In that case the item SHALL keep its newer values and its mark, and take the server item ID from the response. Clearing the mark SHALL NOT write other fields of the item. The merge SHALL NOT overwrite or remove a marked or just-sent item based on the snapshot read before the writes, and a totals response SHALL NOT change the quantity of a marked item. When Magento accepts an update, totals requested earlier SHALL be ignored, and a new totals refresh SHALL follow, also when the shopper leaves checkout during the entry synchronization.

#### Scenario: A failed read leaves an edit unsent
- **WHEN** the cart read fails while saving A and the next successful synchronization also includes a change to B
- **THEN** that synchronization sends A and B once each with their current values and skips unchanged items

#### Scenario: An accepted edit survives the merge
- **WHEN** the storefront reads the previous options and then successfully writes the edited options
- **THEN** the cart displays the accepted options and a later change to another item does not resend this edit

#### Scenario: An unsuccessful update finishes
- **WHEN** an item update is rejected or fails during transmission
- **THEN** the existing failure handling runs and a later synchronization does not send the item again solely because of that attempt

#### Scenario: An item changes again while it is being sent
- **WHEN** quantity two is being sent, the shopper adds a unit and Magento accepts quantity two
- **THEN** the cart keeps quantity three, also after a totals response with quantity two, and the next synchronization sends quantity three

#### Scenario: Older totals arrive while another item is being sent
- **WHEN** Magento accepted quantity two of A, B is still being sent, and totals requested before that with quantity one of A arrive
- **THEN** A keeps quantity two, and adding a unit sends quantity three

#### Scenario: Magento returns a numeric customization value
- **WHEN** a cart item from Magento has a number as a customization value
- **THEN** it matches the same value as a string, and changes to other items are still sent

#### Scenario: A first-time addition changes while it is being sent
- **WHEN** the shopper changes a new item before Magento confirms it
- **THEN** the next synchronization updates the added item instead of adding it again

#### Scenario: An item changes again while its first change is rejected
- **WHEN** Magento rejects the first change of an item that has a newer unsent change
- **THEN** the item returns to the quantity and choices Magento last accepted and neither change is sent again

#### Scenario: Another tab replaces the cart during a rejected update
- **WHEN** the cart items are reloaded from another tab while an update is pending and Magento rejects it
- **THEN** the cart keeps the accepted choices and a later quantity change sends them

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
