# Tasks

## 1. Mount and request timing

- [x] 1.1 Add `afterAppMounted` in `core/hooks.ts` and share the mount function in `core/client-entry.ts`. Verify by code inspection that both initial routing paths signal once after `$mount` returns and subsequent navigation does not signal again. Use the browser checks in 3.2 and 3.3 to confirm the signal works.
- [x] 1.2 Register the client-only promotion helper and use it in both active campaign actions. Test that tokens and action results are available before mount, content waits, post-mount responses apply immediately and the SSR default action still applies content and discounts without a mount.
- [x] 1.3 Exercise the returning-customer session flow with an empty cart campaign. Assert the follow-up update starts before the mount signal and its early result wins over the empty response.

## 2. Cross-tab changes and pricing

- [x] 2.1 Route campaign storage changes and clears through the same helper. Test both arrival orders with a request, a pending clear and reading the latest stored value at mount. Verify post-mount events commit synchronously without writing back.
- [x] 2.2 Handle missing content in the promotion subscriber. In the same test, assert that a discounted campaign received before mount updates both product and cart discounts only after mount. Then verify that a full clear resets content, token, last closed banner version and countdown expiration without throwing, removes both discounts, and allows a new campaign and banner dismissal to persist.

## 3. Hydration and browser inspection

- [x] 3.1 Run the promotion module tests and `yarn test:unit:core`.
- [x] 3.2 Inspect `/gift-box/` in a fresh local development session with `active-campaign-update-requests` blocked. Check for no hydration warning, a stable top Storyblok block height through page load and a hidden banner afterward.
- [x] 3.3 In the local browser, simulate server campaigns missing the banner and missing only the timer using matching HTML and initial state with Vue's development-only hydration check disabled. In each case supply the missing content before mount, confirm it appears afterward and follow a link to verify navigation.

## 4. Review adjustments

- [x] 4.1 Keep the price markup of the Storyblok rich text price and the theme's product card the same with and without a discount. Test hydration after a discount is added and after one is removed.
- [x] 4.2 On a full storage clear, read the four stored values and clear only the missing ones. Test a newer campaign saved before the delayed clear event, before and after mount.
- [x] 4.3 Test that `Banner.vue` hydrates the server campaign without a mismatch and shows the waiting campaign after the mount signal.
