# Proposal

## Why

Customers whose bulk quote request needs a manual quote land on the "Custom Quote Request Received" page, which invites them to "check out our fun blog" and links to `/blog/`. The team agreed to remove this link (issue #37333); the text is hard-coded in the theme, so it cannot be removed through Storyblok.

## What Changes

- Remove the sentence "You can also check out our fun blog while you wait!" and its `/blog/` link from `src/themes/petsies-capybara/pages/BulkorderConfirmation.vue`. The heading, the first paragraph, the rest of the second paragraph, the image block and the styles stay unchanged.
- Remove the three now-unused translation rows (`"You can also check out"`, `"our fun blog"`, `"while you wait!"`) from `src/themes/petsies-capybara/resource/i18n/en-US.csv`.
- Add a regression unit test `src/themes/petsies-capybara/pages/BulkorderConfirmation.spec.ts`.

## Capabilities

### New Capabilities
- `bulk-order-quote-confirmation`: content of the "Custom Quote Request Received" page shown after a bulk quote request that needs a manual quote.

### Modified Capabilities

None.

## Impact

- Theme submodule `src/themes/petsies-capybara` (vsf-capybara, `bulkorders-theme` line): one page template, one i18n CSV, one new spec file.
- No config, store, route, API, or Storyblok changes.
