# Tasks

## 1. Capture the wait boundaries

- [x] 1.1 Add a Vuex regression suite in `src/modules/shared/test/unit/` using real cart add, create, connect, sync, merge and totals actions with stubbed API responses. Hold the first item write, then release it with totals still pending. Assert that `cart/addItem` waits for the save, resolves before totals, and leaves one saved line with the requested quantity and updated totals once released. Confirm this timing assertion catches the current regression.
- [x] 1.2 Use the same setup to verify that an item rejection reaches the caller as the existing server error and that a pending coupon keeps the first add waiting through the initial refresh, coupon application and resulting totals.
- [x] 1.3 Exercise `cart/synchronizeCart` for guest startup with local items needing creation and signed-in startup via `connect`, plus `cart/mergeGuestAndCustomer` with a populated merged cart. For each, confirm the totals request starts, the action remains pending while its response is held, and the resulting cart and totals are available on completion.

## 2. Carry the wait option through cart creation

- [x] 2.1 In `core/modules/cart/store/actions/connectActions.ts`, forward optional `waitForTotalsUpdate` from `create` through `connect` and `performConnect` to `sync` or `performSync`. Preserve the default wait and `ignoreClientItemsCount`. Update affected expectations in `connectActions.spec.ts` and check both normal and recovery dispatches.
- [x] 2.2 In `itemActions.ts`, opt out when awaiting `create` only when neither a pending coupon nor `forceServerSilence` is present. Retain the diff log and connected-cart flow. Update `itemActions.spec.ts` and run the new maintained suite to verify the timing cases pass.

## 3. Check integration

- [x] 3.1 Run `yarn test:unit:core` locally and `yarn test:unit:maintained` with the companion theme, checking the cart, coupon, startup, merge and existing-cart add coverage.
- [x] 3.2 With the companion theme, inspect a first add in the development browser with the totals response delayed. Confirm cross-sells opens after the successful item write and before totals, then inspect the cart as described in the companion theme tasks during the same run.
