# Design

## Context

See [proposal.md](proposal.md) for scope and [the behavior contract](specs/gift-card-constructor/spec.md) for outcomes. This revises the existing, unreleased constructor in place; it is not a replacement wizard.

The current app supplies `constructor-catalog.ts`, exact scaled-rate arithmetic in `constructor-money.ts`, a typed rates adapter/Vuex action and the Amasty payload/identity helpers. The theme supplies `GiftABudsie.vue`, `use-constructor.ts`, selection/summary/fields/delivery/preview components and page tests. These currently assume two plush kinds, whole-USD component rounding and a scheduled boolean meaning Christmas. The existing indexed-template renderer is retained apart from removing coverage and adding placeholder inputs.

The old theme `pages/GiftCards.vue` references `am_gift_card_prices`, but Magento does not export product 740's preset prices into the storefront index. That reference is not a usable catalog contract. The open limits are exported as `am_open_amount_min`/`am_open_amount_max`; keep consuming those. Existing theme routes identify the commission as `specialtyCommission_bundle`. The shipping SKU is `specialtyCommission`; #37441 accepts it without an endpoint change. Budsie and Selfie remain `CustomBudsie1_bundle`/`simpleBudsie` and `CustomSelfie_bundle`/`simpleSelfie`.

The backend contract is maintained in the Magento repository at `openspec/changes/i-37352-christmas-gift-card-templates/storefront-contract.md`. It confirms allowed zones/delivery time in `giftCard` settings, `YYYY-MM-DD` scheduling input and optional sibling builder choices. Its backend renderer/fitting work does not authorize extra preview redesign in this ticket.

Functional references: [desktop step 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-2823), [desktop step 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-4621), [mobile step 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-6416), [mobile step 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-8068), [V5 notes](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3627-1757). There is no repository HTML mockup to implement; the earlier interim mockup is no longer the functional authority.

## Goals / Non-Goals

**Goals:** Extend current catalog/form/TaskQueue/cart boundaries with small typed state and pure helpers; make the selected gift kind the authority for value, readiness, visible configuration and outgoing choices.

**Non-Goals:** A generic builder engine, persisted wizard, price/rates service, date scheduler, new cart identity scheme, dependency fork or visual/copy transfer beyond the specified step 1 summary composition (preview replacing its product photo, without preview captions). Petsies `/giftcards/`, payment, ordinary cart formatting, backend code and production operations are unchanged.

## Decisions

### 1. Extend page-owned state, not the legacy gift-card form

Retain the Budsies `gift-cards` route, product metadata and top/bottom Storyblok block slugs `gift_a_budsie_page_top`/`gift_a_budsie_page_bottom`, including readiness tracking. Use Vue 2.7 Composition API and `core/application-services`; asynchronous I/O stays in existing Vuex actions/TaskQueue.

Represent active gift intent explicitly: product (Budsie, Selfie or commission) or amount (preset or Other). Keep the remembered product selection, quantity, country and plush upgrades switch independently of active amount selection. Selecting an amount deselects every product; selecting a product deselects the amount. Changing steps does not recreate any state; returning from an amount restores the remembered quantity/country/upgrades. Commission ignores the remembered switch and returns no upgrades, without deleting the plush preference.

Load the commission bundle with the existing catalog query. Extend the product-kind mapping/adapter so commission requires its catalog price but no upgrade configuration/products. Budsie/Selfie continue requiring their two configured SKU-backed upgrade products and price entries, even when off because the switch displays their prices. Do not silently use embedded option prices for missing products. Preserve catalog special-price precedence, including zero, through `getProductDefaultPrice(product, {})`; never use campaign-aware price getters.

Define the three quick-pick amounts once in storefront code as USD 50, 100 and 150. Do not read, export or modify Magento's preset list. Read only product 740's open-amount limits at the existing catalog boundary. Other accepts only whole USD within the indexed inclusive limits; validate empty, fractional and out-of-range input at its field before Next and before submission. Every amount choice uses the same open-amount payload as a product gift: `am_giftcard_amount: 0`, `am_giftcard_amount_custom: amountCents / 100`. No native-preset serialization branch is needed.

Readiness is selected-mode-specific: all gifts need product 740 and an assigned design; product gifts additionally need their selected catalog item and an available rate, whereas amounts need a valid selected amount only. A missing commission, failed background rate or missing plush upgrade must not block an amount card. Keep normal catalog/failure feedback for the affected product, without inventing a zero-valued purchasable gift.

