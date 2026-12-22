# Tasks

## 1. Shared banner title

- [x] 1.1 Add optional `title_url` to `CountdownBanner` and bind a native link to the current banner destination in `Banner.vue`. Extend `Banner.spec.ts` to assert the exact site path and full URL, same-tab behavior, escaped title text and separation from the timer and description in both timer modes.
- [x] 1.2 Keep the existing `v-if="title"` condition and render the plain title when `title_url` is absent. In `Banner.spec.ts`, verify the unlinked title both on initial render and after switching from a linked campaign.
- [x] 1.3 Underline the title link and preserve the configured title color and spacing with scoped styles. Inspect linked and plain titles in a local browser at desktop and mobile widths, including the collapsed banner, and confirm the timer and controls stay outside the link.

## 2. Integration checks

- [x] 2.1 Run the banner component tests, TypeScript checks and lint for the affected files. Confirm the existing description and coupon shortcut tests still pass.
- [x] 2.2 Compare the changed component, type and tests with the `bulkorders-theme` app base. Confirm the same change applies to its shared banner without modifying theme submodule pointers or brand-specific behavior.
