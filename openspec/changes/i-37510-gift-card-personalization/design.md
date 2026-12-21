# Design

## Context

Both `/giftcards/` pages mount `ConstructorPage.vue` from `src/modules/gift-card`. Today the first step owns the amount selector, memorial controls and summary; the second renders another preview, the picker and a single validation group for names, message, email and delivery. `useConstructor` already holds their values for the page lifetime. The [interactive mockup](mockups/gift-card-personalization.html) illustrates the three steps and interactions. Its prices, rates and cart line are examples.

## Goals / Non-Goals

Keep one shared flow and one source of truth for the selected design and USD amount. Preserve the existing catalog, store differences, currency conversion, prefill, date rules, image renderer and cart transport. No new route, persistent draft, dependency, product configuration, backend or email work. The guide explains printing. Leave file generation, PDF attachment settings and email links unchanged. There is no download screen.

## Decisions

### Build on the main Petsies theme

Both brands run the app's `petsies-theme` branch. Implement the step layout, validation, preview, calculator and delivery once in its existing `src/modules/gift-card` components and composables. Keep the Petsies theme as the starting point for common changes in `vsf-capybara`, including the shared cart detail rows. Carry those changes to Budsies with the same markup and behavior. Maintaining a second constructor or styling shared controls through theme-specific overrides would duplicate every subsequent fix.

Each theme's `pages/GiftCardConstructor.vue` selects the existing `ConstructorConfig` from the app's `helpers/petsies-constructor-config.ts` or `helpers/budsies-constructor-config.ts`. Keep product definitions and grouping, copy, `memorialEnabled`, `upgradeMode`, `preferenceFor`, `ratesUpgradeSku`, `recipientCalendarCheck` and `kitSku` there. Reuse the configured individual and grouped upgrade controls. Common steps need no brand checks. Keep translations, inherited colors and fonts, artwork, marketing slots and the seasonal kit content in the theme.

Reuse the existing theme controls and styles. Limit style changes to the new interactions, changed layout or a material usability or accessibility difference. Keep minor differences in colors, typography, spacing and control appearance from the mockup. The card itself continues to use Magento's exported design fonts.

### Keep the draft in the mounted page

Use the existing step ref with three named steps and a local return-to-Delivery flag set only by Edit card from Delivery. Back from Amount reopens Personalize normally; Back or Edit amount from Delivery reopens Amount. Clear the direct return when leaving the edit. Keep the step indicator informational or allow only completed steps to be revisited through the same handlers. Neither a route change nor a new store is needed. Retain the mounted page's SSR boundary, once-only events, theme slots and seasonal promotion in step one.

Split `ConstructorFields` into the existing personal controls and the delivery controls, each with its own vee-validate observer and first-error anchors. Keep `ConstructorDelivery` for timing. Route the regular and fixed actions through the same typed handlers. Personalize validates trimmed names and the card selection, with no email or amount check. Amount uses the existing value readiness and custom bounds. Limit submission to Delivery and keep its pending lock. Reuse the name check if session prefill clears on logout; return to the missing field. If a changed choice invalidates the estimate during a direct edit, require a valid Amount before Delivery. No duplicated validation of hidden email or date inputs.

