# Tasks

## 1. Cart synchronization

- [ ] 1.1 Handle rejected detail batches and absent dictionary entries in `mergeActions.ts`. Cover known, unknown and discontinued products in `mergeActions.spec.ts`; verify accepted changes complete and unrelated write, stock and totals failures keep their existing results.
- [ ] 1.2 Propagate failed option and single-product lookups in `productActions.ts`. Extend `productActions.spec.ts` to distinguish rejected requests from successful misses with and without server options.
- [ ] 1.3 Add typed, in-memory failed import IDs and mutations to the cart store. Update `mergeServerItem` to preserve and restore skipped lines. Test a simple item and a bundle through repeated failures, recovery on the next change, intentional removal, cart replacement and a read-only dry run. Verify no unintended delete, duplicate add or add event.
- [ ] 1.4 Run the real cart and user suites in the app checkout and check login, registration, recovery and reorder completion through the shared merge path. Inspect a local cart in the browser with a failed lookup followed by a successful edit; verify quantities and options return.

## 2. Browser navigation and purchase reporting

- [ ] 2.1 Update the top-level browser data guard and track the active navigation. Exercise rejected product and gift card loads with a router test, including failure during and after a second navigation. Verify successful misses and parent redirects retain their paths.
- [ ] 2.2 Inspect in-site product navigation in the browser with the product request intercepted. Confirm the existing error page finishes progress and a second destination survives a late failure.
- [ ] 2.3 Remove the unused purchase SKU fetch, helper and import from `EventBusListener.ts`. Extend `EventBusListener.spec.ts` with an unknown SKU and assert no search, one unchanged confirmed purchase payload and no unconfirmed purchase.

## 3. Campaigns, variants and wizard drafts

- [ ] 3.1 Isolate browser price lookup failures in `use-text-directives.ts` and omit unavailable product price parts. Test a campaign switch with coupon links, fixed and known prices, both missing price directive types and unchanged server rejection.
- [ ] 3.2 Handle a rejected selection in `filterChangedProduct`. Verify the translated notification, unchanged product, configuration and URL, plus normal success and existing unavailable-combination feedback.
- [ ] 3.3 Handle a rejected pre-merge lookup in `use-customization-state-preservation.ts`. Extend `customization-state-preservation.spec.ts` to verify settlement without draft removal or overwrite, normal subsequent edits, explicit invalidation and a superseded restore.
- [ ] 3.4 Inspect the affected browser states: current campaign link without a missing price, a rejected size or color change and a wizard that can continue after product reselection.

## 4. Integration

- [ ] 4.1 Run the maintained tests, core tests, lint and build with the companion theme. Confirm catalog rejection and existing route tests still distinguish failed lookups from successful misses, including category and Storyblok resolution.
