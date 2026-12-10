# Design

## Context

See [proposal.md](proposal.md) for the business goal and [the constructor contract](specs/gift-card-constructor/spec.md) for behavior.

The checked-out app and theme contain the constructor and its existing integration boundaries:

- Theme `pages/GiftCards.vue`, the old `/giftcards/` page, loads `am_gift_card`, maps `gift_card_images_data`, dispatches `cart/addItem` with `am_giftcard_options`, and navigates to `detailed-cart`. Its form rounds currency conversion to whole dollars and applies open-amount limits, so it is not the constructor form.
- `src/modules/gift-card/components/GiftCardTemplate.vue` uses a fixed 900 × 402 grid and hard-coded field positions. It cannot provide template-layout parity unchanged.
- `core/helpers/price.ts` can resolve indexed product prices through `getProductDefaultPrice(product, discountDictionary)`. Ordinary Vuex price dictionaries include campaign prices; the constructor must deliberately omit that dictionary's discounts.
- Indexed customization option values expose names, descriptions, thumbnails, SKUs and prices. The constructor can use this catalog data without entering the plush customization/purchase flow.
- Indexed image `width`, `height`, `image_path` and positioned `elements` are described by the implemented storefront `GiftCardImage` types and adapter, including optional field CSS. Missing optional fields retain the specified #37352 rollout behavior.
- Amasty's email renderer uses registered image dimensions and positioned fields. Its CSS merger supplies absolute geometry, hidden overflow, 15 px field padding and default left alignment before custom field CSS. The registered size may differ from the bitmap's natural size.
- `productChecksum.ts` owns the implemented Amasty amount/delivery/coverage normalization. `productsEquals.ts` uses server line ID or checksum. `mergeActions.ts` replaces local product options with server-returned options, so the existing normalization applies on both sides, not only on initial submission.
- Theme `MBlockStory`/`StoryMixin` already load `blocks/<slug>` on server and client and report `story-rendered`; the shared readiness tracker handles missing content. Existing application-service, SSR-isolation, Storyblok asset-delivery and readiness specs remain applicable.
- The constructor uses `constructorValuation()` for whole-USD components and exact tax, with normal storefront currency conversion/formatting as specified in Decision 2. `ready` describes catalog/design availability and drives the catalog-failure banner. Renaming the shipping/tax contract does not change valuation or display.
- `GiftABudsie.vue` loads catalog data through `asyncData`; the indexed preview takes an amount in USD cents. Existing payload serialization and checksum normalization already support whole-dollar amounts and require no identity redesign.
- The companion API's `src/api/extensions/budsies/index.js` has the store-scoped shipping/tax pass-through alongside the `/settings/retrieve` route pattern. The route, storefront adapter/store and local Magento stub must use the same `shipping-and-tax-rates` path and `shipping_rates` response field.

Implementation touches the app repository, the `vsf-capybara` theme submodule and the companion `vue-storefront-api` repository. The payment submodule and production Magento endpoint implementation are not targets. The Magento endpoint is a release prerequisite; a temporary local stub supports development until it exists.

## Goals / Non-Goals

**Goals:** Use existing catalog, settings, currency, Storyblok, Vuex/TaskQueue and cart APIs; keep whole-USD calculation and normal display-currency conversion small and testable; replace rate snapshots at their owner. Preserve existing storefront behavior outside the changes identified in the proposal.

**Non-Goals:** A generic gift-builder engine, a new price/shipping service, new persistence, a checkout redesign, a scheduler, email generation, dependency forks or changes to the old gift card form retained for other brands. No behavior after December 25 is designed here.

## Decisions

### 1. Compose a new theme page from small components and page-owned composables

Point the Budsies theme router's existing `gift-cards` route (`/giftcards/`, already linked from the header and the `/purchase-gift-card/` alias) at a new lazy page with gift-selection and personalization components; there is no separate constructor route. Keep the old `pages/GiftCards.vue` file, which other brand branches share, but do not route it on Budsies. Use Vue 2.7 native Composition API; obtain store/router/route/i18n through `core/application-services`.

