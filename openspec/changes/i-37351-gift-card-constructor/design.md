# Design

## Context

See [proposal.md](proposal.md) for the business goal and [the constructor contract](specs/gift-card-constructor/spec.md) for behavior.

The checked-out app and theme already contain the behavior this extends:

- Theme `pages/GiftCards.vue` loads `am_gift_card`, maps `gift_card_images_data`, dispatches `cart/addItem` with `am_giftcard_options`, and navigates to `detailed-cart`. Its form rounds currency conversion to whole dollars and applies open-amount limits, so it is not the constructor form.
- `src/modules/gift-card/components/GiftCardTemplate.vue` uses a fixed 900 × 402 grid and hard-coded field positions. It cannot provide template-layout parity unchanged.
- `core/helpers/price.ts` can resolve indexed product prices through `getProductDefaultPrice(product, discountDictionary)`. Ordinary Vuex price dictionaries include campaign prices; the constructor must deliberately omit that dictionary's discounts.
- Indexed customization option values expose names, descriptions, thumbnails, SKUs and prices. The constructor can use this catalog data without entering the plush customization/purchase flow.
- The Magento indexer currently emits image `width`, `height`, `image_path` and `elements` with `name`, `pos_x`, `pos_y`, `width`, `height`; the storefront `GiftCardImage` type omits much of that existing data. The indexer does not yet emit field CSS.
- Amasty's email renderer uses registered image dimensions and positioned fields. Its CSS merger supplies absolute geometry, hidden overflow, 15 px field padding and default left alignment before custom field CSS. The registered size may differ from the bitmap's natural size.
- `productChecksum.ts` already owns Amasty identity but omits delivery/coverage. `productsEquals.ts` uses server line ID or checksum. `mergeActions.ts` replaces local product options with server-returned options, so normalization must work on both sides, not only on initial submission.
- Theme `MBlockStory`/`StoryMixin` already load `blocks/<slug>` on server and client and report `story-rendered`; the shared readiness tracker handles missing content. Existing application-service, SSR-isolation, Storyblok asset-delivery and readiness specs remain applicable.

Implementation touches the app repository and the `vsf-capybara` theme submodule. The payment submodule, Magento and VSF API repositories are not implementation targets.

## Goals / Non-Goals

**Goals:** Use existing catalog, currency, Storyblok and cart APIs; keep pricing and external-contract conversion small and testable; isolate temporary shipping and backend-contract data. Preserve existing storefront behavior outside this page.

**Non-Goals:** A generic gift-builder engine, a new price/shipping service, new persistence, a checkout redesign, a scheduler, email generation, dependency forks or a replacement for the existing gift card form. No behavior after December 25 is designed here.

## Decisions

### 1. Compose a new theme page from small components and page-owned composables

Add a lazy `/gift-a-budsie/` route in the Budsies theme router and a new page with gift-selection and personalization components. Keep the existing route and menu untouched. Use Vue 2.7 native Composition API; obtain store/router/route/i18n through `core/application-services`.

Keep the two-step form state in a page-owned composable, initialized freshly per page instance: Budsie, quantity 1, US, upgrades off, Christmas Morning, first eligible design, empty personal fields. Changing steps does not recreate that state. Switching plush preserves form data and keeps the selected design only if still eligible. No local-storage persistence is added.

Put catalog adaptation, pricing, coverage wording, design lists and Amasty contract helpers in `src/modules/gift-card`, with theme-specific rendering and the fixed plush-option SKU mapping in the theme component. Reuse existing product Vuex actions for catalog I/O and `cart/addItem` for submission; add a focused gift-card loading/orchestration action only where existing dispatches need coordination. Components/composables do not call HTTP directly. Shared catalog data remains in Vuex; no shared Vuex form state is needed.

Reuse `MBlockStory` for `blocks/gift_a_budsie_page_top` and `blocks/gift_a_budsie_page_bottom`, the same two-slot convention used by other custom product pages. These are this page's content, not product 740's existing description story. Content authors can compose the hero, How It Works and FAQ there; no publishing is part of this change. Feed both rendered slugs and the page's loaded-data key into `useStoryblokReadinessTracker` and forward `story-rendered` events.

