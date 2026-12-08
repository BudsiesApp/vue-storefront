# Proposal

## Why

Stuffed Animal Pros customers can order a paid sample (prototype) without having seen the bulk price, and then learn after paying that the bulk order does not fit their budget. Before ordering a sample, the customer should confirm that they already have a bulk pricing estimate, and a customer without one should be pointed to the quote form.

## What Changes

- The SAP sample ordering form (plush, pillow, keychain, plush keychain and acrylic keychain samples, at `/bulk-samples/create/`, `/bulk-pillow-samples/create/`, `/bulk-keychain-samples/create/`, `/bulk-plush-keychain-samples/create/` and `/bulk-acrylic-keychain-samples/create/`) gets a second required checkbox directly below the existing "I agree to Bulk Order Customer Agreement…" checkbox, labelled "I received a bulk pricing estimate. (if you have not received a quote yet, please request a quote before ordering a prototype, so you know your bulk pricing estimate upfront. A prototype order doesn't commit you to a bulk order.)".
- "request a quote" links to the quote page of the sample's product and opens in a new tab: plush `/quote/`, pillow `/pillow-quote/`, keychain `/keychain-quote/`, plush keychain `/plush-keychain-quote/`, acrylic keychain `/acrylic-keychain-quote/`.
- Adding a sample to the cart, and saving an edit of a sample opened from the cart, requires the checkbox, with the same validation error presentation as the agreement checkbox. The checkbox starts unchecked every time the form opens.
- The confirmation is not stored on the cart item or the order and is not sent to Magento or MakerWare.
- Not changed: the agreement checkbox and its text, the "Get Sample Prototype" button on the bulk quote result page, the SAP quote request forms, and the Budsies, Petsies and Waggables storefronts.

## Capabilities

### New Capabilities

- `bulk-sample-pricing-estimate-confirmation`: the required bulk pricing estimate confirmation on the SAP sample ordering form, its quote link, and its effect on adding and updating samples in the cart.

### Modified Capabilities

(none)

## Impact

- Theme (`src/themes/petsies-capybara`, repository `vsf-capybara`, merged into `bulkorders-theme`): the sample ordering form component, a small helper mapping a sample product to its quote page, English translation keys, and the sample-page Playwright tests that submit the form.
- App repository: this OpenSpec change and the theme submodule pointer. No API, Vuex store, Magento or MakerWare changes.
