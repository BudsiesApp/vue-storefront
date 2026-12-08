# Tasks

## 1. Quote path helper

- [x] 1.1 Add `src/themes/petsies-capybara/helpers/get-bulk-sample-quote-path.function.ts` with `getBulkSampleQuotePath(productSku)` mapping `pillowBulkSample_bundle`, `keychainBulkSample_bundle`, `keychainPlushBulkSample_bundle` and `keychainAcrylicBulkSample_bundle` to `/pillow-quote/`, `/keychain-quote/`, `/plush-keychain-quote/` and `/acrylic-keychain-quote/`, and any other SKU (including `CustomBulkSample_bundle`) to `/quote/`; add a table-driven Jest spec next to it covering all five sample SKUs, and verify it passes with `yarn test:unit:maintained`.

## 2. Sample form checkbox

- [x] 2.1 In `src/themes/petsies-capybara/components/customization-system/forms/vertical-steps-form.vue`, add a second `validation-provider` (`tag="div"`, `class="_agreement-container"`) directly below the agreement provider with the same `required: { allowFalse: false }` rule, `:name="$t('Bulk pricing estimate')"`, an `SfCheckbox` with class `_pricing-estimate-confirmation`, `:disabled="isDisabled"`, `v-model="pricingEstimateReceived"` (`ref<boolean>(false)` in setup) and an `_error-text` line; verify `yarn lint` and the existing `vertical-steps-restoration.spec.ts` still pass.
- [x] 2.2 Render the label from the three translation keys in `design.md`, with "request a quote" as `<a :href="bulkSampleQuotePath" target="_blank">` and `bulkSampleQuotePath` computed from `getBulkSampleQuotePath(product.sku)`; verify the rendered label text equals the label in the spec exactly.
- [x] 2.3 Style the new checkbox with the agreement's `._agreement` checkbox rule (selector list) and a smaller top margin so it sits directly below the agreement; verify in the browser on desktop and mobile widths that both checkboxes share the same centred column and left edge.
- [x] 2.4 Run `yarn update-i18n-files` (it extracts only `Bulk pricing estimate`; it skips the label parts because of their double quotes and parentheses, so add those three keys to the CSV by hand) and verify `src/themes/petsies-capybara/resource/i18n/en-US.csv` gains exactly the four new keys (`Bulk pricing estimate` and the three label parts).

## 3. Playwright sample specs

- [x] 3.1 In the sample specs and page models that fill the form (`e2e-tests/tests/product/{plush,pillow,keychain,acrylic-keychain,plush-keychain}-sample.spec.ts` and `e2e-tests/page-model/product/plush-sample.ts`, which the plush and plush keychain specs share), add a `.sf-checkbox._pricing-estimate-confirmation .sf-checkbox__checkmark` locator, assert it is visible in "form layout is correct", and click it wherever the agreement is clicked, including the "product can be edited" tests; add one plush sample test that checks the agreement, leaves the confirmation unchecked, clicks "Add to Cart" and expects the confirmation error and no add-to-cart request. Verify the five sample spec files pass against the local bulkorders store.

## 4. Browser inspection

- [x] 4.1 On the local bulkorders store, open each of the five sample pages and verify the checkbox is below the agreement, unchecked, and that "request a quote" opens the product's quote page in a new tab without toggling the checkbox (for the plush sample, check `href="/quote/"` and `target="_blank"` instead of the opened page: `/quote/` is a production Storyblok page that the local Storyblok space lacks, so the local 404 is expected); submit with it unchecked and verify the error below it and in the summary and an unchanged cart; submit with both checked and verify the sample is added; edit the sample from the cart and verify the checkbox is unchecked, blocks "Update" while unchecked, and saves when checked.

## 5. Submodule pointer

- [x] 5.1 Commit the theme changes on the theme branch `37387-add-bulk-pricing-estimate-received-checkbox`, then commit the updated `src/themes/petsies-capybara` pointer on the app branch; verify `git submodule status` in the app shows the theme commit.