This reuses existing boundaries (cost rungs 1–4). Fixed quick picks with one open-amount path are cheaper than adding a Magento indexer provider and native-preset synchronization; Admin-managed presets are explicitly out of scope. Extending the legacy physical/virtual form or adding shared persisted form state costs more and meets no additional outcome.

### 2. Change money units at the existing valuation owner

Replace whole-dollar unit rounding with cents in `constructor-money.ts`/`constructorValuation()`. Name intermediate fields with `Cents` so consumers cannot confuse dollars and cents. Catalog USD prices enter once as `Math.round(price * 100)`; the rates adapter already supplies shipping cents. At quantity 1–5:

```text
productCents = selected special-or-regular product unit in cents
upgradeCents = sum of enabled upgrade units in cents (0 for commission)
goodsCents   = quantity × (productCents + upgradeCents)
taxCents     = ceil((goodsCents × goodsRate + shippingCents × shippingRate) / 100)
subtotalCents = goodsCents + shippingCents + taxCents
valueCents   = ceil(subtotalCents / 500) × 500
roundingCents = valueCents - subtotalCents
```

Reuse the existing decimal-string fractions, exponent handling and BigInt ceiling division for tax, but pass cents and return cents. Sum independent goods/shipping tax contributions before the single cent ceiling. Keep Magento's full rate precision; no epsilon and no component-dollar ceiling. Exact $5 multiples remain unchanged. Other and preset amounts bypass this calculation and its $5 rounding.

Use the existing storefront exchange-rate getter on USD `cents / 100`, with a constructor-local display formatter that always retains two decimals, including `.00` in USD. Use it for unit/regular prices, aggregates, summary, hints, recap and action amounts. Do not change global `PriceHelper`/cart formatting to force cents everywhere. Convert each USD unit/row directly and the final USD value directly; continue accepting ordinary minor-unit row/per-unit gaps in other currencies without reconciliation. Example: the $170.00 value displays €146.20 at rate 0.86; preview and cart input stay USD 170. Amount input/limits/presets are USD, even when their displayed value is converted.

Keep the existing preview/payload `amountCents` boundary, now passing `valueCents` directly rather than whole USD × 100. Product 740's maximum does not clamp product-derived balances. Release data raises it to $2,100; do not install an application-specific cap or recompute prices to fit it.

This is a small change to current pure arithmetic (rung 4), not a money subsystem. Tax-at-a-cent and the final $5 ceiling are the required reasons to change the old formula.

### 3. Reuse shipping/tax transport; make amount mode independent

Keep GET `/api/ext/budsies/shipping-and-tax-rates` → Magento `/V1/budsies/shipping-and-tax-rates`, passing `sku`, `countryId`, `minQty=1`, `maxQty=5`. Preserve `{ goods_tax_rate, shipping_tax_rate, shipping_rates }` inside the normal API envelope, backend errors and absence of pass-through validation/cache.

Keep `adaptShippingAndTaxRates()` as the sole external-response validator: finite nonnegative tax rates, all five quantity entries, numeric method prices; choose the cheapest method in cents or `null` for no method. No endpoint/schema rename or fallback is needed. Retain the 149 supported country codes and storefront labels; generated coverage-country phrases are no longer needed by this feature.

Extend the existing after-mount/country-change SKU loop to include commission. Reuse keyed SKU-country loading/loaded entries and retry failed entries on subsequent dispatch as built. Plush/commission/quantity/upgrades/currency changes reuse loaded data. Background requests may finish while an amount is selected, but no amount value, Next action or submission may depend on them. A late response never replaces the selected key.

For products retain loading, failed, unshippable and loaded states and current localized failure messages. Keep product and aggregate upgrade rows visible; use placeholders/status in the combined Shipping & taxes/value area and hide the rounding difference until ready. The catalog banner remains specific to catalog failures. For amounts do not render any of these rate-dependent rows, hints, notes or eligibility gates. No retries, caches or compatibility infrastructure beyond the existing action are added.

### 4. Render mode-aware summaries and preview

Step 1 product summary uses product total, one Popular upgrades total for all plush units when enabled, combined shipping plus tax, positive-only rounding difference and value. Commission shows its catalog title/price and one short localized theme string as its description, following the existing plush-description pattern in `use-constructor.ts`, not the long catalog `short_description` HTML. This establishes the functional description source; final marketing copy stays with #37353. Commission has no upgrades. Country hint uses combined shipping/tax for the selected quantity. Preserve other existing copy unless the functional labels/absence required here change it.

Amount mode hides quantity, country, upgrades and all associated shipping/tax/upgrades/rounding wording, not just numerical rows. Apply the same branch to the step 2 recap and mobile bar. An amount gift's summary is just its value. Product recap describes the product/quantity and enabled upgrades; commission has quantity but no upgrade line. Both recap editing and a separate top back link return to step 1 without resetting either step.

