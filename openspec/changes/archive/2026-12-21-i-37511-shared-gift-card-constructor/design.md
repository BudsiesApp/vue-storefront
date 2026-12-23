# Design

## Context

The two `vsf-capybara` branches each contain `pages/GiftCardConstructor.vue`, `components/gift-card-constructor/` and page tests. A build checks out just one theme. Both use the same app module for catalog adaptation, valuation, rates, card text fitting and Amasty options. The [constructor](../../../specs/gift-card-constructor/spec.md), [preview](../../../specs/gift-card-preview-rendering/spec.md), [page](../../../specs/gift-card-page-presentation/spec.md) and [cart](../../../specs/gift-card-cart-presentation/spec.md) specifications already describe the purchase behavior.

## Goals / Non-Goals

Change the common flow and layout in one place. Exercise the flow against both real configurations in one test run. Preserve production behavior and values at merge, including #37509, except for the [shared Other amount entry rule](specs/gift-card-constructor/spec.md). Limit visual changes to the [shared responsive layout](specs/gift-card-page-presentation/spec.md). Keep gift selection first. The step reorder (#37510), Magento preview style changes (#37498), emoji support (#37485), copy changes and unrelated fixes are separate work. If #37485 lands first, carry its renderer and tests into the extraction; otherwise it can target the shared preview.

## Decisions

### One form and two thin route pages

Start from the Petsies page, `Constructor*` components and composables in `vsf-capybara`. Its preview already handles both card formats and its selection supports individual upgrades. Move the common parts into `src/modules/gift-card` and bring over Budsies' distinct behavior through the configuration below. Sharing only `useConstructor` would leave navigation, validation and the regular and mobile actions duplicated in page templates. The shared root renders both steps and the fixed bar. Keep state in Vue 2.7 composables created once per mounted constructor, above the step switch. Keep catalog and rate data in the existing Vuex stores.

Each theme's lazy `gift-cards` page selects its configuration, delegates route `asyncData` to the shared catalog loader and retains product metadata. Render the theme's hero, How it works, reviews, FAQ and optional promotion through slots. Expose only the data those sections use, such as scheduling availability and production weeks. Keep the existing browser-only page-rendered and product-view events in one place and fire each once. Start rate loading, sender prefill, browser zone detection and seasonal checks after mount. Preserve listener cleanup and the initial server-rendered preview with an unknown amount.

### Share the layout and keep brand settings on the outer page

Use the existing shared component styles as the baseline for both stores. `ConstructorSelection.vue` owns grid gaps, price alignment, group headings and dividers. Within each two-column product grid, let the last card span the row when it has an odd position (`:last-child:nth-child(odd)`). The heading sits outside the grid. This gives Specialty Commission the full row while keeping both Petsies groups in pairs. Keep the single-column mobile layout. Product grouping comes from the catalog configuration; no brand, SKU or spacing switch is needed.

`ConstructorPage.vue` owns the fixed bar, responsive action width and clearance after the marketing sections. Move `has-mobile-sticky-bar` from the Petsies wrapper to the shared page root. Both themes already supply `--mobile-sticky-bar-height` through that hook. Use it for both bar height and bottom padding. Remove the Budsies height declaration and bar overrides.

Each theme sets colors and typography through inherited styles and CSS custom properties on `.gift-card-constructor`. Keep `--gift-card-green` for Budsies marketing and use it for `--gift-card-accent`. Preserve the dark Budsies step title with a page-level color property consumed by the shared heading, defaulting to its existing color on Petsies. Leave fonts, artwork, marketing and the Budsies Creativity Kit slot and its styles in the themes.

Remove the repeated Budsies root selector and all theme selectors reaching inside shared controls, including `::v-deep`. Changing internal markup must require no theme CSS review. A remaining exception needs a specific brand requirement and an explanation of why the outer page and brand settings cannot meet it. None is needed for the current overrides. Keep styles for each theme's own slot content local. Do not introduce per-brand layout settings in CSS or TypeScript.

### Preserve controls and previews

