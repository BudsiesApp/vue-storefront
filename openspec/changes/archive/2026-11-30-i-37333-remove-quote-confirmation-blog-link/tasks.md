# Tasks

## 1. Regression test

- [x] 1.1 Add `src/themes/petsies-capybara/pages/BulkorderConfirmation.spec.ts` (pattern of `CartRecovery.spec.ts`: mock `@storefront-ui/vue` with an `SfHeading` stub that renders its `title` prop, mount with `@vue/test-utils`, identity `$t`) asserting the rendered page has no `/blog/` link, none of "You can also check out", "our fun blog", "while you wait!", and still shows the "Custom Quote Request Received" heading and the 1-3 business days message; verify `yarn jest -c test/unit/jest.conf.js src/themes/petsies-capybara/pages/BulkorderConfirmation.spec.ts` fails before the template change

## 2. Page and translations

- [x] 2.1 Remove the `You can also check out` text, the `/blog/` `router-link` with `our fun blog`, and the `while you wait!` text from the second paragraph of `src/themes/petsies-capybara/pages/BulkorderConfirmation.vue`, leaving the rest of the page unchanged; verify the spec from 1.1 now passes
- [x] 2.2 Remove the `"You can also check out"`, `"our fun blog"` and `"while you wait!"` rows from `src/themes/petsies-capybara/resource/i18n/en-US.csv`; verify `grep -rn -e "You can also check out" -e "our fun blog" -e "while you wait!" src/themes/petsies-capybara --exclude-dir=node_modules --include=*.vue --include=*.ts --include=*.csv` finds only the spec file

## 3. Validation

- [x] 3.1 Run `yarn lint` and verify it reports no errors in the changed files
- [x] 3.2 Run `yarn test:unit:maintained` and verify all suites pass