Name an amount selection as a gift card in both summaries, showing its value once in the step-one summary. Format the picked date in the step 2 preview label as a weekday, month and day without changing the stored or submitted date. Give the fixed mobile bar a solid surface; final visual styling remains separate.

Reuse the indexed preview for both steps, with the selected design and value from the same state. Both steps show localized recipient/message/sender placeholders for empty fields; each nonempty field replaces its own placeholder immediately as edited in step 2, and clearing restores that placeholder in either step. Do not write placeholders into stored personalization or the cart payload. Keep all assigned designs, first default and selected ID across gift-kind changes. Remove coverage props, generated sentence use and outside-template fallback from the constructor; ignore an old `covers` element instead of rendering a generated value. Do not require backend template changes to remove page text. Keep existing geometry/style/SSR safety behavior and text-only rendering; no fitting algorithm or email-template redesign is added here.

For step 1, preview visibility depends on the selected design, not on valuation readiness. Make the renderer's `balance` input optional and render an em dash (`—`) in its balance field when undefined; zero remains a real amount, not the missing-value test. In the page's summary slot, render whenever `selectedDesign` exists, including SSR/first hydration, loading/failed rates, unshippable quantities and empty/invalid Other amount. After measurement, keep its background, geometry, personal text and occupied summary space while the balance is unknown, updating only that field when a value becomes available. Do not substitute zero, NaN or the previous configuration's amount. This does not enable Next/cart submission without a valid value. The existing summary render condition and selected-product catalog-failure exception remain unchanged; no fallback shell is added.

The existing renderer's pre-measurement scale of 1 is not a usable SSR layout. Reserve the viewport with `width: 100%` and CSS `aspect-ratio: template.width / template.height` from indexed dimensions, with no JS-derived viewport height. Server HTML and first hydration therefore reserve the final responsive box before measurement or image loading (for example 580 × 387 at 320 px width occupies about 213.52 px, not 387 px). Show the selected template background fluidly in that box from the first render, and keep the full-size positioned canvas hidden until a positive viewport width has been measured. Reuse the current typed ref/ResizeObserver measurement to scale and reveal the text canvas inside the same box; this handoff must not change its height or move the summary below it. Before measurement the background-only representation is sufficient; do not show a cropped, scale-1 card or wait for rates to reveal the design. Once measured, the normal personal/value placeholders apply independently of rates readiness. This is a small CSS/container and visibility change to the existing renderer, not a second preview component or a first-paint layout-shift trade-off.

For step 1 only, render `ConstructorSummary` as one summary box, ordered Your gift heading, existing card preview, then its current breakdown, value and Next. Put the heading and preview inside the same `_card` box as those rows/actions, rather than a captioned preview above a second summary box. The preview replaces only the summary's `_gift-image` product photo: remove that image, not the `_gift` wrapper wholesale. Keep the existing `_gift-tag` title and value for amount gifts, below the card preview, because their `summaryRows` is empty; they must still name the gift card and show its value once outside the card artwork. Product gifts retain their existing product/value breakdown rows. Do not pass a selected-product image to the step 1 summary or add sidebar product-image selection. Render the existing bare `ConstructorPreview` in the summary's preview slot instead of the captioned `ConstructorPreviewPanel`; remove the step 1 “Updates as you choose.” help line. Thus step 1 shows none of “Card Preview”, “What they'll see in their email” (or its dynamic delivery label) and “Updates as you choose.” Keep this grouping for product and amount gifts. Desktop uses the right summary panel ([V5 summary 3624:3416](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-3416), heading 3624:3417, preview 3624:3418); mobile uses the Your gift block following the options ([V5 summary 3624:7139](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-7139), heading 3624:7140, preview 3624:7141), without a separate preview block. Retain the existing `item || amountChoice` render condition and accepted catalog-failure behavior: no fallback summary shell is needed. Reuse the same template, value and personal-field state; keep step 2's captioned preview, recap product photo, design controls and scroll anchor unchanged. This reuses the existing bare renderer (cost rung 2), not a new preview or a redesign of the remaining page.

Apply each indexed element's CSS to its positioned, clipped element box, including its padding, as specified by the product 740 storefront contract. This avoids adding padding outside a template's own padding while retaining its exported geometry and styling.

Render a Creativity Kit block after step 1 linking to `/gift-box/`, hidden in step 2. Reuse existing content/image helpers where assets are needed; surrounding copy/design remains #37353. New Storyblok-owned sinks, if any, must use the existing public asset helpers rather than raw asset URLs.

