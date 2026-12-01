# Tasks

## 1. Shared alteration submission

- [x] 1.1 Add a focused theme composable, such as `src/themes/petsies-capybara/helpers/use-alteration-cart-update.ts`, that derives effective selected upgrades excluding the exported Standard ID and permits existing-item removal or nonempty submission; verify focused tests cover Standard-only, no-production-time, real-upgrade, and no-existing-item empty states.
- [x] 1.2 Implement the empty-existing-item removal branch using `cart/removeItem` with the captured matching item and `removeByParentSku: false`, checking the returned diff log with the existing `throwServerErrorFromDiffLog` before returning a removal outcome, while reusing the existing add/update helper for nonempty selections; verify tests assert the removal payload, no empty add/update dispatch, pending-state cleanup on success and a resolved failed-server-response diff log, and continued nonempty routing.
- [x] 1.3 Integrate the composable into `components/customization-system/forms/alteration-product-form.vue`: enforce availability in the submit handler, bypass upgrade validation only for removal, retain validation for nonempty submissions, and bind the existing button/controls to the combined submitting state; verify mounted tests demonstrate enabled empty-item "Update Cart", disabled empty "Add to Cart", no request on direct empty-add submit, and post-removal button reset.

## 2. Feedback and regression coverage

- [x] 2.1 Handle a removal outcome with only the translated info notice "Upgrades were removed from the cart" and OK, returning before `added-to-cart` and addition-success feedback; verify mounted tests assert exact notice type/message/action set, no add-success event, and no router calls, while nonempty success still emits the existing event and checkout action. Also verify a resolved removal diff log with a failed server response produces the existing danger notice, no removal/addition success notice or event, and no navigation.
- [x] 2.2 Add the removal message using `yarn update-i18n-files`; verify `src/themes/petsies-capybara/resource/i18n/en-US.csv` contains the new key and the diff contains no unrelated translation changes.
- [x] 2.3 Complete focused composable/shared-form regressions for removing the only upgrade, removing all of several upgrades, keeping a partial selection, re-adding after removal, and leaving another plushie's same-SKU item untouched; verify the new tests and nearby alteration customization tests pass with `yarn test:unit:maintained --runInBand --runTestsByPath <test-paths>`.

## 3. Integration checks

- [x] 3.1 Inspect the running development storefront in a browser after integration: check the empty-selection button and removal notice in Order History, confirm removal leaves the URL unchanged and does not open the cart, and inspect that the notice has only OK; verify the rendered controls match the shared-form capability without adding page-specific settings.
- [x] 3.2 Run the maintained unit suite, `yarn type-check`, and lint for the changed TypeScript/Vue files; verify results and inspect both repository diffs to ensure generic purchase behavior, cart APIs/page, page-specific code, and unrelated submodules remain untouched.
