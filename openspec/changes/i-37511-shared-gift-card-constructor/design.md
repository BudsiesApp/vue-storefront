# Design

## Context

The two `vsf-capybara` branches each contain `pages/GiftCardConstructor.vue`, `components/gift-card-constructor/` and page tests. A build checks out just one theme. Both use the same app module for catalog adaptation, valuation, rates, card text fitting and Amasty options. The [constructor](../../specs/gift-card-constructor/spec.md), [preview](../../specs/gift-card-preview-rendering/spec.md), [page](../../specs/gift-card-page-presentation/spec.md) and [cart](../../specs/gift-card-cart-presentation/spec.md) specifications already describe the purchase behavior.

## Goals / Non-Goals

Make a common change, such as adjusting Next validation, in one place and exercise it against both real configurations in one test run. Preserve production behavior at merge, including #37509. Keep gift selection first. The step reorder (#37510), Magento preview style changes (#37498), emoji support (#37485), copy changes and unrelated fixes are separate work. If #37485 lands first, carry its renderer and tests into the extraction; otherwise it can target the shared preview.

## Decisions

### One form and two thin route pages

Move the existing `Constructor*` form components and their composables into `src/modules/gift-card`. Sharing only `useConstructor` would leave navigation, validation and the regular and mobile actions duplicated in page templates. The shared root renders both steps and the fixed bar. Keep state in Vue 2.7 composables created once per mounted constructor, above the step switch. Keep catalog and rate data in the existing Vuex stores. No new store, network layer or step engine is needed.

Each theme's lazy `gift-cards` page selects its configuration, delegates route `asyncData` to the shared catalog loader and retains product metadata. Render the theme's hero, How it works, reviews, FAQ and optional promotion through slots. Expose only the data those sections use, such as scheduling availability and production weeks. Keep the existing browser-only page-rendered and product-view events in one place and fire each once. Start rate loading, sender prefill, browser zone detection and seasonal checks after mount. Preserve listener cleanup and the initial server-rendered preview with an unknown amount.

### Configure the differences at the point of use

Keep two typed, static configurations alongside the module's catalog helpers. Both can then be imported in one Jest run without checking out two themes. Use existing product definitions, translation keys, image paths, product groups, optional sections and summary display choices. Keep translations, branded artwork, font declarations and brand SCSS in the themes. Retain the constructor's root and component classes so theme rules can target the shared controls under the page root. Keep common layout in the shared components. Avoid importing constructor-only theme files from the app; downstream themes lack them.

- **Petsies:** Use `petsiesConstructorProducts` and `adaptPetsiesConstructorProduct` for the eight variants. Preserve individual preferences across product changes, the full-set switch and the distinction between eligible and selected upgrades. Only active Weighted Plush supplies `weighted_plushies` to the rate request and `shippingRatesKey`. Show shipping and estimated taxes separately.
- **Budsies:** Keep the Budsie, Selfie and Specialty Commission bundle and shipping SKUs with `adaptConstructorProduct`. The group switch selects the current plush's pair. Commission contributes no upgrades and preserves the preference. Combine shipping and tax for display and retain the positive rounding row. Render the theme's Creativity Kit link and catalog image only in step one during `creativityKitInSeason` (October 25 through December 15, New York time).

Keep the two upgrade controls and selection rules local to their differences. Feed one selected item, ordered active upgrades, shipping SKU and builder SKU into the shared calculation. Reuse base rate prefetch, country and optional US state selection, `constructorValuation` and existing currency formatting. Derive the summary, hints, recap, preview and submission from the same result. Display currency conversion never changes USD preview or cart values.

### Use one memorial setting

`memorialEnabled` controls the optional question, design priority, memorial upgrade eligibility and inclusion of `budsies_gift_card_memorial_answer`. On Petsies start at `unanswered`, independent of the gift choice. Yes puts memorial designs first in stable order and enables eligible keepsakes without selecting them. A manual design pick survives reordering. Switching to No clears even hidden keepsake preferences and retains regular ones. Send `yes`, `no` or `unanswered` on all gift paths. On Budsies omit the question and attribute entirely, keep catalog order and apply no memorial priority or eligibility, even for marked designs.

### Preserve the action and payload boundaries

Start with no product or amount. A preset or Other amount clears the active product; a product clears the amount choice. Preserve inactive preferences. Both enabled Next buttons call one handler. With no value, including pending, failed or unavailable rates, stay on step one and scroll to the amount choices. For invalid Other input, reveal its error and scroll to that field. Keep the catalog alert target for an otherwise valid amount missing card data. On success focus the recipient. Back and Edit only change the step.

Share the picker, preview and image preloading. Reuse the format-aware preview, existing field fonts, glyph checks, fitting, placeholder behavior and responsive image variants. Preserve the theme's `gift-card-design-images` ordering: after load, request the first memorial background first on Petsies and start with thumbnails on Budsies. Never wait for preloads to advance.

Use the existing field validation, active email choice, sender prefill and delivery helpers. Preserve the Christmas cutoff for both stores and the additional Petsies recipient-calendar check and error reset on zone change. Keep that difference in the delivery configuration. Both Add to Cart actions share first-error navigation, a pending lock and `cart/addItem`. Use `makeConstructorCardOptions` for one virtual card (quantity one), with the exact custom USD amount. Add `makeBuilderChoices` only for products, with the Petsies variant or Budsies bundle, covered quantity, active upgrade codes and country. Retain rejection feedback and inputs; navigate to cart only on success.

## Risks / Trade-offs

- **Theme styles can stop matching moved markup.** Preserve class hooks and move brand rules that used scoped child selectors to page-local selectors or CSS variables. Compare the same selections side by side at mobile and desktop widths. Minor spacing or markup differences are acceptable when buyers see the same page.
- **A single theme checkout can hide regressions on the other brand.** Consolidate existing Vue Test Utils cases under `src/modules/gift-card/test/unit`, using both configurations and independent catalog/rate fixtures. Keep theme integration checks for wiring, translations and marketing. Check both rendered brands separately; no new browser suite.
- **Downstream branches have different legacy code.** Education, Bulk Orders and Waggables have no `GiftCardConstructor` to migrate. Preserve that absence during normal propagation, including Waggables' separate `GiftCards.vue` route and existing cart support everywhere. Keep shared tests independent of brand assets and translation files. Check Education and Waggables with the Petsies app and Bulk Orders with its own app branch; companion PR selection can omit these builds.

## Migration Plan

Pair the app change with both theme changes for builds and release. Keep the shared module usable with the old theme pages until their replacements are included. Roll back to the previous app and theme revisions together if needed. No data migration or seasonal release hold is required.
