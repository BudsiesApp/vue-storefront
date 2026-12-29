# Design

## Context

`fetchDefaultActiveCampaignData` supplies the server campaign and both discount maps. In the browser, two Vuex actions and the storage event handler commit `SET_CAMPAIGN_CONTENT`. The promotion module's subscriber persists that content and updates product and cart discounts. A single early commit can therefore change both the banner's conditional markup and prices before Vue attaches to the server HTML.

Root mount hydrates the layout, banner and synchronous page content. Preserving that layout keeps the server HTML for Storyblok blocks visible while their asynchronous components load. Those blocks hydrate separately, even when already visible.

## Goals / Non-Goals

**Goal:** Defer only browser campaign content at these entry points, keeping session start, cart synchronization, request selection and root mount in their current order.

**Non-goals:** Editing `Banner.vue`, `MBlockStory` or lazy hydration; addressing unrelated mismatches such as currency, or stale cached HTML.

## Decisions

### Signal completion of the root mount in core

Add a no-payload `afterAppMounted` listener with `createListenerHook` in `core/hooks.ts`. In `core/client-entry.ts`, use one mount function from both `router.onReady` and the initial `beforeResolve` branch. Keep the existing mount conditions and run the executor once, immediately after `app.$mount('#app')` returns. Vue completes root hydration inside that call. `afterAppInit` runs too early, and a Vue instance `hook:mounted` listener would tie the module to a Vue 2 API.

### Let each action finish while the latest content waits

Register the promotion helper in the client-only module initialization, before either mount path. In `helpers/wait-for-app-mount.ts`, keep a mounted flag and one optional callback shared by the request and storage paths. Before mount each new content change replaces the callback. On the hook, mark the app mounted, take and clear the callback and run it if present. After that, run callbacks inline. A pending clear is a callback that commits `undefined`, distinct from no pending change.

In `store/actions.ts`, `fetchActiveCampaign` and `updateActiveCampaign` commit the token on response for cart creation, pass only the content commit to the helper and finish normally. `fetchActiveCampaign` returns its original response immediately. The session listener awaits that response to decide whether to start `updateActiveCampaign`; awaiting mount in the action would delay the second request. The service already maps failures to empty campaigns. Leave the server default action outside the helper because SSR never mounts.

One callback avoids a queue of promise continuations: replaying an older response would persist stale content and could overwrite a later cross-tab value before reading it. Fixing the banner alone would leave the price updates exposed.

Both actions save the response content to storage when it arrives, before and after mount, and then pass only the Vuex commit to the helper. Commits never write campaign content: the cache handler has no content branch. Storage therefore always holds the latest campaign, and applying a pending change at mount cannot overwrite a newer value that another tab saved just before mount, which that tab's still-queued storage event would otherwise read. A pending clear commits without removing storage for the same reason. The service always returns content (`{}` when empty), so the save needs no removal branch. The server default action never runs in the browser and needs no save.

### Discard outdated directive processing

`processDirectivesInText` in `src/modules/shared/composables/use-text-directives.ts` numbers each invocation. When the awaited product or statistic loading finishes, a run that is no longer the latest neither passes its parts to the caller nor resets `isDirectivesProcessing`. Without it, the server banner's description can finish loading after a campaign applied at mount and overwrite the new description while the new title stays. The guard serves every caller of the composable and leaves `Banner.vue` unchanged.

### Keep price markup stable in Storyblok blocks

Storyblok blocks can hydrate after the campaign changes, so waiting for root mount does not protect them. Their price markup therefore does not depend on a discount. The rich text `PriceComponent` renders the regular price for every promo price, and the theme's `o-product-card` fills the badge and price slots of the Storefront UI card with all price elements. `v-show` hides the unused ones from sight and from screen readers. Hydration applies `v-show` and updates differing text without a mismatch. The slots avoid a patch to Storefront UI.

### Preserve synchronous storage handling after mount

In `helpers/get-local-storage-items.function.ts`, defer only campaign content, including its removal and the content part of a full clear. Read and parse the current value at commit time. A keyed change uses the matched key. A full clear has no key, so it reads all four stored values and clears only the missing ones: this tab can save a newer campaign before the clear event arrives. `getMultiStoreLocalStorageKey` in the shared module holds the key naming rules for both cases. Keep token, last closed banner version and production spot expiration updates synchronous.

`localStorageSynchronizationFactory` suppresses write-back only while its handler is on the stack. Running post-mount commits inline preserves this lock. In the promotion subscriber in `index.ts`, treat a missing payload as no discounts (`payload?.discounts ?? {}`) for both price mutations. This lets a clear finish and the lock release normally. No shared factory change is needed.

## Risks / Trade-offs

- The default banner and prices may visibly change after root hydration. Applying the pending change directly on mount keeps this interval short without delaying requests.
- Storyblok blocks visible at load and those reached by scrolling can hydrate after the campaign changes. Their HTML now contains hidden price elements, which text-based page scrapers can read.
- The storage handler and the mount-time commit never write content, so a stale value cannot return to storage. Reading the latest stored value at commit time and discarding superseded callbacks avoids replaying stale content.
- Development hydration checks can mask a failed mount by rebuilding the page. Simulate the missing-banner and missing-timer cases locally with those checks disabled in the browser and edited server HTML matching the initial campaign state. Verify working navigation as well as the new content; this needs no production build or committed runtime patch.
