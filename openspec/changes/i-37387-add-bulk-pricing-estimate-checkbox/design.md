# Design

## Context

All five SAP sample pages are routes of `CustomizableProduct` with `layout: 'vertical'` (`src/themes/petsies-capybara/router/index.js`), and that layout renders `theme/components/customization-system/forms/vertical-steps-form.vue`. No other route uses the vertical layout. Editing a sample from the cart (`pages/DetailedCart/cart-line-item.vue`, `editHandler`) opens the same routes with `?existingPlushieId=…`, so the cart edit page is the same form with `existingCartItem` set and an "Update" button.

The form already has the agreement checkbox: a `ValidationProvider` with `{ required: { allowFalse: false } }` around an `SfCheckbox` bound to a setup-local `agreement` ref, an error line below it, and the observer-wide `MFormErrors` summary. `onFormSubmit` runs `formValidation.validateAndGoToFirstError()` and returns before `addToCartHandler()` when the observer is invalid. `agreement` is not part of the customization state, so it is never persisted or sent, and it is `false` on every mount; changing the product SKU reloads the product and remounts the form (`helpers/use-product-page.ts`).

The quote pages are `/pillow-quote/`, `/keychain-quote/`, `/plush-keychain-quote/` and `/acrylic-keychain-quote/` (theme routes) and `/quote/` (a Storyblok page, "Custom Bulk Quotes for Pillows & Plush", on production).

## Goals / Non-Goals

**Goals:**

- Add the confirmation by reusing the agreement checkbox's validation and error presentation, so it gates both "Add to Cart" and "Update" with no change to the submit flow.

**Non-Goals:**

- Fixing the error summary's click-to-field for the checkboxes (see Risks).

## Decisions

### Second `ValidationProvider` + `SfCheckbox` in `vertical-steps-form.vue`

Add a second provider directly below the agreement provider, bound to a new setup ref `pricingEstimateReceived = ref<boolean>(false)`, with the same rule, `:disabled="isDisabled"`, its own error line, and `:name="$t('Bulk pricing estimate')"` so the error summary names it. Because it sits inside the existing `ValidationObserver`, the existing `validateAndGoToFirstError()` gate covers it for both add and update; nothing in `onFormSubmit`, `useAddToCart` or the customization state changes, which also keeps the confirmation out of the cart payload.

The new provider reuses the `_agreement-container` class, so it gets the same 720px centred column as the agreement and its checkbox lines up under the agreement checkbox. The checkbox itself gets its own class (`_pricing-estimate-confirmation`) rather than reusing `_agreement`, so existing `.sf-checkbox._agreement` selectors keep matching a single element. Its styles share the agreement's checkbox rule (selector list), with a smaller top margin so it reads as directly below the agreement.

No string `ref` is added: the agreement's `:ref="getFieldAnchorName('Agreement')"` is not reachable by `useFormValidation` (which only collects customization option refs), and the repository rules require setup-owned refs.

Alternative considered: a separate molecule component holding the checkbox and the link. It would keep the 680-line form file from growing by ~30 lines but duplicates the agreement's scoped checkbox styles and splits two sibling checkboxes across files; inline mirroring is cheaper to build and to review.

### Quote path helper

Add `theme/helpers/get-bulk-sample-quote-path.function.ts` exporting `getBulkSampleQuotePath(productSku: string): string`, a lookup of the four non-plush sample SKUs (`pillowBulkSample_bundle` → `/pillow-quote/`, `keychainBulkSample_bundle` → `/keychain-quote/`, `keychainPlushBulkSample_bundle` → `/plush-keychain-quote/`, `keychainAcrylicBulkSample_bundle` → `/acrylic-keychain-quote/`) that returns `/quote/` for any other SKU, which covers `CustomBulkSample_bundle`. This mirrors `editHandler`, where plush is the default branch. The form exposes `bulkSampleQuotePath = computed(() => getBulkSampleQuotePath(product.value.sku))`.

The link is a plain `<a :href="bulkSampleQuotePath" target="_blank">`, like the agreement's links: `/quote/` is a Storyblok page with no named route, and a relative path keeps every environment on its own domain.

### Label text as three translation keys

Following the agreement label, the label is `$t('I received a bulk pricing estimate. (if you have not received a quote yet, please')`, the link text `$t('request a quote')`, and `$t("before ordering a prototype, so you know your bulk pricing estimate upfront. A prototype order doesn't commit you to a bulk order.)")`, separated by single spaces so the rendered text equals the required label. The keys and `Bulk pricing estimate` are added to `resource/i18n/en-US.csv` with `yarn update-i18n-files`.

## Risks / Trade-offs

- [Clicking the confirmation's entry in the error summary does not scroll to the checkbox] → Same as the agreement entry today; both checkboxes sit directly above the summary and the submit button, so they are already in view. Accepted.
- [A `required` rule message that differs from the agreement's] → None: both providers use the same globally registered rule, so the messages differ only by field name.
- [The plush link `/quote/` returns 404 on stores whose Storyblok space lacks that page, such as the local store] → Expected; the page exists on production, and local checks verify the link's `href` and `target`, not the opened page.
- [Playwright clicks on the label centre could land on the "request a quote" link] → The sample specs click the new checkbox's checkmark (`.sf-checkbox__checkmark`), not its label.

## Migration Plan

Theme-only change: the theme branch targets `bulkorders-theme`; the app branch carries this OpenSpec change and the theme submodule pointer. Rollback is reverting the theme commit. No data or configuration changes.
