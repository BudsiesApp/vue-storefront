# Tasks

## 1. Gift-card display model

- [ ] 1.1 Add the pure typed gift-card details adapter under `src/modules/gift-card/helpers/`, using existing Amasty options and optional builder choices without source mutation or I/O; verify focused unit tests cover product-covering and amount-only cards, absent optional message, destination email and unchanged source values.
- [ ] 1.2 Normalize local calendar dates and returned Magento UTC timestamps into the saved recipient-zone day; verify unit tests cover Christmas, another picked date, immediate delivery, missing returned scheduling flag, a UTC/recipient-day boundary and browser-zone independence.
- [ ] 1.3 Extract/reuse the constructor's relevant product/upgrade label metadata for coverage and reuse the countries resource; verify tests name Budsie, Selfie and Specialty Commission correctly, retain selected upgrade wording and distinguish per-card coverage quantity from line quantity without changing constructor output.

## 2. Theme detail rendering and integration

- [ ] 2.1 Add one reusable gift-card details component with explicit cart/checkout modes; verify component tests show all required cart fields, omit empty messages and omit sender/message/upgrades in checkout, with no Covers row for an amount-only card.
- [ ] 2.2 Integrate cart mode into `pages/DetailedCart/cart-line-item.vue` outside the collapsed customization section; verify component tests show gift details immediately and preserve ordinary customized-product and fallback-option rendering.
- [ ] 2.3 Carry the optional typed gift-card display model through `o-cart-items-table.vue` and `OrderContentItem` into `o-order-content.vue`, and use the same compact component in `o-confirm-order.vue` mobile review; verify integration tests cover the sidebar, review table and mobile list, and leave non-cart table consumers unchanged.
- [ ] 2.4 Add i18n keys for labels and coverage/delivery patterns and update existing translation resources with `docker compose exec app yarn update-i18n-files`; verify a translated-label component test and inert full-length/multiline message rendering, readable long-email wrapping and absence of HTML execution.
- [ ] 2.5 Apply existing brand styles and simple responsive handling for the optional saved-zone suffix where it fits on the scheduled line; verify desktop/mobile component or browser inspection keeps required dates readable without overflow, and omit the enhancement where it needs complex width measurement.

## 3. Integration checks

- [ ] 3.1 Add focused integration coverage for equivalent locally added and Magento-restored cards, using actual date-only/UTC contract shapes, with no constructor-page state; verify details remain equivalent in both cart and checkout and no added display request is made.
- [ ] 3.2 Cover brand-independent rendering across Budsies, Education, Petsies, BulkOrders and Waggables, including an immediate Petsies amount-only card with no builder choices; verify the brand cases preserve cart versus checkout field sets and never invent coverage.
- [ ] 3.3 Run focused tests plus `docker compose exec app yarn test:unit:maintained --runInBand`, `docker compose exec app yarn type-check` and `docker compose exec app yarn lint` in the documented development environment; verify successful results or identify failures against the unchanged base, and run affected core tests separately if core code changes prove necessary.
- [ ] 3.4 Inspect the implemented cart and all three checkout listing paths in the browser at desktop/mobile sizes using synthetic product-covering and amount-only cards, including Petsies; verify visible field sets, scheduled-date labels, full message/long email layout, mixed-product regression and unchanged price/line quantity, without placing an order.