### 5. Conditional email is an existing recipient address, not a new account field

Add page-owned `emailToMe` and `buyerEmail` beside the existing recipient email. Keep both email values when toggling. In `ConstructorFields.vue`, mount and validate only the active address: recipient email normally; Your email only while emailToMe is checked. Recipient name, sender, 240-character message, design and delivery choice are unaffected. Choose the active email once when creating `am_giftcard_recipient_email`. There is no new Magento sender-email field, checkout email mutation or order-confirmation override.

Keep current client-only sender prefill on session/login/logout with listener cleanup. The low-cost optional buyer-email prefill can use the existing persisted customer email on the same events, remaining editable and cleared on logout; neither value belongs in SSR HTML. This is reuse (rung 2), not an account lookup endpoint or a manual-edit tracking mechanism.

### 6. Model delivery intent explicitly and serialize only input

Replace the scheduled boolean as the UI source of truth with `now | christmas | date` and a remembered chosen `YYYY-MM-DD` date. Default to now. Keep the existing backend-settings getter; settings are already SSR-loaded by App.vue. Adapt a valid `HH:mm` delivery time and Magento's ordered `{value,label}` zones at one boundary. With missing/invalid time, missing settings or no zones, offer now only.

Time zone appears and is required only for christmas/date. Consume #37352's typed `timezones` array of `{value, label}` directly, preserving the documented missing-settings/empty-zones behavior. Do not add array-shape or entry-type guards for our own backend's output. Browser Intl support is a separate capability boundary: a valid PHP zone may be unknown to that browser. Use `canonicalTimezone()`'s existing try/catch to omit only unsupported zones from the offered list before date/Christmas calculations; if none remain, offer immediate delivery only. Preserve supported labels/order and use this same offered set for browser matching, date validation and Christmas calculations. Start rates loading and register session listeners before the seasonal check so that check cannot prevent independent initialization. Detect the browser zone after mount using `normalizeConstructorTimezone()` (including aliases), otherwise leave it empty. Country independence remains unchanged; optional detected-zone text is not part of the submitted ID.

For Pick a date, validate a real calendar date from today onward in the chosen zone; a native date input plus the existing vee-validate/typed anchor patterns is sufficient. Keep the plain input date in state; do not turn it into a UTC timestamp. Validate again on Add to Cart since a tab may cross midnight. Missing/invalid/past date or missing zone produces field feedback and no add.

For Christmas, derive one `seasonYear` on mount from the minimum local calendar year across the offered zones, using one `now` snapshot and Intl full-date parts. Compare each zone's `YYYY-MM-DD HH:mm` with `${seasonYear}-12-25 ${deliveryTime}`; Christmas is available only while at least one zone is before that full-date cutoff. Thus after the final Christmas cutoff it stays hidden for that season, including Dec 31/Jan 1 when the offered zones straddle two years. Once every offered zone has entered the next year, the minimum year advances and the coming December 25 can be offered. This needs no annually maintained year constant and replaces the previous no-next-year-rollover restriction.

Keep that one season year in page-owned state and pass it to the Christmas availability helper, display-label calculation and `makeConstructorCardOptions()`. Neither label nor payload may independently read the browser's `getFullYear()`, which can disagree with the offered zones. Availability remains a mount-time snapshot, with no timer or automatic delivery-mode change. Before dispatching a Christmas add, use the same full-date cutoff check with current time and the already displayed season year; if its latest-zone cutoff has passed, show delivery validation feedback and send nothing. Do not silently replace the displayed date with next Christmas. This narrow submission guard enforces the required no-past-Christmas payload even for an old tab; it does not introduce live expiry tracking.

Serialize the selected date for date mode or `${seasonYear}-12-25` for Christmas to `am_giftcard_date_delivery`, with `is_date_delivery: 1` and the allowed zone in `am_giftcard_date_delivery_timezone`. Now builds fresh options without stale date/zone/scheduling fields. Magento owns the actual send instant and invoicing/email behavior; its other rejection cases remain visible normally.

This uses platform Intl and existing validation (rungs 2–4); adding a date/time library, hand-written zone-offset table, calendar widget or delivery service is unnecessary.

### 7. Share actions, validation and existing cart identity

Use the same Next handler for regular and fixed-mobile buttons, including selected amount validation and a typed anchor for first-error scrolling. The regular Add to Cart and mobile Add to Cart call one exposed narrow form validation/submission handle, reusing `useFormValidation()`. Use setup-owned refs, never arbitrary parent/child `$refs` traversal. Keep both regular buttons in page flow; the fixed bar must not cover the final controls. Pending cart requests share the same submitting lock; invalid fields must remain reachable through both actions. Rates errors use their visible summary anchor when no field error applies.

