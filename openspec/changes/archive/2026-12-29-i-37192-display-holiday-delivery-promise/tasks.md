# Tasks

## 1. Item-specific holiday presentation

- [x] 1.1 Add `shipping_holiday_name?: string` to `src/modules/orders-history/types/order-item-extension-attributes.ts` (shared by both order response shapes) and pass the owning list item's optional value from `order-item-extended-info.vue` into a `shippingHolidayName` prop on `order-item-shipment-info.vue`; verify a mixed-item extended-info component test delivers distinct names and an absent value to the corresponding shipment renderers. Do not add a single-order shipment UI.
- [x] 1.2 Within the existing visible-estimate branch, render the named-placeholder holiday message only when the item name is non-empty; retain the existing estimate expression otherwise. Verify rendered-output tests cover Christmas and another holiday, missing/empty name, full estimate replacement, and unchanged locale formatting. Include a fixed-and-restored post-holiday test clock proving a still-unshipped item's supplied-name promise remains visible (D9), without frontend date checks. Keep shipment visibility and actual-date/tracking calculations untouched.
- [x] 1.3 Add `In time for {holidayName}` to theme submodule `src/themes/petsies-capybara/resource/i18n/en-US.csv`; run `yarn update-i18n-files` and verify the exact placeholder row exists once (add it directly if the extractor misses it). Verify a translated-message test substitutes the unchanged API name, and leave the existing Christmas-specific key and unrelated catalog entries unchanged.

## 2. Regression coverage and integration checks

- [x] 2.1 Complete focused component regression tests under `src/modules/orders-history/test/unit/components/` for mixed-order rendering through the real extended-info → shipment-info handoff, absent extension attributes, no estimate/shipments, blocked progress visibility, actual shipment date with tracking, and preservation of existing action rendering. Verify with `yarn test:unit:maintained --runInBand --testPathPattern=src/modules/orders-history/test/unit`.
- [x] 2.2 Run changed-file lint, `yarn test:unit:maintained --runInBand`, and `yarn build` using the configured development workflow; record outcomes and any independently established baseline failures for review, and verify the final diff is limited to the planned app/test/theme files plus OpenSpec artifacts, without changing the pre-existing payment submodule pointer.
