# Tasks

## 1. Catalog and preview data

- [x] 1.1 Extend the Petsies catalog definitions, preference and name mappings and SKU query for both keepsakes. Test that the request includes each SKU once and saved codes resolve to cart labels without loading the page.
- [x] 1.2 Resolve enabled memorial options on request using bundle data and SKU prices. In `constructor-catalog.spec.ts`, verify the full ordered list for all Forevers sizes (Memory Pocket then Heartbeat Sound Insert last), Huggables (Sneak Peek, Weighted Plush, Heartbeat Sound Insert), no matching options and ordinary gifts. Check price selection, combined keepsakes and regular size restrictions.
- [x] 1.3 Carry the typed `is_memorial` flag through `adaptGiftCardImage`. Extend `constructor-contract.spec.ts` with marked, unmarked and older images and verify existing preview fields survive.

## 2. Cart contract

- [x] 2.1 Type and forward the optional answer in shared product options and remove it alongside other gift options for existing-line updates. Extend `cart-item-update.spec.ts` to check first add, matched line and quantity-only payloads with and without builder choices.
- [x] 2.2 Include the answer in Amasty item identity. Exercise `productChecksum.spec.ts` and `gift-card-reconciliation.spec.ts` locally for otherwise identical cards, reload matching without a duplicate add, and unchanged legacy identity. Run the core tests locally because maintained CI excludes them.

## 3. App and theme integration

- [x] 3.1 Pin the Petsies theme revision implementing automatic selection until a manual pick. Check the gitlink and run the paired gift card tests and app type checks against that revision. Verify the first question on amount-only paths, single upgrade list and matching design in both previews and the cart after answer changes.