Render default catalog/form state during SSR; initialize browser zone and logged-in sender only after hydration. Reuse the legacy sender prefill behavior: the handler for `session-after-started`, `user-after-loggedin` and `user-after-logout` simply assigns the persisted full name (empty after logout). Use `user/isLoggedIn` for login status and the existing persisted-name getters, with the explicit EventBus facade and listener cleanup on unmount. Do not track manual edits or the source of the sender value. Never resolve a Vue root/current instance.

This is reuse plus small feature code (cost rungs 2–4). Extending the legacy amount-entry form would add incompatible limits, dollar rounding, physical-card options and unrelated behavior to an already large component. A new persisted module or wizard framework would cost more without meeting another requirement.

### 2. Resolve catalog prices without campaign data and calculate in USD cents

Hard-code the appropriate bundle product SKUs in the constructor component's plush-option mapping: `CustomBudsie1_bundle` for Budsie and `CustomSelfie_bundle` for Selfie. Load those catalog products and `am_gift_card` using existing Vuex actions. Read the base plush price directly from the selected bundle product's indexed catalog price; do not discover a base selection or configure/load separate `simpleBudsie`/`simpleSelfie` products. Dollar prices remain catalog-driven. Resolve the configured upgrade SKUs' metadata from the matching option values in that bundle's catalog customization configuration and load the referenced upgrade products.

Build the constructor's own catalog-only price dictionary by applying `getProductDefaultPrice(product, {})` to the loaded bundle and upgrade products, never the campaign-aware Vuex price getters. Read the base plush price from the selected bundle's entry and use each configured upgrade product's catalog price entry as the upgrade price, only after those SKU-backed products and entries are ready. Those product prices are authoritative: an option value's embedded price must not substitute for a missing configured upgrade product or price entry. Preserve zero special prices. Show regular and special prices using the existing price shape; do not mutate global product prices or clear campaign state. The [pricing delta](specs/cart-item-pricing/spec.md) records this consumer-specific exception.

Normalize selected catalog amounts to integer USD cents at the calculation boundary, then calculate `quantity * (plushCents + enabledUpgradeCents) + shippingCents`. Keep that value as the source for display and payload. Apply the existing currency rate and formatter when rendering selection prices, summaries, totals and action amounts. The card preview formats the USD balance directly, matching the email; it does not apply the visitor's exchange rate. Never convert a displayed amount back into USD or reuse the old form's `toFixed(0)` conversion. Catalog-data refresh comes through normal reindex/loading; no price polling is introduced.

The quantity bound 1–5 is enforced once at the form input boundary. Do not read `am_open_amount_max` to disable choices or clamp the calculated value. Required data includes the selected bundle, gift card product, eligible designs and every configured upgrade product for that plush with its catalog-price entry, including while the upgrades switch is off because those prices are displayed. While any required product/price is unavailable, keep valuation/submission unavailable rather than compute a purchasable balance from zero or an embedded option-price fallback. Follow the existing loading/failure notification pattern, showing failure if loading completes without the required data. This boundary is necessary because it controls a monetary payload, not a generic defensive fallback.

### 3. One replaceable shipping provider owns both rates and supported countries

Add a focused shipping-data provider within the gift-card module exposing supported countries and a standard-shipping lookup by plush, quantity and ISO country code. Keep its hard-coded data and lookup behind that one boundary, so a future Magento endpoint changes that provider rather than the form, summary or amount calculator. No current network endpoint or generic shipping estimator is introduced.

The initial complete table, in USD for quantities 1 through 5, is:

| Plush | Destination | 1 | 2 | 3 | 4 | 5 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Budsie | US | 15.95 | 22.90 | 29.85 | 35.80 | 41.75 |
| Budsie | International | 27.95 | 34.90 | 60.90 | 66.85 | 72.80 |
| Selfie | US | 6.95 | 8.95 | 15.95 | 17.95 | 18.95 |
| Selfie | International | 15.95 | 19.92 | 27.95 | 28.95 | 30.90 |