Use `SfButton` for amount choices, Back and the mobile preview link, `SfInput` for Other amount and delivery date, `SfCheckbox` for Email it to me, and `BaseImage` for preview backgrounds and thumbnails. Keep control styles in the shared components and their `_form.scss`. Retain input types, bounds, accessible labels, selected and focus states, error timing and scroll targets. Reserve one line for amount and date errors and let longer messages wrap. Preserve the uncropped preview, selected border and keyboard focus ring.

Use the Petsies `card-charset`, `card-glyphs` and format-aware field styling for both previews and the unsupported-character notes. Budsies' `budsies-3x2-v1` designs retain rotated fields and use only Montserrat faces, which share the same glyph set. The straight fields and extra faces apply to Petsies designs.

Use `design-images` for the picker and preloading on both storefronts. Request thumbnails at 256 px wide with height `round(256 × design.height / design.width)` and display them at the design's aspect ratio. Current 580 × 387 Budsies designs still yield 256 × 171; a 580 × 259 design yields 256 × 114 on either storefront. Remove `thumbnailHeight` and the fixed-height arguments throughout. `BaseImage` and the preload helper continue to use the same thumbnail URL and the same 1x and 2x preview sources.

### Use one Other amount rule

Set `inputmode="numeric"` on the shared `SfInput` in `ConstructorSelection.vue` for both stores, including when Safari renders a text field. Keep the existing type, step and bounds. The keypad is an input hint; validation uses the value the browser delivers. In `use-constructor.ts`, reuse the Petsies check: require nonblank input, convert with `Number`, and accept an integer within the gift card's inclusive minimum and maximum. Thus `50.00` counts as $50. Show the accepted value in the summary before Add to Cart and use the same USD amount for submission.

Remove `nativeNumberPattern`, its format check and the `nativeNumberAmount` configuration option. Reproducing browser-specific number syntax or different acceptance rules by storefront is out of scope. A browser may discard unusual pasted text. If it delivers `0x50`, for example, the shared check accepts $80 when in range and the summary shows that value. No special handling or tests for individual notations are needed.

### Configure the differences at the point of use

Keep two typed, static configurations alongside the module's catalog helpers. Both can then be imported in one Jest run without checking out two themes. Use existing product definitions, translation keys, image paths, product groups, optional sections and summary display choices. Keep translations, branded artwork, font declarations and brand SCSS in the themes.

Both configurations supply `ConstructorProductDefinition` entries to `adaptConstructorProductDefinition`.

- **Petsies:** Use `petsiesConstructorProducts` for the eight variants. Preserve individual preferences across product changes, the full-set switch and the distinction between eligible and selected upgrades. Only active Weighted Plush supplies `weighted_plushies` to the rate request and `shippingRatesKey`. Show shipping and estimated taxes separately.
- **Budsies:** Keep the Budsie, Selfie and Specialty Commission bundle and shipping SKUs in `budsiesConstructorProducts`. The group switch selects the current plush's pair. Commission contributes no upgrades and preserves the preference. Combine shipping and tax for display and retain the positive rounding row. Render the theme's Creativity Kit link and catalog image only in step one during `creativityKitInSeason` (October 25 through December 15, New York time).

Keep the two upgrade controls and selection rules local to their differences. Feed one selected item, ordered active upgrades, shipping SKU and builder SKU into the shared calculation. Reuse base rate prefetch, country and optional US state selection, `constructorValuation` and existing currency formatting. Derive the summary, hints, recap, preview and submission from the same result. Display currency conversion never changes USD preview or cart values.

### Use one memorial setting

`memorialEnabled` controls the optional question, design priority, memorial upgrade eligibility and inclusion of `budsies_gift_card_memorial_answer`. On Petsies start at `unanswered`, independent of the gift choice. Yes puts memorial designs first in stable order and enables eligible keepsakes without selecting them. A manual design pick survives reordering. Switching to No clears even hidden keepsake preferences and retains regular ones. Send `yes`, `no` or `unanswered` on all gift paths. On Budsies omit the question and attribute entirely, keep catalog order and apply no memorial priority or eligibility, even for marked designs.

