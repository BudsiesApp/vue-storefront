# Design

## Context

Product forms await `cart/addItem` before routing to cross-sells. On a new cart, `addItems` awaits `create → connect → performConnect → sync`. This first synchronization saves the item and waits for totals. The later `sync` in `addItems` already opts out for ordinary adds, too late to shorten the first wait. With a connected cart, `create` does no synchronization.

## Goals / Non-Goals

**Goal:** Reuse the connected-cart wait policy at the point where the first write happens. Keep the existing action result, error handling and serialized coupon processing.

**Non-goals:** Changing request latency, routing, authentication, merging, checkout, analytics, or the Bulk Orders branch.

## Decisions

1. **Choose the wait at the call to `create` in `itemActions.ts`.** Pass `waitForTotalsUpdate: forceServerSilence || Boolean(getters.getPendingCouponCode)`. Server imports use `forceServerSilence` and must not opt out. The later `shouldRetryPendingCoupon` check depends on an already connected cart, so it cannot identify a coupon saved before creation. Keep that later check and sync intact.

2. **Forward the option in `connectActions.ts`, defaulting to `true`.** Allow `create` to accept the optional flag alongside `ignoreClientItemsCount`, preserving calls without a payload. Pass it to `connect`, which already forwards `ConnectOptions` to `performConnect`. Include it in the selected `sync` or recovery `performSync` payload. Retain the recovery path inside the current synchronization and leave pending-coupon application in the owning `sync`.

   `merge` already awaits item writes before it decides whether to await the methods/totals and product-data work. Reuse its background path and keep awaiting `create` and merging its diff log. Detaching `create` would allow navigation before the save and lose the rejection that `throwServerErrorFromDiffLog` passes to the form. Skipping the refresh would leave the cart without updated prices.

3. **Keep the default wait outside shopper adds.** Guest startup calls `sync` then `create`; signed-in startup calls `connect`. `sessionAfterStarted` waits for `synchronizeCart` before releasing email-link authentication. The subsequent guest/customer merge awaits `pullServerCart → sync`. A global opt-out would let sign-in replace a guest cart while startup was still refreshing it. Neither the session nor the merge needs a new wait on unrelated in-flight work.

4. **Test completion order through Vuex.** The core item unit test mocks `create`, so its dispatch assertions cannot catch the missed wait. Use a maintained cross-module test under `src/modules/shared/test/unit/` with the real cart actions, getters and mutations. Follow the store setup in `orders-history/test/unit/cart-pull-totals.spec.ts` and the delayed response pattern in `google-tag-manager/test/unit/add-to-cart.spec.ts`. Control API promises and observe results before and after releasing them, without timing thresholds. Keep the existing core tests consistent with the new payloads.

## Risks / Trade-offs

- **A customer can reach the cart before totals arrive.** The companion `vsf-capybara` change for #37475 covers the summary in that interval, including when `CrossSells.vue` immediately redirects because neither list has products. Use both changes together.
- **The background refresh can overlap later activity.** A duplicate refresh or sign-in during that window remains possible. A cart-creation 401 followed by the existing guest retry may still wait for totals.
- **A quantity change can overlap the first refresh.** #30060 handles this for the detailed cart's quantity selector and for the Edit form, which both mark the item as modified. Applying totals keeps the quantity of a modified item. When Magento accepts the write, a new refresh number makes totals requested earlier outdated, and the synchronization requests new ones. A modified item requires a synchronization even if the cart hash matches. The theme therefore does not disable the quantity selector while totals are pending.
- **The Add event fires earlier.** Its existing default currency fallback applies if totals are missing. Cart-view reporting still waits for the cart to settle.