Source: local development Magento's staging-dump `shipping_tablerate` rows for website 1 (`base`), `package_weight`, read on 2026-12-03. US uses country `US`; international uses wildcard country `0`; both use region `0` and zip `*`. Budsie unit weight is 3 lb and Selfie is 1 lb. Magento selects the greatest `condition_value` less than or equal to total weight, not the next greater threshold: four Selfies use the 3.5 lb row (USD 17.95 US / 28.95 international). The table includes the 12 and 15 lb rows needed for four/five Budsies. The same 20 amounts appear in the live interim mockup's `PRODUCTS.*.ship` data at `https://magento.budsies.magento2.st.budsies.com/gift-a-budsie.html`. Do not reuse the existing SEO helper's threshold lookup: it uses the next greater threshold and its table stops at 9 lb.

The supported-country snapshot is the default-scope `carriers/tablerate/specificcountry`, read from local development Magento on 2026-12-03 using its documented config inspection command (149 entries):

```text
AL,DZ,AD,AO,AI,AR,AM,AW,AU,AT,BH,BD,BB,BY,BE,BM,BT,BA,BR,VG,BN,BG,BF,BI,KH,CM,CA,KY,CF,CL,CX,CO,CR,HR,CY,CZ,DK,EG,SV,EE,SZ,FK,FO,FI,FR,GA,GM,GE,DE,GH,GI,GR,GL,GU,GT,GN,HK,HU,IS,IN,ID,IE,IL,IT,JM,JP,JO,KZ,KE,KI,XK,KW,KG,LV,LB,LS,LR,LI,LT,LU,MO,MY,MV,MT,MX,MD,MC,ME,MA,MM,NA,NR,NL,NC,NZ,NI,NE,NG,MK,NO,OM,PK,PY,PE,PH,PL,PT,PR,QA,RO,RU,RW,RE,SM,SA,SN,RS,SG,SK,SI,SB,ZA,KR,ES,LK,SD,SE,CH,ST,TW,TJ,TZ,TH,TG,TO,TN,TM,TV,UM,VI,UG,AE,GB,US,UY,UZ,VU,VA,VN
```

Use the storefront's country labels for those codes. The SEO helper's country list is not the source: it includes entries not in this actual configuration. Only US uses domestic rates; every other supported code uses the international row. The option list prevents unsupported destinations. Virtual upgrades do not affect rates. Leave SEO structured-data behavior unchanged.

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

### 4. Separate constructor and legacy design policies

Store the constructor's per-plush allowed IDs together, initially `[4, 6, 7, 8, 9]` for each. Intersect them with actual `gift_card_images_data` from the loaded gift card product. The first eligible image is the default; preserve a selected ID on plush changes when still eligible. Do not invent a substitute design ID when Magento has not assigned it.

Apply the plain legacy allowlist `[4, 6, 7, 8, 9]` directly in this Budsies theme branch's `GiftCards.vue` Amasty mapping, with no runtime brand check. It is a distinct policy, not an alias of the constructor's configurable lists, because later constructor designs must not leak into `/giftcards/`. Other brand theme branches are not changed; branch ownership already isolates them. Preserve the old non-Amasty fallback.

This small filter (rung 4) is cheaper and safer than changing product assignments in Magento or refactoring every brand's gift card configuration.

### 5. Add a template-data preview without rewriting the legacy renderer

Extend the indexed image types to describe existing dimensions/elements and optional exported styles. Adapt those records at one typed boundary into a constructor-preview model. Keep the old fixed-layout component working for `/giftcards/`; add a separate indexed-layout renderer instead of silently changing that page's preview.