Build the page from the theme's established components and CSS variables, following `o-gift-card-order-form.vue` and `o-shipping.vue` for form patterns and `cards-list-widget.vue` for prices (`SfPrice` with the theme's `--price-*` variables and `--c-accent`).

Keep the two-step form state in a page-owned composable, initialized freshly per page instance: Budsie, quantity 1, US, upgrades off, delivery defaults from the [delivery requirement](specs/gift-card-constructor/spec.md#requirement-christmas-or-immediate-delivery), first assigned design, empty personal fields. Changing steps does not recreate that state. Switching plush preserves form data and the selected design. No local-storage persistence is added.

Put catalog adaptation, pricing, coverage wording and Amasty contract helpers in `src/modules/gift-card`, with theme-specific rendering and the fixed plush-option SKU mapping in the theme component. Reuse existing product Vuex actions for catalog I/O and `cart/addItem` for submission; add a focused gift-card loading/orchestration action only where existing dispatches need coordination. Components/composables do not call HTTP directly. Shared catalog data remains in Vuex; no shared Vuex form state is needed.

Reuse `MBlockStory` for `blocks/gift_a_budsie_page_top` and `blocks/gift_a_budsie_page_bottom`, the same two-slot convention used by other custom product pages. These are this page's content, not product 740's existing description story. Content authors can compose the hero, How It Works and FAQ there; no publishing is part of this change. Feed both rendered slugs and the page's loaded-data key into `useStoryblokReadinessTracker` and forward `story-rendered` events.

Render default catalog/form state with rates-loading placeholders during SSR and first hydration; initialize shipping/tax requests, browser zone and logged-in sender only after mount. Reuse the legacy sender prefill behavior: the handler for `session-after-started`, `user-after-loggedin` and `user-after-logout` simply assigns the persisted full name (empty after logout). Use `user/isLoggedIn` for login status and the existing persisted-name getters, with the explicit EventBus facade and listener cleanup on unmount. Do not track manual edits or the source of the sender value. Never resolve a Vue root/current instance.

This is reuse plus small feature code (cost rungs 2–4). Extending the legacy amount-entry form would add incompatible limits, dollar rounding, physical-card options and unrelated behavior to an already large component. A new persisted module or wizard framework would cost more without meeting another requirement.

### 2. Calculate whole USD once, then convert without rounding other currencies up

Keep the bundle product SKUs in the constructor's plush-option mapping: `CustomBudsie1_bundle` for Budsie and `CustomSelfie_bundle` for Selfie. Add shipping SKUs `simpleBudsie` and `simpleSelfie` beside them, without loading those simple products for catalog valuation. Load the bundles and `am_gift_card` using existing Vuex actions. Read the base plush price directly from the bundle's indexed catalog price. Resolve the configured upgrade SKUs' metadata from the matching option values in that bundle's catalog customization configuration and load the referenced upgrade products.

Build the constructor's own catalog-only price dictionary by applying `getProductDefaultPrice(product, {})` to the loaded bundle and upgrade products, never the campaign-aware Vuex price getters. Read the base plush price from the selected bundle's entry and use each configured upgrade product's catalog price entry as the upgrade price, only after those SKU-backed products and entries are ready. Those product prices are authoritative: an option value's embedded price must not substitute for a missing configured upgrade product or price entry. Preserve zero special prices. Show regular and special prices using the existing price shape; do not mutate global product prices or clear campaign state. The [pricing delta](specs/cart-item-pricing/spec.md) records this consumer-specific exception.

Keep `constructorValuation()` as the focused whole-USD valuation returning rounded plush/upgrade units, items, shipping, tax and value. Normalize monetary inputs to integer cents first, then round up to whole dollars; regular prices use the same unit-first rule. Calculate:

```text
plushUnit   = ceil(catalogPlushCents / 100)
upgradeUnit = ceil(catalogUpgradeCents / 100)       each enabled upgrade
items       = quantity × (plushUnit + upgradeUnits)
shipping    = ceil(cheapestShippingCents / 100)
tax         = ceil((items × goodsRate + shipping × shippingRate) / 100)
value       = items + shipping + tax
```

Keep integer-scaled percentage rates and integer ceiling division for tax. Take each rate's decimal digits from its string form (accounting for exponent notation), form an integer numerator by removing the decimal point and a denominator of 10 to the number of fractional places, and use a common decimal scale for the two tax rates before summing. This preserves Magento's four-decimal tax rates without an arbitrary two-decimal limit. Keep built-in `BigInt` intermediates for scaled multiplication and ceiling division, converting the whole result back to a normal number only at the output. For items 993, shipping 7 and both rates 1.1%, tax is exactly 11, not the 12 a naive float calculation can produce. No epsilon-based dollar overcharge is acceptable. This USD/tax arithmetic stays unchanged; its upward-rounding helper is not the display-currency conversion policy. Taxability and independent country maximums come from Magento, never local rules. Catalog refresh still follows normal reindex/loading; no price polling is introduced.

Use one conversion and formatting path for every currency: multiply the whole-USD amount by the existing exchange-rate getter, then pass it to `PriceHelper.formatPrice` with the active currency symbol. USD's rate of 1 and the shared formatter naturally display whole amounts without fractions and preserve exact USD row sums; other currencies use the same path with ordinary cents formatting. No currency-code branch, exact scaled conversion or constructor-specific decimal normalization is needed. Do not call `convertWholeAmount()` or apply ceiling division to display conversions. Preserve the shared formatter's handling of floating-point results exactly as the cart does; do not change global formatting.

Convert each rounded USD unit for the selection card or “each” line. Compute row totals and struck totals as `quantity × rounded USD unit` before conversion, and aggregate upgrade-switch prices by summing rounded USD upgrade units before converting. Format only at the rendering boundary; never multiply or sum already-formatted non-USD amounts. Convert the whole-USD `value` directly for Gift Card Value, balance note, mini summary and action amount, not the sum of converted/formatted rows. Ordinary cent rounding can create a one-cent row-sum or per-unit discrepancy; accept it without apportioning cents or adjusting totals to force equality. This reuses the established currency conversion/formatter (rung 2) and removes the extra whole-currency ceiling policy.

Keep `value` as the sole monetary source for submission and preview; adapt it to `value × 100` at the existing `amountCents` payload/preview boundary. The preview keeps its existing USD formatting, even with a non-USD display currency. The cart receives USD `value` and keeps its existing conversion/presentation. For example, USD 154 appears as €132.44 in both constructor and cart at rate 0.86, with constructor rows €111.80, €6.02 and €14.62. No cart, tax, shipping, payload or preview changes are required for this display adjustment. Reuse plus small pure helpers is cost rungs 2–4; a currency library, global pricing change or new money subsystem is unnecessary.

The quantity bound 1–5 is enforced once at the form input boundary. Do not read `am_open_amount_max` to disable choices or clamp the calculated value. Required data includes the selected bundle, gift card product, at least one assigned design and every configured upgrade product for that plush with its catalog-price entry, including while the upgrades switch is off because those prices are displayed. While any required product/price is unavailable, keep valuation/submission unavailable rather than compute a purchasable balance from zero or an embedded option-price fallback. Follow the existing loading/failure notification pattern, showing failure if loading completes without the required data. This boundary is necessary because it controls a monetary payload, not a generic defensive fallback.

### 3. Adapt Magento shipping and tax rates once and load them only in the browser

Remove the hard-coded rate table and `getConstructorShipping()` from `constructor-shipping.ts`, retaining the country list, coverage phrases and plush type. Do not reuse the SEO shipping helper or add a fallback. The selected rates supply shipping and both tax rates to the valuation helper; the theme does not interpret external fields or choose methods.

#### Magento and pass-through contract

The backend prerequisite is anonymous, store-scoped GET `/V1/budsies/shipping-and-tax-rates?sku=simpleBudsie&countryId=US&minQty=1&maxQty=5`. Supported weight-bearing SKUs are `simpleBudsie` (3 lb) and `simpleSelfie` (1 lb); quantities sent by the storefront are always 1 and 5. Invalid query parameters return `400`. Response:

```ts
{
  goods_tax_rate: 11.75,
  shipping_tax_rate: 11.75,
  shipping_rates: [
    { qty: 1, methods: [
      { carrier_code: 'tablerate', method_code: 'bestway', title: 'Standard shipping', price: 15.95 }
    ] }
    // one entry for every quantity 1–5
  ]
}
```

Prices are base-currency USD; rates are percentages, independently maximized across the country. Goods rates depend only on country and are identical in both plush responses; 0 means no collected tax. Magento supplies shipping tax independently, including 0 where never taxed. An empty methods array is a normal unshippable result for that quantity. All current upgrades are virtual/weightless and omitted; offering Weighted Plush later requires a contract change. Computing maximum rates in Magento is not part of this design.

In `vue-storefront-api/src/api/extensions/budsies/index.js`, expose GET `/shipping-and-tax-rates` following `/settings/retrieve`'s `Magento2Client(multiStoreConfig(...))`, method registration and `apiStatus` success/error handling. Forward `sku`, `countryId`, `minQty`, `maxQty` through an encoded query to `/budsies/shipping-and-tax-rates`; keep the object including `shipping_rates` unchanged inside the normal API response envelope. Unlike settings, do not unwrap a bare array or cache the response. Do not validate query parameters here: Magento owns its `400`. This is a naming-only change to the existing small extension (rungs 2–4); no compatibility alias or response-field fallback is added.

#### Storefront boundary and state

Keep one typed adapter in `src/modules/gift-card/helpers/constructor-shipping-and-tax-rates.ts` for the external response. Name the external type `ExternalShippingAndTaxRates`, adapted type `ShippingAndTaxRates` and adapter `adaptShippingAndTaxRates()`. Read the quantity entries from `shipping_rates`; keep the adapted `goodsTaxRate`, `shippingTaxRate` and `prices` fields unchanged. Require finite nonnegative numeric tax rates, all five quantity entries and finite numeric method prices. Invalid external data fails the request at this one boundary; do not reinterpret missing rates as zero or missing quantities as free shipping. For each quantity store the cheapest method price in integer cents, or `null` for an empty methods array. The adapted rates expose goods/shipping rates and quantity prices, not carrier data. Downstream code relies on this validated shape without repeated contract checks.

Use Vuex action `loadShippingAndTaxRates({ sku, countryId })`, using configured `budsies.endpoint`, `processURLAddress` and silent GET `TaskQueue.execute()` with the same four query parameters. Check transport/API result and adapt before committing loaded data. Name the state/getter `shippingAndTaxRates`, mutation `setShippingAndTaxRates` and entry type `ShippingAndTaxRatesEntry`; the loaded entry holds `rates: ShippingAndTaxRates`. Keep entries keyed by SKU and country and statuses loading/loaded/failed; add keys using `Vue.set`. Skip loading/loaded keys; retry failed keys on the next dispatch. Rename theme dispatches, imports and local entry/status/loading names consistently with shipping and tax rates, without changing their behavior. This is in-memory reuse only, without persistence, TTL, background refresh or logout cleanup because data is not customer-specific. No API-side cache is added: two small requests do not justify it or delaying Table Rates changes.

#### Page orchestration and summary

After mount, dispatch both shipping SKUs for the current country; watch country changes only. Do not dispatch from SSR catalog loading, plush/quantity/upgrades watchers or display-currency changes. Keyed entries mean a late response for an old country cannot replace the selected country's data; no cancellation or request-generation subsystem is needed.

Keep `ready` as catalog readiness so the catalog-failure banner does not flash on rates changes. Derive selected rates status loading, failed, unavailable (`null` price for the selected quantity) or ready. Value is undefined until catalog and selected rates permit valuation. Wire Next and submission to that combined eligibility, including fields in step 2 if rates are unavailable. Leave the plush/upgrade summary rows visible in every state. Loading shows shipping/tax/value placeholders and hides the balance note; unavailable and failed states replace those rows with the specified localized message and hide the note. Loaded shows shipping, positive-only Tax (no detail line) and total. Hide the country shipping hint's amount unless loaded. No retry button or automatic retry; returning to a failed country dispatches again.

Only the Tax row introduces tax wording; coverage, balance note, preview, mini summary and payload text stay unchanged. Add the unavailable/failure translations and reuse existing “Tax”. Keep placeholders and status text in the existing summary block, not a replacement page or notification-only failure. The endpoint and field rename does not change the storefront page route, user-facing copy, scheduling, preview layout or checksum.

The supported-country snapshot is the default-scope `carriers/tablerate/specificcountry`, read from local development Magento on 2026-12-03 using its documented config inspection command (149 entries):

```text
AL,DZ,AD,AO,AI,AR,AM,AW,AU,AT,BH,BD,BB,BY,BE,BM,BT,BA,BR,VG,BN,BG,BF,BI,KH,CM,CA,KY,CF,CL,CX,CO,CR,HR,CY,CZ,DK,EG,SV,EE,SZ,FK,FO,FI,FR,GA,GM,GE,DE,GH,GI,GR,GL,GU,GT,GN,HK,HU,IS,IN,ID,IE,IL,IT,JM,JP,JO,KZ,KE,KI,XK,KW,KG,LV,LB,LS,LR,LI,LT,LU,MO,MY,MV,MT,MX,MD,MC,ME,MA,MM,NA,NR,NL,NC,NZ,NI,NE,NG,MK,NO,OM,PK,PY,PE,PH,PL,PT,PR,QA,RO,RU,RW,RE,SM,SA,SN,RS,SG,SK,SI,SB,ZA,KR,ES,LK,SD,SE,CH,ST,TW,TJ,TZ,TH,TG,TO,TN,TM,TV,UM,VI,UG,AE,GB,US,UY,UZ,VU,VA,VN
```

Use the storefront's country labels for those codes. The SEO helper's country list is not the source: it includes entries not in this actual configuration. The option list prevents unsupported destinations, but a listed country may have no returned method for a particular plush/quantity. Domestic/international wording remains US versus other countries; actual prices always come from Magento. Leave SEO structured-data behavior unchanged.

Keep one localized coverage-country phrase map beside this country list. It overrides the dropdown label for the following 15 codes; all other supported codes use their country label unchanged:

```text
AE: the United Arab Emirates
CF: the Central African Republic
FK: the Falkland Islands
FO: the Faroe Islands
GB: the United Kingdom
GM: the Gambia
KY: the Cayman Islands
MV: the Maldives
NL: the Netherlands
PH: the Philippines
SB: the Solomon Islands
UM: the United States Minor Outlying Islands
US: the United States
VG: the British Virgin Islands
VI: the U.S. Virgin Islands
```

### 4. Offer the designs Magento assigns

Offer every image in `gift_card_images_data` of the loaded gift card product, for both plushes, without an ID allowlist. Magento's store-view assignment of product 740 is the single source of truth: when #37352 replaces the Budsies store view's templates, the constructor offers the new ones with no storefront change, while an ID allowlist would match nothing and disable the page. The first image is the default; the selected ID is kept when the plush changes. Do not invent a substitute design ID when Magento has not assigned any.

### 5. Add a template-data preview without rewriting the legacy renderer

Extend the indexed image types to describe existing dimensions/elements and optional exported styles. Adapt those records at one typed boundary into a constructor-preview model. Leave the old fixed-layout component unchanged for the other brands; the constructor uses a separate indexed-layout renderer.

Render on the template's registered width/height coordinate plane, set the background to that full plane, place fields using `pos_x`, `pos_y`, `width`, `height`, and scale the entire plane uniformly to its available width. Use setup-owned typed element refs if measurement is needed. Match Amasty field-box semantics (including padding, overflow and text alignment), then apply its exported typography/color styles. Do not use the bitmap's natural dimensions as the field grid or hard-code a plush image/text overlay from the mockup.

Map existing element names (`to`, `from`, `balance`, `message`, `code`) and the new coverage element to current reactive values. Render interpolated text; never use buyer-provided HTML. Use an obvious nonredeemable code placeholder. Format the preview balance in USD from `value × 100` at its existing cents input, matching the emailed card; the rest of the page uses whole USD or normally formatted non-USD conversion according to Decision 2. Plush-specific artwork and fixed text belong to the supplied background image, not storefront overlays. Asset paths for Amasty images go through existing Magento media/image helpers, not Storyblok rewriting.

Use the confirmed index mappings in Decision 6. Missing styles use readable default typography at the supplied geometry, not the legacy component's geometry. Missing new coverage elements leave the generated sentence visible in the page preview area until the template supports it. Do not fabricate field positions or claim full email parity before #37352 exports styles/coverage. Keep the implemented preview behavior; CSS parity with Amasty's `ImageElementCssMerger` is outside this change until #37353.

Reuse the existing Storyblok components for surrounding content so their asset normalization/editor behavior stays authoritative. Any new Storyblok-owned image output introduced by the page must use the module's public asset helpers and origin-preservation regression coverage.

### 6. Keep scheduling, settings and confirmed names at the gift-card boundary

Keep the focused payload/normalization helper beside the existing gift-card types. `AmGiftCardOptions` describes optional scheduling fields. #37352 rejects `am_giftcard_covers`; the coverage sentence stays on the page and is not sent. Instead the card carries `product_option.extension_attributes.budsies_gift_card_builder_choices` (`GiftCardBuilderChoices`), a sibling of `am_giftcard_options`: the selected plush bundle SKU (`plushSkus[plush].bundle`), plush quantity per card, the enabled upgrades' option SKUs in their order (`[]` when off) and the shipping country code. Magento stores and returns it unchanged at the same path. #37352 also confirms `covers` as the template element mapped to preview coverage and optional `custom_css` on exported elements; keep these names in the one contract adapter.

Store delivery intent internally as Send Now or a calendar date plus Magento zone ID. For Christmas Morning send `am_giftcard_date_delivery` in `Y-m-d` format as `<current season year>-12-25`, `is_date_delivery: 1` and the selected `am_giftcard_date_delivery_timezone`. The storefront sends only the date and zone with the scheduling flag; Magento computes the send moment. For Send Now build clean options with date, zone and active scheduling removed, even after toggling from a scheduled selection. Keep the remembered zone in local UI state only.

The storefront proposes this store-scoped contract to #37352 on the existing `GET /V1/settings` response:

```ts
giftCard: {
  deliveryTime: "HH:mm", // 24-hour time
  timezones: [{ value: "<IANA ID>", label: "<Magento label>" }]
}
```

Read it at one gift-card settings boundary in the existing theme `components/gift-card-constructor/use-constructor.ts` composable through `backend-settings/getSettingByCompositeKey('giftCard')`; keep the external keys there. Theme `App.vue` already dispatches `backend-settings/fetchSettings` during `serverPrefetch`, carrying the state to the client and using the getter's existing SSR cache tags. Add no endpoint, action, Vuex module or fetch. Remove the built-in 415-zone snapshot in `constructor-timezones.ts` and its list-count/hash test in `constructor-contract.spec.ts`.

Expose the returned options unchanged in Magento's order with Magento's labels. The `giftCard` key does not exist before #37352 is deployed; an absent setting or empty zone list follows the spec's no-zones behavior. The contract supplies `deliveryTime` together with the zones; add no separate missing-time fallback. Detect the browser zone once after mount and preselect only an exact listed match or an equivalent alias via `Intl.DateTimeFormat` canonicalization; return no zone when the browser zone is absent or unmatched. Server rendering and first hydration keep the select empty. The placeholder, required scheduled-zone validation, delivery controls and formatted hour follow the [delivery requirement](specs/gift-card-constructor/spec.md#requirement-christmas-or-immediate-delivery); use the existing vee-validate pattern for the required field.

Generate the coverage sentence in a pure localized helper from quantity words one–five, singular/plural plush name, enabled catalog upgrade labels and the single coverage-country phrase map defined beside the shipping countries above. One computed sentence supplies summary and preview; no second formatting path is allowed. It is not part of the cart payload. For one plush with upgrades use “ with ” without a comma; for multiple plushies use “, each with”. Other quantity-dependent copy follows the [page requirement](specs/gift-card-constructor/spec.md#requirement-dedicated-responsive-constructor-page).

Validation uses the existing vee-validate v3 patterns for names, recipient email and message length. On valid submission build one virtual card (`qty: 1`, predefined amount `0`, whole custom USD `value` using the existing helper's `value × 100` cents input) and dispatch `cart/addItem`. Add no separate tax payload field. Use existing notification handling and navigate only when the cart accepts the addition; keep the form state on failure. Prevent concurrent submissions with the normal submitting flag. Do not copy the legacy page's catch-and-navigate behavior.

The existing preview fallback and the specified no-zones behavior cover the known #37352 rollout gap; no protocol probing, version negotiation, retries or general compatibility subsystem is warranted (rungs 2–4 only).

### 7. Normalize gift-card identity at its existing owner

Retain the implemented Amasty delivery normalizer in `productChecksum.ts` and add the builder choices beside it; no identity change is needed for whole-dollar valuation. It normalizes the effective amount to two-decimal USD precision before canonical number-string conversion, so legacy `468.9`, `"468.90"` and `"468.9000"` hash identically, while new `469`, `"469.00"` and `"469.0000"` also match. Removing insignificant trailing zeros retains the existing whole-dollar representation (`"100"`, not `"100.00"`). The scheduled marker and the builder choices are added only when present, preserving the former hash shape for legacy cards without those fields. The choices form one value from the SKU, quantity, upgrade list (contents and order) and country, all as strings, so the local card and Magento's returned object hash the same.

A card is scheduled when its delivery-date field is nonempty, regardless of the string's format, or its scheduling flag is enabled (`true`, `1` or `"1"`; `0`/`"0"` are disabled). For scheduled cards hash only the scheduled marker, never the date value or the time zone: two cards that differ only by time zone merge into one line, which the operator accepted as practically impossible, and identity does not depend on how Magento returns the zone. Without a nonempty date or enabled flag, omit schedule identity fields. No date parsing, date conversion, dayjs plugins or timezone arithmetic is needed for identity.

Tests exercise initial local options and returned options through checksum/equality and the first-sync reconciliation entry points, including a returned nonempty date string with no scheduling flag. A returned scheduled card with matching builder choices and existing identity fields must remain one line regardless of date formatting, the returned time zone or trailing zeros in the amount. Date serialization for the outgoing payload remains as described in Decision 6; interpreting Magento's returned date is not a storefront identity responsibility.

An update of an existing Amasty gift card line (`core/modules/cart/helpers/createCartItemForUpdate.ts`) sends the quantity without `am_giftcard_options` or `budsies_gift_card_builder_choices`, so Magento keeps both. Magento returns the resolved balance in `am_giftcard_amount` with `am_giftcard_amount_custom: 0`; resubmitting those options makes Magento treat a custom amount as a preset and reject the update (HTTP 400), while a quantity-only update keeps the stored card. A cart line cannot edit a gift card, so no option change is lost. The regression test lives in the maintained gift-card suite, because CI skips `core/` tests.

## Risks / Trade-offs

- [Backend rollout incomplete] → Use the spec's no-zones delivery behavior until the settings are deployed. Missing optional index fields use the existing preview fallback; unsupported REST options remain visible failures. Actual scheduled sending, purchase confirmation and emailed coverage require #37352; preview CSS parity remains outside this change as stated in Decision 5.
- [Settings shape is a storefront proposal to #37352] → If #37352 returns another shape, change only the settings boundary in Decision 6; page components continue consuming its adapted values.
- [Shipping/tax endpoint missing or failing] → Release with or after the Magento endpoint; show the specified failure state and block Next/submission, without hard-coded fallback. A local-only stub is not a production substitute.
- [Country maxima overestimate actual tax] → Deliberately apply the independently highest goods/shipping rates to rounded-up amounts, protecting the recipient even where no address has both rates. Do not ask for a state or actual address.
- [Country list or loaded rates can age] → Keep the existing 149-country snapshot; quantities/plush changes and revisiting loaded countries reuse in-memory data. Reloading fetches fresh rates. No live invalidation or repeated polling is required.
- [Non-USD cent rounding can produce a display gap] → Convert the whole-USD value directly so it matches the cart, and independently format units/rows normally. Accept a one-cent difference from a row sum or quantity times a formatted unit; add no reconciliation or rounding-allocation logic. USD row sums remain exact.
- [Indexed styles/template content change] → The adapter isolates external names; geometry comes from catalog data. Do not support guessed alternative schemas. Full parity depends on assigned templates containing the new field.
- [Five plushies exceed old USD 1,000 maximum] → The page intentionally does not enforce that limit; Magento must raise it before release to cover the largest whole-USD card including tax. At today's prices, five Budsies with upgrades and international shipping cost `5 × (139 + 15 + 69) + 73 = 1,188` before tax. The maximum must also cover tax at the highest goods and shipping rates returned for any shippable country: `1,188 + ceil((1,115 × highestGoodsRate + 73 × highestShippingRate) / 100)`. With both rates 27%, that is USD 1,509 (about USD 1,510), an example rather than a fixed configured limit. Update `api_assumptions.md` item 1 to state this rule and the whole-USD custom amount; a backend rejection is shown normally rather than reducing value.
- [Seasonal identity scope] → The date is intentionally excluded from identity because this page only sends December 25 of the current season and the legacy page sends no date. Adding other scheduled dates later requires extending identity at that time.
- [Long text and mobile preview] → Preserve the template's own field boxes/styles and scale the full grid; inspect a 240-character message at desktop/mobile sizes. Do not introduce the mockup's unrelated auto-fit typography algorithm.
- [Seasonal behavior] → No post-December-25 fallback, next-season campaign logic or persistence is added. A later seasonal decision is separate scope.

## Migration Plan

1. Keep the app shipping/tax adapter/store, whole-USD/display helpers, companion theme states and VSF API pass-through aligned; no database migration or checksum change is needed. Use `shipping-and-tax-rates` and `shipping_rates` throughout the contract, fixtures and tests, and shipping-and-tax names for the adapter/store consumers. Update `api_assumptions.md` item 8 to the renamed endpoint/response while retaining the hard-coded country list; item 1 retains the whole-USD and tax-inclusive maximum rule above.
2. Coordinate #37352 configuration: assigned designs, configured delivery time and allowed zones exposed through Decision 6's settings boundary, enabled delivery field, raised custom-amount maximum, coverage REST/template support and indexed CSS. Reindex the affected catalog using the normal release process. The page is the existing Gift Cards menu target.
3. Give content authors the top/bottom story slugs above. Their publishing is separate from code delivery.
4. Once #37352 is available, verify real settings and REST date/zone/coverage round trips and indexed preview data. This is integration confirmation, not permission to change backend code here.
5. Before the real shipping/tax endpoint is available, use an uncommitted local Magento stub implementing this exact response contract, including non-zero tax and an unshippable quantity/country case. Rename its nginx location to `/rest/<store>/V1/budsies/shipping-and-tax-rates`, use `shipping_rates` in its response, and rename its PHP file/related references consistently with shipping and tax rates. Update the local setup/revert notes and verify the small API pass-through against this renamed stub: inspect forwarding of all four query parameters, the successful response envelope and propagation of a deliberate backend `400` as an error. Reuse this integration check instead of introducing a mocked route-unit-test harness; run the API's existing `yarn test` (`eslint src`) and build checks. Leave the stub available for manual development testing, document the exact local changes and how to revert them, and exclude it from the deliverable. This does not implement Magento's maximum-tax calculation or verify it.
6. Release the real endpoint and VSF API route before or together with the app/theme adjustments; an absent endpoint intentionally blocks purchase. Rollback uses the normal coordinated release process; reverting the entire constructor restores the old `/giftcards/` form. This design does not perform deployment or rollback operations.
