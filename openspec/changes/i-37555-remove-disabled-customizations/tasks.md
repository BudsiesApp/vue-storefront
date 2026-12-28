# Tasks

Theme paths are relative to `src/themes/petsies-capybara`. Run unit tests with `yarn test:unit:maintained --runTestsByPath <paths>`.

## 1. Customization system (app)

- [ ] 1.1 In `src/modules/customization-system/composables/use-available-customizations.ts`, remove `CHECKBOX` from `ignoreAvailableOptionsCheckFor`, return `removeAllUnavailableOptionValues()`, and add the optional parameter that turns off the watcher. Verify with a new `test/unit/composables/use-available-customizations.spec.ts`: a disabled checkbox value is removed, a typed search-field value and an uploaded image are kept, a selection that depends on a removed value is removed regardless of state order, and nothing is removed automatically with the watcher off.
- [ ] 1.2 Add and export `composables/use-existing-cart-item-cleanup.ts`. Verify with a new spec that mounts it with the real state, availability, default-value and bundle-option composables: a disabled value and a disabled customization with enabled values disappear from both states and bundle options; the other values of the same customization stay; an item with nothing disabled keeps its states and bundle options; a required customization without a default stays empty; state is kept while customizations are empty and cleaned when they arrive; nothing is removed without an existing cart item.

## 2. Edit forms (theme)

- [ ] 2.1 Call the cleanup composable in `form-with-images-gallery.vue`, `vertical-steps-form.vue`, `creation-wizard-form.vue`, `phrase-pillow-form.vue` and `alteration-product-form.vue` under `components/customization-system/forms`. Add it to the module mocks of the existing form specs. Verify that `vertical-steps-restoration.spec.ts`, `alteration-product-form.spec.ts` and `pages/OrderItemCustomize.spec.ts` pass.
- [ ] 2.2 In `helpers/use-alteration-products-loader.ts` and `helpers/use-order-item-alteration-product-loader.ts`, return no product until the first load has finished, whether it succeeded or failed. Verify in `helpers/order-alteration-destination.spec.ts` that a product already in the dictionary is not returned or prepared before the Rush request finishes, that it is returned after a failed request, and that the existing destination cases pass.

## 3. Cart page (theme)

- [ ] 3.1 In `helpers/use-cart-item-removable-options.ts`, turn off the watcher, run the removal in `restoreOption()` before the update, and omit removed values that are not available from `removableOptions`. Verify with a new `helpers/use-cart-item-removable-options.spec.ts`: a disabled addon stays selected and removable until an action; removing another addon sends neither; restoring it sends only the available one and offers no "Restore" for the disabled one; a rejected "Remove" returns all previous selections.

## 4. Integration

- [ ] 4.1 Run `yarn test:unit:maintained`, `yarn type-check`, and lint for the changed files. Verify that all pass and that neither repository's diff has unrelated changes.
- [ ] 4.2 In the development storefront, add a Forevers item with two addons (creation wizard) and a Huggables or Figurines item with an uploaded image (vertical steps) to the cart, disable one selected value of each in Magento, and refresh the catalog data. Verify in the browser that the edit forms open without the disabled values and with the other selections, that a required field left empty shows the regular error on "Update", and that "Remove" and "Restore" on the cart page look as specified. Enable the values again afterwards.