Render on the template's registered width/height coordinate plane, set the background to that full plane, place fields using `pos_x`, `pos_y`, `width`, `height`, and scale the entire plane uniformly to its available width. Use setup-owned typed element refs if measurement is needed. Match Amasty field-box semantics (including padding, overflow and text alignment), then apply its exported typography/color styles. Do not use the bitmap's natural dimensions as the field grid or hard-code a plush image/text overlay from the mockup.

Map existing element names (`to`, `from`, `balance`, `message`, `code`) and the new coverage element to current reactive values. Render interpolated text; never use buyer-provided HTML. Use an obvious nonredeemable code placeholder. Format the preview balance in USD from the same cents value sent to the cart, matching the emailed card; the rest of the page uses the visitor's currency. Plush-specific artwork and fixed text belong to the supplied background image, not storefront overlays. Asset paths for Amasty images go through existing Magento media/image helpers, not Storyblok rewriting.

At the index adapter, provisionally accept optional `custom_css` from each element, matching Amasty's existing field source. Keep that external property name and the coverage element mapping in the contract adapter, so #37352 can establish the final export shape in one place. Missing styles use readable default typography at the supplied geometry, not the legacy component's geometry. Missing new coverage elements leave the generated sentence visible in the page preview area until the template supports it. Do not fabricate field positions or claim full email parity before #37352 exports styles/coverage.

Reuse the existing Storyblok components for surrounding content so their asset normalization/editor behavior stays authoritative. Any new Storyblok-owned image output introduced by the page must use the module's public asset helpers and origin-preservation regression coverage.

### 6. Keep scheduling and provisional option names at one Amasty contract boundary

Create a focused payload/normalization helper beside the existing gift-card types. Extend `AmGiftCardOptions` with typed optional scheduling and coverage fields. Use the existing Amasty keys `is_date_delivery`, `am_giftcard_date_delivery` and `am_giftcard_date_delivery_timezone`; use the provisional coverage key `am_giftcard_covers` through one exported constant only. The coverage template-element name and optional CSS-export key are similarly adapter-owned, not spread across components.

Store delivery intent internally as Send Now or a calendar date plus Magento zone ID. For Christmas Morning serialize December 25 of the current season as `12/25/YYYY` for Budsies `en_US`, with scheduling enabled and the chosen zone. Do not convert the request into UTC, append a chosen hour or implement a timer. For Send Now build clean options with date, zone and active scheduling removed, even after toggling from a scheduled selection. Keep the remembered zone in local UI state only.

Ship a static select dataset generated from Magento's `Magento\Config\Model\Config\Source\Locale\Timezone::toOptionArray()` rather than browser `Intl.supportedValuesOf('timeZone')`. That source excludes Magento's four explicitly ignored zones; the options must use the source's accepted values, not the mockup's abbreviations. This is a one-time public configuration snapshot, not a new endpoint. Normalize a browser zone by exact accepted-ID match, otherwise by equivalent `Intl.DateTimeFormat` canonicalization of accepted IDs (cover the known Calcutta/Kolkata alias), and fall back to America/New_York if no usable match is available. Perform browser detection once after mount; country and later step changes never reset it.

Generate the coverage sentence in a pure localized helper from quantity words one–five, singular/plural plush name, enabled catalog upgrade labels and the single coverage-country phrase map defined beside the shipping countries above. One computed sentence supplies summary, preview and payload; no second formatting path is allowed. Other quantity-dependent copy need not implement singular/plural variants. Final coverage wording remains part of #37353.

Validation uses the existing vee-validate v3 patterns for names, recipient email and message length. On valid submission build one virtual card (`qty: 1`, predefined amount `0`, custom USD amount from cents) and dispatch `cart/addItem`. Use existing notification handling and navigate only when the cart accepts the addition; keep the form state on failure. Prevent concurrent submissions with the normal submitting flag. Do not copy the legacy page's catch-and-navigate behavior.

The absent-style fallback and isolated provisional names are required by the known #37352 rollout gap; no protocol probing, version negotiation, retries or general compatibility subsystem is warranted (rungs 2–4 only).

