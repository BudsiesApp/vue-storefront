# Design

## Context

The Petsies helper `use-add-to-cart.ts` uses the same save action for edit forms and for removing or restoring options. Today it forces writes for the whole cart. The cart page changes quantity by committing `CART_UPD_ITEM` directly. The shared cart reads the server cart once, sends updates in the client pass of `merge`, then processes the same snapshot in the server pass.

## Goals / Non-Goals

Limit writes within a synchronization that already runs. Keep the existing scheduling, item matching, API payloads, response handling and UI. No changes to checkout, totals, guest login or analytics.

## Decisions

### Mark the stored item at the point of change

Add optional `isModified` to `CartItem`. A mark captures an option-only save without comparing product fields. The existing cart cache persists the item and the request builder already selects the API fields.

- Carry the existing `source: 'server-import'` through `addItems` to `CART_ADD_ITEM`. Mark shopper additions, including increments of an existing record. Leave imports unmarked.
- Set the mark in `CART_UPD_ITEM` with the quantity. Use `Vue.set` when adding the field to an existing record.
- Rename the edit action to `cart/editItem`. Include the mark in its local product patch, then dispatch the existing sync. Keep `updateItem` local and neutral so server and catalog patches do not mark items. Switch the Petsies helper to the renamed action and remove the cart-wide forced-write option throughout the call chain.

### Select writes in `synchronizeServerItem`

Keep `productsEquals`, the existing dry-run behavior and the server-only item paths. After a successful pull, use the following decisions for local items:

| Item | Action |
| --- | --- |
| Marked, with a match | Call `updateServerItem` once with current local quantity and options before any pulled values can replace them. |
| Unmarked, with a match | Send nothing. If quantity differs, apply just the server quantity through a local `updateItem` patch for the matched record. |
| Unmarked, no match, previously confirmed (`server_item_id` or `item_id`) | Commit `CART_DEL_ITEM` with `removeByParentSku: false` and continue. |
| No match, never confirmed | Keep sending the local addition, including cached additions without a mark. |
| Marked, no match, previously confirmed | Keep the existing missing-item branch. |

For matched items, neither `forceClientState` nor a quantity mismatch authorizes a write for an unmarked item. Apply the quantity decision in the client pass even when the server pass would skip that match. Remove an unmarked missing confirmed item even with `serverSyncCanRemoveLocalItems: false`.

### Clear the mark without applying stale data

Clear `isModified` on a retained item through a cached Vuex mutation when its write attempt finishes, including a rejected response or a thrown request. Leave the existing response processing intact. A failed pull never reaches the write, so it leaves the mark in place. Do not clear marks for the cart as a whole.

Before the client pass, `merge` finds the server copies of marked items. If `productsEquals` throws during this search, treat that pair as a non-match and continue searching. Skip the matched copies in the server pass because they predate the writes. This prevents stale fields from reaching just-sent or still-marked items, even through the fallback for incomplete fields. Keep normal reconciliation for other records.

When the server rejects an update, `restoreQuantity` restores the quantity read for the matched item in the current pull. It uses `prev_qty` only when the server quantity is unavailable. An unmarked item can take the server quantity without updating `prev_qty`, so restoring `prev_qty` first could undo that earlier reconciliation.

## Risks / Trade-offs

- Saving unchanged values can mark the item and cause one extra write. This avoids comparing option data.
- The mark selects items only when synchronization runs. Existing hash checks, concurrent changes and cart replacement still determine whether the item reaches that point.
- Existing rejection behavior remains: automatic notifications stay enabled, any rejected item can fail the initiating action, and quantity rollback does not restore rejected options. Update 404s retain their current handling.
