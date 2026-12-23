# Proposal

## Why

Saving one custom product currently sends an update for every item in the cart. Each unnecessary request slows down the save.

## What Changes

- Mark the item the shopper adds, edits or changes in quantity. During synchronization, send its current quantity and options once. Server imports stay unmarked.
- Keep the mark if the cart read prevents the write. Clear it when the write finishes and protect the item from the older cart snapshot.
- For unmarked items, accept the server quantity and remove a previously confirmed item locally if it has disappeared from the server. Keep sending new local additions.
- **BREAKING**: Rename the edit action to `cart/editItem` and remove the option that forces updates for the entire cart.

## Capabilities

### New Capabilities

- `cart-item-synchronization`: Select which cart items an existing synchronization writes and reconcile unmarked items without sending updates for them.

### Modified Capabilities

None.

## Impact

The change affects the app's Vuex cart and the Petsies theme's shared edit helper. Other themes inherit the change through the usual `petsies-theme` merges. The API, synchronization triggers and error handling stay unchanged.