### Preserve the action and payload boundaries

Start with no product or amount. A preset or Other amount clears the active product; a product clears the amount choice. Preserve inactive preferences. Both enabled Next buttons call one handler. With no value, including pending, failed or unavailable rates, stay on step one and scroll to the amount choices. For invalid Other input, reveal its error and scroll to that field. Keep the catalog alert target for an otherwise valid amount missing card data. On success focus the recipient. Back and Edit only change the step.

Preserve the theme's `gift-card-design-images` ordering: after load, request the first memorial background first on Petsies and start with thumbnails on Budsies. Never wait for preloads to advance.

Use the existing field validation, active email choice, sender prefill and delivery helpers. Preserve the Christmas cutoff for both stores and the additional Petsies recipient-calendar check and error reset on zone change. Keep that difference in the delivery configuration. Both Add to Cart actions share first-error navigation, a pending lock and `cart/addItem`. Use `makeConstructorCardOptions` for one virtual card (quantity one), with the exact custom USD amount. Add `makeBuilderChoices` only for products, with the Petsies variant or Budsies bundle, covered quantity, active upgrade codes and country. Retain rejection feedback and inputs; navigate to cart only on success.

Check the real page-to-cart path once per storefront in development, using a calculated Petsies gift with Yes and a calculated Budsies gift with grouped upgrades. Compare the cart line with the summary and the same selections on the production revision using identical catalog and rate inputs. Inspect the cart data for the memorial answer because the cart does not display it. Stop at the cart.

### Keep the constructor deleted downstream

The Petsies theme changes existing files in `pages/GiftCardConstructor.vue`, `components/gift-card-constructor/` and `pages/gift-card-constructor/`. The only other edit is `openspec/specs/gift-card-design-images/spec.md`, which both selling themes update to preserve each design's proportions. Education, Waggables and Bulk Orders already omit all these files. During normal propagation, resolve any modify/delete conflicts by keeping the downstream deletions, including the spec. Each downstream theme tree stays unchanged.

The app type-checks Vue files even when a route never imports them. Limit direct theme imports in shared controls to the existing quantity control, multiselect and `use-form-validation` available in every theme. Keep constructor-specific styles, marketing and translation files out of shared imports.

CI runs the app's maintained unit tests with each theme. Shared tests and fixtures must run without theme fonts, artwork or translation files. Keep `components/gift-card-constructor/card-text-fit.spec.ts` in Petsies and Budsies. Each suite imports the shared `card-charset`, `card-glyphs` and `card-text-fit` helpers and checks them against its own `assets/fonts/gift-card` files. This keeps the checks tied to the fonts buyers receive without copying metrics or skipping tests when a file is missing. Use Bulk Orders with its own app branch plus the shared change for the representative maintained unit tests, type-check and build without constructor assets.

## Risks / Trade-offs

- **Budsies spacing changes.** Reuse the production screenshots to check brand identity, content and legibility. Compare the two storefronts to each other for shared layout rules. Check long prices, errors and both mobile actions for clipping or overlap. Preserving separate gaps, dividers or button widths would make future layout changes depend on both themes again.
- **A single theme checkout can hide regressions on the other brand.** Consolidate asset-independent Vue Test Utils cases under `src/modules/gift-card/test/unit`, using both configurations and independent catalog/rate fixtures. Keep checks for wiring, shipped fonts, translations and marketing in their themes. Check both rendered brands separately; no new browser suite.

## Migration Plan

Leave the app's recorded `src/themes/petsies-capybara` submodule reference unchanged. For development, CI and release, pair the app branch with the corresponding Petsies or Budsies theme branch. Coordinate the app and theme PRs so the matching revisions ship together. Mismatched revisions are unsupported; omit compatibility exports and tests used only by the old theme pages.

If a rollback is needed, restore the previous app and theme revisions together. No data migration or seasonal release hold is required.