### 7. Normalize gift-card identity at its existing owner

Extend the Amasty branch of `productChecksum.ts` with a small format-agnostic delivery/coverage normalizer; do not redesign cart synchronization. Retain the existing hash fields. Normalize the effective amount to two-decimal USD precision before canonical number-string conversion, so `468.9`, `"468.90"` and `"468.9000"` hash identically. Removing insignificant trailing zeros retains the existing whole-dollar representation (`"100"`, not `"100.00"`). Add the scheduled marker/zone and nonempty coverage only when present, preserving the former hash shape for legacy cards without those fields.

A card is scheduled when its delivery-date field is nonempty, regardless of the string's format, or its scheduling flag is enabled (`true`, `1` or `"1"`; `0`/`"0"` are disabled). For scheduled cards hash only the scheduled marker and accepted zone ID, never the date value. Without a nonempty date or enabled flag, omit schedule identity fields and ignore an unused zone. Optional missing/empty coverage is equivalent to absent coverage; compare nonempty coverage exactly. No date parsing, date conversion, dayjs plugins or timezone arithmetic is needed for identity.

Tests exercise initial local options and returned options through checksum/equality and the first-sync reconciliation entry points, including a returned nonempty date string with no scheduling flag. A returned scheduled card with matching zone, coverage and existing identity fields must remain one line regardless of date formatting or trailing zeros in the amount. Date serialization for the outgoing payload remains as described in Decision 6; interpreting Magento's returned date is not a storefront identity responsibility.

## Risks / Trade-offs

- [Backend rollout incomplete] → The frontend can load, calculate, preview existing elements and build typed payloads now. Missing optional index fields do not crash; unsupported REST options remain visible failures, not silently degraded purchases. Actual schedule, buyer-copy timing and emailed coverage/style parity require #37352.
- [Shipping snapshot can drift] → Keep the complete Table Rates snapshot and exact country list in one provider with source/date documented. Replacing the provider with an endpoint is a later change.
- [Indexed styles/template content change] → The adapter isolates external names; geometry comes from catalog data. Do not support guessed alternative schemas. Full parity depends on assigned templates containing the new field.
- [Five plushies exceed old USD 1,000 maximum] → The page intentionally does not enforce that limit; Magento must raise it before release. A backend rejection is shown normally rather than reducing value.
- [Seasonal identity scope] → The date is intentionally excluded from identity because this page only sends December 25 of the current season and the legacy page sends no date. Adding other scheduled dates later requires extending identity at that time.
- [Returned time-zone identity] → Stable scheduled identity assumes Magento returns the same accepted time-zone ID as sent. Confirm that contract with #37352; no speculative alias conversion of REST responses is added.
- [Long text and mobile preview] → Preserve the template's own field boxes/styles and scale the full grid; inspect a 240-character message at desktop/mobile sizes. Do not introduce the mockup's unrelated auto-fit typography algorithm.
- [Snapshot timezone maintenance] → Generate accepted options from Magento and test alias normalization. No timezone-detection service or country-to-zone database is needed.
- [Seasonal behavior] → No post-December-25 fallback, next-season campaign logic or persistence is added. A later seasonal decision is separate scope.

## Migration Plan

1. Implement app helpers/types/cart identity and companion theme page/tests together; no database migration is needed for this storefront change.
2. Coordinate #37352 configuration: assigned designs, all accepted delivery zones, enabled delivery field, raised custom-amount maximum, coverage REST/template support and indexed CSS. Reindex the affected catalog using the normal release process. The page remains unlinked in navigation.
3. Give content authors the top/bottom story slugs above. Their publishing is separate from code delivery.
4. Once #37352 is available, update the isolated provisional mappings if necessary and verify real REST date/zone/coverage round trips and template/email parity. This is integration confirmation, not permission to change backend code here.
5. Rollback is removal/reversion of this feature's app/theme release through the normal release process; existing `/giftcards/` and its design allowlist do not depend on the new page. This design does not perform deployment or rollback operations.
