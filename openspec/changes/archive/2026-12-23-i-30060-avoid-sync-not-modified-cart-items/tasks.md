# Tasks

## 1. Mark shopper changes

- [x] 1.1 Add `CartItem.isModified` and carry the server-import source through the add path. Test that new additions, increments and `CART_UPD_ITEM` mark the stored item while imports and ordinary local patches stay unmarked.
- [x] 1.2 Rename the edit action to `cart/editItem`, mark the item in its local patch and switch the Petsies helper. Remove the old action name and forced-write option from app and Petsies source and tests. Verify both names are absent and the edit payload and totals wait setting are preserved.

## 2. Limit writes during the existing merge

- [x] 2.1 Select updates in `synchronizeServerItem`. Test that each marked item sends one request with its current quantity and options, imported items send none, and an unmarked quantity difference takes the server quantity even with client precedence.
- [x] 2.2 Remove only an unmarked confirmed item missing from a successful read. Test that no request is sent for it, the other items continue through the merge and a never-sent addition is still submitted.
- [x] 2.3 Clear the mark after each completed write and skip stale copies of marked or just-sent items. Test that an unsent edit survives a failed pull, an accepted edit survives both passes, and successful, rejected or failed writes are not repeated on the next unrelated change.

## 3. Check integration

- [x] 3.1 Run affected cart and Petsies tests using `yarn test:unit:core` and `yarn test:unit:maintained`, and lint changed files. Confirm the targeted checks pass.
- [x] 3.2 Inspect the Petsies cart in the development browser with at least three items. Verify that editing one item's options, removing an option and restoring it each send one `/api/cart/update` for that item and that the accepted selections remain visible.
