# Design

## Context

See [proposal.md](proposal.md) for scope and [the constructor contract](specs/gift-card-constructor/spec.md) for behavior. Extend the existing gift-card module, theme constructor and cart integration rather than replace them.

Magento owns catalog prices, templates, scheduling and stored builder choices through the #37352 storefront contract (Magento repository: `openspec/changes/i-37352-christmas-gift-card-templates/storefront-contract.md`). Preview typography/fitting beyond this change remains separate. #37441 already accepts the commission shipping SKU.

Functional references: [desktop step 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-2823), [desktop step 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-4621), [mobile step 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-6416), [mobile step 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-8068), [V5 notes](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3627-1757).

## Goals / Non-Goals

**Goals:** Reuse catalog, Vuex/TaskQueue, forms, Storyblok, preview and cart boundaries; keep gift intent and monetary eligibility coherent.
**Non-Goals:** A generic builder, persisted wizard, new pricing/scheduling service, dependency fork or visual/copy transfer beyond the agreed step 1 composition. Petsies routing, payment, ordinary cart formatting and Magento source remain unchanged.

## Decisions

### 1. Extend page-owned state, not the legacy gift-card form

Reuse Vue 2.7 Composition API, `core/application-services`, existing Vuex/TaskQueue I/O and Storyblok readiness. Keep `/giftcards/` (`gift-cards`), product metadata and page-owned choices. Shared catalog data stays in Vuex; a persisted wizard or legacy physical-card form would add unrelated behavior.

Keep active product/amount intent separate from remembered quantity, country and plush upgrades. Commission uses no upgrades without erasing the plush preference. All gifts need product 740 and an assigned design; additional catalog/rate readiness follows the selected gift, so an unavailable product cannot block an independently valid amount.

Extend `constructor-catalog.ts` and the existing catalog loader for commission. Retain bundle/shipping SKU pairs: `CustomBudsie1_bundle`/`simpleBudsie`, `CustomSelfie_bundle`/`simpleSelfie`, `specialtyCommission_bundle`/`specialtyCommission`. Reuse `getProductDefaultPrice` without campaign discounts; configured plush upgrade products remain authoritative, not embedded option prices. Commission requires no upgrade products.

Keep fixed $50/$100/$150 quick picks and product 740's exported open limits. Submit all values through Amasty's open-amount contract. Magento does not export its preset list; an indexer addition and native-preset synchronization cost more and are out of scope.

**Rename boundary:** “Gift a Budsie” is reserved for a separate future product. Rename `GiftABudsie` to `GiftCardConstructor`, `gift-a-budsie` to `gift-card-constructor`, and chunk `vsf-gift-a-budsie` to `vsf-gift-card-constructor`. These target identities cover the page, public root selector, readiness key, router import and tests; no aliases remain.
- Page: `pages/GiftCardConstructor.vue`; tests: `pages/gift-card-constructor/{selection-amounts,valuation-currency,delivery,cart-payload,ssr}.spec.ts`.
- CMS: rename `gift_a_budsie_page_top`/`gift_a_budsie_page_bottom` to `gift_cards_page_top`/`gift_cards_page_bottom`, including their `blocks/` content paths.

Apply the gift-card naming boundary across app/theme/API source, filenames, i18n and PR wording, retaining ordinary Budsie product labels/SKUs. Reuse the loader/readiness lifecycle with the new CMS paths; reject dual-slug requests or compatibility aliases because neither route nor purchase contracts change.

### 2. Change money units at the existing valuation owner

Change `constructor-money.ts` and `constructorValuation()` to integer USD cents. Reuse exact decimal-rate fractions and BigInt ceiling arithmetic: sum goods/shipping tax before its single cent ceiling, then round the final subtotal to $5. This meets the cent-tax/final-rounding rules without a new money library or whole-dollar component rounding.

Reuse storefront exchange rates with constructor-local two-decimal formatting. Convert USD units/rows and the final value independently, accepting normal converted rounding gaps rather than apportioning cents. Preview and cart input remain USD; global formatting is unchanged.