Replace the Petsies radios in `ConstructorSelection` with a labelled checkbox and associated help text under Choose a design, gated by `memorialEnabled`. Use the [specified wording](specs/gift-card-constructor/spec.md#requirement-optional-memorial-answer-for-every-petsies-gift). Bind the checkbox to the existing page answer: checked maps to `yes`, initial or cleared to `unanswered`. Retain `no` in the shared type and cart identity for older cards. Reuse `pickerDesigns` and the manual design ID so unchecking restores Magento ordering while keeping a manual selection.

Move the existing keepsake preference filter into the page's checkbox update. On uncheck, remove all memorial preferences including hidden variants, keeping regular selections intact. Let the existing eligibility, shortcut, tax and valuation computations update the preview, fixed bar, recap and submitted options, including after a direct edit. Rechecking makes keepsakes available again without selecting them. Keep the answer through preset and custom amounts even though those choices have no upgrade controls.

### Render the same card throughout

Separate the picker from `ConstructorPreviewPanel`. Place `ConstructorPreview` in one responsive preview area outside the step switch. Keep its exported dimensions, fitting, glyph notes, sample code, value placeholder and image sources. Render the visible thumbnails with Personalize and reuse `useDesignImagePreload` for speculative work after load. The companion theme's `gift-card-design-images` spec distinguishes visible requests from speculation. Never wait for preload completion.

Judge the [preview size](specs/gift-card-page-presentation/spec.md#requirement-card-stays-available-for-review) by the visible artwork. Keep it alongside the form on desktop. Follow the storefront's existing transition to stacked content so tablet buyers see the full, compact and full card in step order. Use the template's exported width and height to reserve the correct proportions before the first measurement and when switching designs.

Keep the bottom bar within the constructor. Show it on desktop only during Amount, where buyers scroll through product choices, and on every mobile step. Leave regular actions available and keep the preview, breakdown, errors and actions reachable on short screens. Scrolling into Reviews or FAQ takes the bar out of view.

Open an accessible enlarged view on demand using the existing `SfModal` pattern, the same preview props and a scrollable surface with zoom controls. Scale the rendered design as a unit, retain the same image variant and return focus on close.

### Make shipping and tax one choice

Show presets and Other amount directly without the extra budget subheading. Introduce the visible groups in `ConstructorSelection` with “Pick a product to estimate the total.” Share one translated upgrade explanation across both upgrade modes, using the existing recipient-name interpolation. Keep inactive inputs and preferences in `useConstructor`; only the active choice contributes. Use one initially true inclusion ref. When on, reuse the existing Vuex rate entries, weighted keys, country and optional state, tax rates and rate feedback unchanged.

Both stores use the Petsies separate shipping and tax rows. Remove the redundant combined `shippingDisplay` path and use `shippingCents` and `taxCents` separately in hints and summaries, including zero tax. Supply both label keys on Budsies. Show the breakdown once on Amount without a coverage note below the value. On Delivery use one disclosure for calculated amounts on both screen sizes: the product and quantity summary opens the existing breakdown with upgrade and destination details. Keep the store balance explanation outside the disclosure.

Remove the rounding row from `useConstructorSummary`. When `roundingCents` is positive, show “Rounded up to the nearest $5” once as a note with the estimate on Amount and in the Delivery details. Keep the existing USD calculation and convert the final balance directly. The note explains why the balance exceeds the estimated costs without suggesting a fee.

When off, call `constructorValuation` with the same item, active upgrades and quantity but zero shipping and both tax rates zero, before checking rate availability. This uses the existing cent math and $5 ceiling. Suppress destination inputs, fee rows, stale loading/errors and hints via the same inclusion ref in selection, `useConstructorSummary` and `useConstructorCopy`. Keep country and state for re-enabling. Existing background rate requests can complete; they cannot affect an excluded calculation. The active valuation supplies the preview and payload in USD and the converted summary, bar and recap. Preserve the distinction between an intentional exclusion and unavailable included rates.

### Keep the cart contract

`makeBuilderChoices` requires `shipping_country`. Restored lines with these choices always claim shipping coverage in cart and checkout. Call it only for a product estimate with shipping and tax included. With both excluded, retain the product breakdown locally through Delivery and submit exactly the same options as an Other amount card of that rounded value. Omit `budsies_gift_card_builder_choices` entirely. This keeps the cart, order and gift card email amount-only, with no estimated product, quantity or upgrades recorded. Keep the Petsies answer independent of that decision. Continue using `makeConstructorCardOptions` and one `cart/addItem` for quantity one; preserve the current response handling. `vsf-capybara` renders the [cart labels](specs/gift-card-cart-presentation/spec.md) from saved options.

Default `emailToMe` to true. Use two labelled alternatives and keep the existing separate address refs with only the active provider mounted at the same position. Keep the recipient's schedule in memory. Derive effective scheduling from direct delivery and the selected timing; apply it to visible validation, Christmas cutoff checks and Amasty options alike. For the buyer send only the buyer-entered address as the card destination with immediate timing. Neither comparing addresses nor adding a cart flag is necessary.

### Share one full-size printing guide across all three steps

Use one dialog in the shared constructor. Follow the [mockup](mockups/gift-card-personalization.html) for the single “How to print your card” link on each screen. Place it in the note under the card on Personalize and among the card’s links on Amount. On Delivery, use the existing `emailToMe` choice to show it only below Your email for buyer delivery or only among the card’s links for recipient delivery. Open the same dialog for `/giftcards/#printing` via `useRoute()` after mount. The fragment carries no personal data.

Use the [ticket mockup's guide](https://redmine.gorbunov.studio/attachments/download/8135/37510-gift-card-mockup.html) as the reference for size, wording and section order. Say “high-resolution 4 × 6 PNG” in the introduction and first photo-print step. Magento already generates PNG images, so no JPEG conversion is needed. Use the same translation keys for every entry point. Always include the introduction, home PDF instructions, four photo-print steps, price and pickup tip, nearby searches and online ordering links. Keep Google Maps searches separate from online orders at CVS Photo and Walgreens Photo. External links carry no card data.

The guide needs no feature flag, email detection or alternate wording. #37512 can link to the same guide and supply the files without changing the storefront.

## Risks / Trade-offs

- After submission a calculation excluding shipping and tax is indistinguishable from an equivalent amount-only gift. Review of the estimate ends at Delivery. Calculations including both charges retain their full builder data.
- The current recipient-oriented email also goes to buyers choosing their own address. It delivers the code. Buyer-specific templates, saved destination choice and print links belong to #37512.
- The operator accepted a temporary mismatch for independent release. Production emails link a PNG showing the redeemable code and PDF attachments are off. A buyer who sends today's PNG to a shop exposes the code to anyone who can see it. #37512 supplies the home-print PDF with the code and the 4 × 6 photo-print PNG with a blank code line.

## Migration Plan

Pair the app's `37510-gift-card-personalization` branch off `petsies-theme` with the matching `vsf-capybara` branches suffixed `-petsies` and `-budsies` targeting their respective themes. CI selects companion theme PRs by ticket number; payment stays on `optimuspro`. Leave gitlinks untouched. Release each storefront with its matching theme independently of #37512. To roll back, restore the previous app and theme revisions together. No data migration is needed.