Mobile step 2's preview link scrolls to the preview's typed DOM anchor, without changing form state. No new scroll library is needed.

All modes add one virtual `am_gift_card` (`qty: 1`). Products send the existing sibling `budsies_gift_card_builder_choices` with selected bundle SKU, quantity per gift card, upgrade SKU list in current order or `[]`, and country code. Commission always sends `[]`. Amount mode omits the sibling completely, rather than sending remembered product choices or an empty object. Never send `am_giftcard_covers`.

Keep the implemented checksum normalization: amount canonicalization, four-value builder-choice identity and scheduled-vs-now marker. Do not add date or zone to identity. Otherwise-identical scheduled cards for different dates/zones are explicitly allowed to merge; the old justification “only December 25 is offered” is no longer true, but the accepted behavior stays the same. Keep quantity-only cart updates free of `product_option` so both stored choices and original schedule survive; never resend Magento's returned UTC date as date-picker input.

Retain visible rejection feedback (including error notifications in a resolved cart diff log), preserved inputs, success-only cart navigation and no duplicate in-flight submission. No new cart edit/clearing operation is needed.

## Risks / Trade-offs

- [Release data not updated] → #37352 must set open maximum $2,100 and reindex product 740; this is the only data change in this round. Fixed storefront quick picks need no Magento preset change/export. The largest current regular-price commission configuration is about $2,020; do not silently reduce a balance if Admin data is wrong.
- [Rates unavailable] → Product gifts remain blocked as built, amounts remain purchasable. No static rates fallback, endpoint rewrite or temporary local stub belongs in this revision.
- [Selected product catalog fails to load] → Accept hiding the step 1 preview together with its summary. Existing catalog failure feedback explains the nonpurchasable state; selecting an amount or an available product restores the summary and preview. Do not build a fallback summary shell solely for this state.
- [Country maxima overestimate actual tax] → Deliberately use independent maximum goods/shipping rates from Magento; do not collect a recipient state/address.
- [Converted rows do not sum exactly] → Accept normal minor-unit gaps outside USD; convert the final value directly and do not apportion rounding. The explicit $5 difference is calculated in USD.
- [Dates/zones share cart identity] → Accepted product scope, not a correctness guard to add. Immediate vs scheduled and distinct builder choices still remain separate.
- [Old preview differs from delivered template] → Preserve renderer behavior not named by this revision. Full typography/text-fitting parity remains outside this functional change; do not expand it into #37352/#37353 work.
- [Page left open across the seasonal cutoff] → Keep mount-time availability and no timer/automatic mode switch, but recheck that displayed season's full-date cutoff before sending a Christmas request. Block a passed Christmas with delivery feedback rather than rescheduling silently. New-year season selection happens on a fresh page load; no cross-reload persistence or manually maintained campaign year is added.

## Migration Plan

1. Implement in the existing app/theme/API ticket branches, all targeting the epic integration branch `37350-gift-cards-page-redesign`. App CI consumes the companion theme branch, not merely its recorded submodule SHA. Preserve unrelated payment/submodule work; point the app to the merged theme through the normal merge-follow-up, not during this revision.
2. Deploy #37352's Magento support for sibling `budsies_gift_card_builder_choices` and `giftCard` delivery settings, and #37441's shipping/tax endpoint, before or with the constructor. The existing API PR #156 provides the uncached pass-through to that endpoint. No new API/Magento source change is required here; integrate with the real local implementations, not a stub. App/theme PR descriptions must identify the included #37356 work, Budsies route replacement and shared Amasty cart changes (including Petsies lines); the API description must state its route/query contract and dependency.
3. Coordinate #37352's sole release setting for this round: raise product 740's open maximum to $2,100, retain its existing $5 minimum, then reindex and refresh the storefront catalog by the established release process. Leave Magento's presets unchanged; the fixed storefront $50/$100/$150 choices need no export or release data. Template names/count stay Admin data, not a fixed four/five-design list in code.
4. Run focused helper/page suites, maintained app tests, type checking and changed-source lint/builds in documented containers. Inspect desktop/mobile `/giftcards/` for the functional branches and shared actions, not a pixel match with V5.
5. Release through the existing coordinated app/theme/API/backend process; copy/visual/CMS publishing is separate. This specification neither deploys nor rolls back production. Normal coordinated code rollback restores the previous constructor; release settings remain owned by #37352.