Reuse the existing cents-based preview/payload boundary. Product-derived balances are not clamped to the indexed maximum; #37352 raises that maximum before release. Fixed/Other amounts bypass product valuation and $5 rounding.

### 3. Reuse shipping/tax transport; make amount mode independent

Keep the uncached store-scoped pass-through `/api/ext/budsies/shipping-and-tax-rates` → `/V1/budsies/shipping-and-tax-rates`, query `sku`, `countryId`, `minQty=1`, `maxQty=5`, and response `{ goods_tax_rate, shipping_tax_rate, shipping_rates }`. Magento owns validation/errors and independent tax maxima; there is no alias or rate fallback.

Reuse `adaptShippingAndTaxRates()` as the one external-response validation boundary and the existing Vuex action for cheapest-method selection, unavailable quantities and request status. Keep the 149-country list rather than the different SEO list.

Extend browser-only mount/country loading to commission, reusing in-memory SKU-country results. This avoids requests on product/quantity/upgrades/currency changes and isolates late responses. Failed entries retry on a subsequent country dispatch, not automatically. Keep rate feedback distinct from catalog failure; amount eligibility ignores rates.

No API cache, persistence, TTL or background refresh is added: the small request set does not justify delaying rate changes or another cache policy.

### 4. Render mode-aware summaries and preview

Reuse `ConstructorSummary` for one step 1 gift block, preserving amount identification/value outside the card artwork even without product rows. Use a short localized commission description, as for plush descriptions, rather than catalog HTML. Reuse existing product/amount recap and back navigation; final marketing copy stays #37353.

Reuse the bare `ConstructorPreview` inside the summary rather than a second captioned panel. The [desktop summary](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-3416) and [mobile summary](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-7139) establish the heading/preview/breakdown/value/Next order. Replace only the product photo, preserving amount text/value; step 2 keeps its captioned preview, recap and controls.

Extend the existing renderer for unknown value and first-render sizing rather than add a loading renderer. Reserve responsive space from indexed dimensions before measurement and show the selected background until full personalization can be placed. This prevents cropping and summary movement; rate readiness must not govern preview visibility. Preserve zero as a real value and show an em dash (`—`) only while unknown. The accepted selected-product catalog-failure exception needs no fallback summary.

Continue using indexed template geometry/styles and the #37352 element-box contract, safe plain text, existing media helpers and live personal placeholders. Exclude obsolete coverage elements/text. Do not redesign fitting or email templates.

Reuse Storyblok/media components for surrounding content and the localized route helper for the step-1-only Creativity Kit link. New Storyblok-owned assets still use public asset helpers; no separate asset or navigation mechanism is needed. Retain the picked-date label's weekday, month and day and the mobile bar's opaque background, without broader visual redesign.

### 5. Conditional email is an existing recipient address, not a new account field

Reuse `ConstructorFields` validation for only the active email: recipient normally, buyer for Email it to me. Preserve both in-page values and other personalization; map the active address to Amasty's recipient email. A new sender-email contract or checkout-email mutation is unnecessary.

Retain client-only persisted-name prefill and session-event cleanup. Optional buyer-email prefill can reuse the same lifecycle, remaining editable and cleared on logout; neither value enters SSR HTML. No account endpoint or manual-edit tracking is added.

### 6. Model delivery intent explicitly and serialize only input

Reuse SSR-loaded backend settings, existing form validation and Intl helpers for immediate, Christmas and chosen-date intent. Keep the chosen calendar date/zone rather than a UTC conversion. Missing settings/valid delivery time/zones means immediate only; date validation is repeated on submission because a tab can cross midnight.

Trust #37352's typed zone entries, but reuse `canonicalTimezone()` to exclude IDs unsupported by the browser. Preserve supported order/labels and use that list consistently for detection, dates and Christmas. Start independent rates/session initialization before seasonal evaluation so a zone problem cannot prevent it. No backend-shape guard, extra zone table or date library is warranted.

