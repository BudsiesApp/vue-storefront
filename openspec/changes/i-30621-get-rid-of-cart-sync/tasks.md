# Tasks

## 1. Cart operation order and connections

- [x] 1.1 Generalize the existing promise chain for writes and full reads. Update queue tests to verify FIFO order behind startup, release on rejection, continuous busy state, idle waits and reconnect without self-waiting.
- [x] 1.2 Separate token creation from pulling in `connectActions.ts`. Test first guest creation without a pull, creation failure without an update, customer startup and a single guest merge with attribution events.
- [x] 1.3 Reset old items, totals, waiting work and recovery state on clear or ID change. Test late success, failure and cart-not-found responses around logout, login and recovery, including reconnection to an unchanged ID.

## 2. Direct requests and read-only recovery

- [x] 2.1 Replace merge-based request construction and optimistic item mutations with direct add, edit and delete. Replace the modified-item, merge and item action tests with request counts, validation, repeat-add payloads, distinct options, sequential multi-add and unchanged state before confirmation. Verify `clientNotifications` contains one added-product confirmation per confirmed first or repeat add and none for failures, stale responses, edits or quantities. Keep `spawnNotification` unchanged.
- [x] 2.2 Map saved and pulled lines using the existing product helpers and Budsies event. Merge returned attributes over submitted ones. Test changed, known and missing IDs, bundle SKU preservation, exact deletion and saved gift card choices in the cart suites.
- [x] 2.3 Implement authoritative `pullServerCart` with concurrent catalog lookup and refresh. Test that early totals wait for complete lines before application and ID checks and no incomplete line reaches display or storage. Reject the lookup after totals arrive: verify the known line keeps its catalog data and gets the server quantity, only the unresolved new line is omitted, totals apply and the read settles without an empty-cart signal. Cover missing products, stale results, replacement without writes, same-cart failure, changed-cart isolation and empty checkout signals in the cart suites, `cart-pull-totals.spec.ts` and `event-bus-domain-flows.spec.ts`.
- [x] 2.4 Classify rejected requests, HTML gateway pages and failed responses without text in `createCartError`. Test a 500 with `result: { code: 'ECONNRESET' }`, explicit text rejection, missing item versus cart, terminal 401 and immediate errors before recovery for non-add writes. Check replaced-cart errors leave the new cart untouched.
- [x] 2.5 Verify that a gift card confirmed by the pull follows normal email and navigation rules once. A failed pull, unmatched card or rejection keeps inputs and shows one error. Preserve existing card payload and identity tests.
- [x] 2.7 For every add without a usable answer await one `readCart` inside the queue. Use `productsEquals` and require `qty >= previous + added`. Remove `plushieRetries`, its state, mutations, action branches, prerequisite pull and entire associated test block in `cart-recovery.spec.ts`. Test one write and one pull, delayed feedback, standard and custom adds, quantities below, at and above the threshold, unrecognized lines, failed pull, missing cart, one initial refresh, pending coupons and sequential multi-add.

## 3. Quantities, refresh and checkout

- [x] 3.1 Keep per-line timers for pending quantities. Flush waiting timers and await `waitForCartSync`. Check two lines, intervening totals, changed IDs, removal, navigation and rejection.
- [x] 3.2 Replace hash decisions with refresh state, retain the existing request chain and guard application across methods and totals. Test ordinary completion before totals, option waits, skipped empty or redundant refreshes, out-of-order results and bounded correction of mismatched item IDs.
- [x] 3.3 Persist scoped totals and restore only matching display amounts. Update cache, mutation, getter and payment-readiness tests for old or mismatched data, failed first refresh, clearing, pending quantities and manual retry. Lose a quantity or removal response and fail its recovery pull: verify express stays blocked without an extra message until a read and its refresh succeed, while standard checkout entry remains available.
- [x] 3.4 Update pending and external coupon handling. Apply saved codes only after an add, after a page-load cart read or at checkout entry. Test queue and refresh waits, preserving an active coupon, a second refresh after application and no decision based on restored amounts.
- [x] 3.5 Replace checkout's hash and sync call with the awaited quantity flush, pending coupon and checkout totals refresh. In `checkout-entry-flow.spec.ts`, verify checkout awaits a waiting or running quantity write without duplicating it. Cover success, failed recovery, entry cancellation and empty-cart handling.

## 4. Browser tabs

- [x] 4.1 Extend the existing cart storage listener and cache handler for scoped, non-echoing intake. Test immediate items, totals, ID and pending code, clearing and isolated pending quantities. Verify matching live totals replace payment and subsequent analytics amounts in an already-refreshed tab, while a tab without local success remains display-only.
- [x] 4.2 Debounce line confirmations and catch up on visibility and reconnect. Replace only `cart/load` in `offline-order/helpers/onNetworkStatusChange.ts`. Check missed line changes, hidden bursts and agreement without a refresh unless one is due.
- [x] 4.3 Invalidate running totals and request a read when shared data changes during active work. Keep checks for obsolete reads and older amounts overwriting newer ones.

## 5. Integrations and removal

- [x] 5.1 Share add completion for direct and pull-confirmed saves. In `add-to-cart.spec.ts` verify one hook and one `add_to_cart` with added units, confirming line price or fallback and submitted metadata. Failed adds, edits, ordinary reads and tab events send none. Preserve removal, raffle and countdown coverage.
- [x] 5.2 Gate GTM totals sources including shipping and payment. Update `cart-startup.spec.ts` and checkout coverage for once-per-visit settlement, cached display amounts, same-cart successful fallback and no analytics requests. Resolve totals before a new product lookup and verify `view_cart` and `begin_checkout` wait and include the product name, internal ID, category and price.
- [x] 5.3 Remove the merge, `cart/sync`, `serverPull`, `configureItem`, `forceClientState`, `mergeQty`, `dryRun`, `forceServerSilence`, `server-import`, `clear`'s `sync` option, `beforeSync`, `afterSync`, `beforeMerge`, `servercart-after-diff`, `DiffLog` and its helpers. Check runtime, types and tests for obsolete references, including clear, reorder, stock, connection and shipment callers.
- [x] 5.4 Remove `isModified`, the cart hash, `current-cart-hash`, hash getters, `calcItemsHmac`, obsolete tests, `isCartSyncEnabled` and cart settings `synchronize`, `serverMergeByDefault`, `serverSyncCanRemoveLocalItems` from defaults and templates. Verify no remaining consumers and preserve independent stock and totals settings.
- [x] 5.5 With the theme, run `yarn lint`, `yarn test:unit:core`, `yarn test:unit:maintained` and check Braintree readiness. Verify express stays blocked after a successful change while reads fail, with standard entry available. Inspect gift card feedback after a lost response in the development browser.
- [x] 5.6 Update the Purpose in `openspec/specs/cart-item-synchronization/spec.md` directly to describe one server-confirmed write per chosen line and read-only cart replacement. Verify the old promise to preserve the merge flow is gone and `openspec validate cart-item-synchronization --type spec --strict` passes.
