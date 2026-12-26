# Tasks

## 1. Cart synchronization

- [ ] 1.1 Handle rejected detail batches and absent dictionary entries in `mergeActions.ts`. Cover known, unknown and discontinued products in `mergeActions.spec.ts`; verify accepted changes complete and unrelated write, stock and totals failures keep their existing results.
- [ ] 1.2 Propagate failed option and single-product lookups in `productActions.ts`. Extend `productActions.spec.ts` to distinguish rejected requests from successful misses with and without server options.
- [ ] 1.3 Add typed, in-memory failed import IDs and mutations to the cart store. Update `mergeServerItem` to preserve and restore skipped lines. Test a simple item and a bundle through repeated failures, recovery on the next change, intentional removal, cart replacement and a read-only dry run. Verify no unintended delete, duplicate add or add event.
- [ ] 1.4 Run the real cart and user suites in the app checkout and check login, registration, recovery and reorder completion through the shared merge path. Inspect a local cart in the browser with a failed lookup followed by a successful edit; verify quantities and options return.

## 2. Browser navigation and purchase reporting

- [ ] 2.1 Check `router.history.pending === to` at top-level browser data rejection and use `next()` for a superseded attempt. Test product and gift card failures with Vue Router, including a second address still awaiting URL mapping, a completed second navigation and a duplicate click on the current page. Verify successful misses and parent redirects retain their paths.
- [ ] 2.2 Inspect in-site product navigation in the browser with the product request intercepted. Confirm the existing error page finishes progress and a second destination survives a late failure.
- [ ] 2.3 Remove the unused purchase SKU fetch, helper and import from `EventBusListener.ts`. Extend `EventBusListener.spec.ts` with an unknown SKU and assert no search, one unchanged confirmed purchase payload and no unconfirmed purchase.

## 3. Campaigns, variants and wizard drafts

- [ ] 3.1 Isolate browser price failures in `use-text-directives.ts`, omit unavailable prices and publish only the latest call. Test both product price directive types, fixed and known prices, unchanged server rejection and a delayed failure after a newer campaign renders. Verify its text, coupon link and loading state survive.
- [ ] 3.2 Handle a rejected selection in `filterChangedProduct`. Verify the translated notification, unchanged product, configuration and URL, plus normal success and existing unavailable-combination feedback.
- [ ] 3.3 Clear the shared `loadProductsRushAddons` promise on settlement. Test a rejected shared load followed by a fresh successful request in the same tab, with no automatic retry or false loaded flag.
- [ ] 3.4 Separate failed restore settlement from draft writes in `use-customization-state-preservation.ts` and expose the resume action to the theme. Extend `customization-state-preservation.spec.ts` for rejected pre-merge lookup, no writes or removal before explicit selection, reloading the saved draft, resumed edits, explicit invalidation and a superseded restore.
- [ ] 3.5 Inspect the current campaign link without a missing price, a rejected size or color change and a wizard that can continue after customer reselection following a rush lookup failure. Verify page preselection followed by reload still attempts the saved draft.

## 4. Integration

- [ ] 4.1 Run the maintained tests, core tests, lint and build with the companion theme. Confirm catalog rejection and existing route tests still distinguish failed lookups from successful misses, including category and Storyblok resolution.