Evaluate each zone's local October 25 00:00–December 25 delivery-time window on load. Derive one shared year from an open window for availability, label and payload; browser/minimum-year guesses could select the wrong Christmas over New Year. No annually maintained year or January rollover is needed.

Retain mount-time availability without a timer or automatic mode change, but recheck the displayed year's window before Christmas submission. Block expiry with delivery feedback rather than silently reschedule. Outside the window, immediate/default and Pick a date remain; a valid December 25 can still be chosen explicitly.

Reuse `makeConstructorCardOptions()` and the #37352 scheduling contract: calendar date, accepted zone and scheduling indicator only. Immediate delivery removes stale schedule data; Magento owns the actual send instant. A new scheduler or timezone-conversion subsystem would duplicate that owner.

### 7. Share actions, validation and existing cart identity

Reuse `useFormValidation()` for regular/mobile action parity, first-error navigation and one in-flight submission lock. The preview jump uses existing navigation behavior. Separate action or scrolling machinery would create divergent validation paths.

Keep Amasty serialization and `makeBuilderChoices()` together in the gift-card contract helper. One virtual card carries product bundle SKU, quantity per card, ordered upgrade codes and country; commission has no upgrades and amounts omit choices. No Covers option or new backend contract is added.

Reuse amount normalization, structured-choice identity and the scheduled/immediate marker. Dates/zones remain deliberately excluded, allowing otherwise-identical scheduled cards to merge. Quantity-only updates omit gift-card options so stored choices/schedules survive; do not reinterpret returned UTC dates as scheduling input. Preserve failure feedback, inputs and success-only cart navigation rather than introduce cart editing or identity redesign.

## Risks / Trade-offs

- [Release prerequisites absent] → Apply the Magento maximum/reindex and publish both renamed CMS blocks before release; never reduce a calculated value to fit stale data.
- [Rates unavailable] → Block affected product gifts, not amounts; no static fallback.
- [Selected product catalog fails] → Hide its summary/preview with failure feedback; amount or available-product selection restores them, without a fallback shell.
- [Country maxima overestimate actual tax] → Deliberately use independent maxima without collecting a recipient address.
- [Converted row gaps] → Accept minor-unit differences; do not reconcile the directly converted value.
- [Schedule identity excludes date/zone] → Accepted merging scope; no new discriminator.
- [Preview parity] → Preserve indexed geometry and contracted box styles; further fitting/typography work is outside this change.
- [Stale seasonal tab] → Recheck its displayed window on submit, without a timer, silent rescheduling or cross-reload persistence.

## Migration Plan

1. Keep app/theme/API ticket PRs targeting `37350-gift-cards-page-redesign`; CI consumes the companion theme branch. Preserve unrelated work and update the app's recorded theme pointer through the normal post-merge step.
2. Release #37352 builder-choices/settings support and #37441 rates before or with the constructor; API PR #156 supplies the uncached pass-through. App/theme descriptions disclose included #37356 work, Budsies route replacement and shared Amasty cart effects, including Petsies; API documentation states its query contract/dependency.
3. Coordinate #37352's product 740 maximum increase to $2,100, retain minimum $5, reindex and refresh catalog data. This is the only Magento data change this round; presets remain unchanged and template naming/assignment stays in Admin.
4. Publish `blocks/gift_cards_page_top` and `blocks/gift_cards_page_bottom` with intended content before releasing the renamed storefront. Coordinate content transfer with the CMS owner and verify both load/complete readiness. No old-slug fallback or new marketing-copy scope is added.
5. Run focused/maintained tests, affected core tests, type checking, lint/builds and desktop/mobile functional inspection in documented containers.
6. Use the approved coordinated release process after CMS content is available; unrelated visual/copy publishing stays separate. This change performs no production operations. Normal coordinated code rollback restores the previous constructor; #37352 owns release settings.
