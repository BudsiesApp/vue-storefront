# Tasks

## 1. Storefront event contracts and listener

- [x] 1.1 Define the typed builder EventBus contract in `src/modules/gift-card` and the three data layer event names in `GoogleTagManagerEvents.ts`. Map them through `EventBusListener.ts` and extend `EventBusListener.spec.ts` to verify the start payload, literal dotted keys, boolean values and the presence of the `undefined` upgrades key for amounts.
- [x] 1.2 Move the constructor presets to the shared gift-card module and import them in the Budsies theme's `use-constructor.ts`. Verify the existing `selection-amounts.spec.ts` still offers $50, $100, $150 and Other amount.
- [x] 1.3 Map the accepted add's card options, coverage, delivery and available design title into `ecommerce.custom_fields` in the existing add handler. Exercise `add-to-cart.spec.ts` with product and amount cards, including commission, typed 50, a picked December 25 and missing title. Check the exact new fields, omitted amount upgrades, unchanged items and pricing, and a subsequent ordinary add with no gift fields.

## 2. Budsies builder interactions

- [x] 2.1 Add a page-scoped theme composable and connect it to `GiftCardConstructor.vue`'s selection and personalization setters and design input. Using `pages/gift-card-constructor/page-fixtures.ts`, verify silent initialization and reselection, ordered start and choices, product restoration, distinct presets and states, design title/ID, delivery and email destination. Assert no private form values reach the event payloads.
- [x] 2.2 Forward the custom amount blur from `ConstructorSelection.vue` while preserving validation. Verify opening starts the visit, typing sends nothing, empty and invalid blurs count, and clicking Next adds no separate amount choice.
- [x] 2.3 Connect the shared Next handler to start before validation and personalize on actual entry to step 2. Verify blocked and successful first clicks, repeat advances after editing, commission after plush upgrades, and a typed 50 versus a selected preset in the mounted page tests.

## 3. Combined checks

- [x] 3.1 Run `yarn test:unit:maintained --runInBand src/modules/google-tag-manager src/modules/gift-card src/themes/petsies-capybara/pages/gift-card-constructor` and lint the changed TypeScript and Vue files. Confirm the paired application and theme checks pass, including the existing view, rejection, restoration and checkout tests.
- [x] 3.2 Inspect the local Budsies `/giftcards/` page in a browser. Check the regular and mobile Next controls, blur and back navigation against the data layer sequence. Confirm the page still validates, focuses step 2 and adds a card with a single cleared `add_to_cart` carrying only the specified new fields.
