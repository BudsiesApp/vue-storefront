# Design

## Context

Both `/giftcards/` pages mount `ConstructorPage.vue` from `src/modules/gift-card`. Today the first step owns the amount selector, memorial controls and summary; the second renders another preview, the picker and a single validation group for names, message, email and delivery. `useConstructor` already holds their values for the page lifetime. The [interactive mockup](mockups/gift-card-personalization.html) illustrates the three steps and interactions. Its prices, rates and cart line are examples.

## Goals / Non-Goals

Keep one shared flow and one source of truth for the selected design and USD amount. Preserve the existing catalog, store differences, currency conversion, prefill, date rules, image renderer and cart transport. No new route, persistent draft, dependency, product configuration, backend or email work. The guide explains printing; file generation, downloads and email links stay outside this change.

## Decisions

### Build on the main Petsies theme

Both brands run the app's `petsies-theme` branch. Implement the step layout, validation, preview, calculator and delivery once in its existing `src/modules/gift-card` components and composables. Keep the Petsies theme as the starting point for common changes in `vsf-capybara`, including the shared cart detail rows. Carry those changes to Budsies with the same markup and behavior. Maintaining a second constructor or styling shared controls through theme-specific overrides would duplicate every subsequent fix.

Each theme's `pages/GiftCardConstructor.vue` selects the existing `ConstructorConfig` from the app's `helpers/petsies-constructor-config.ts` or `helpers/budsies-constructor-config.ts`. Keep product definitions and grouping, copy, `memorialEnabled`, `upgradeMode`, `preferenceFor`, `ratesUpgradeSku`, `recipientCalendarCheck` and `kitSku` there. Reuse the configured individual and grouped upgrade controls. Common steps need no brand checks. Keep translations, inherited colors and fonts, artwork, marketing slots and the seasonal kit content in the theme.

Start with the existing `_form.scss`, controls, layout rules and theme CSS properties. Limit style changes to the new interactions, changed layout or a material usability or accessibility difference. Keep minor differences in colors, typography, spacing and control appearance from the mockup. The card itself continues to use Magento's exported design fonts.

### Keep the draft in the mounted page

Use the existing step ref with three named steps and a local return-to-Delivery flag set only by Edit card from Delivery. Back from Amount reopens Personalize normally; Back or Edit amount from Delivery reopens Amount. Clear the direct return when leaving the edit. Keep the step indicator informational or allow only completed steps to be revisited through the same handlers. Neither a route change nor a new store is needed. Retain the mounted page's SSR boundary, once-only events, theme slots and seasonal promotion in step one.

Split `ConstructorFields` into the existing personal controls and the delivery controls, each with its own vee-validate observer and first-error anchors. Keep `ConstructorDelivery` for timing. Route the regular and fixed actions through the same typed handlers. Personalize validates trimmed names and the card selection, with no email or amount check. Amount uses the existing value readiness and custom bounds. Limit submission to Delivery and keep its pending lock. Reuse the name check if session prefill clears on logout; return to the missing field. If a changed choice invalidates the estimate during a direct edit, require a valid Amount before Delivery. No duplicated validation of hidden email or date inputs.

Replace the Petsies radios in `ConstructorSelection` with a labelled checkbox and associated help text under Choose a design, gated by `memorialEnabled`. Use the [specified wording](specs/gift-card-constructor/spec.md#requirement-optional-memorial-answer-for-every-petsies-gift). Bind the checkbox to the existing page answer: checked maps to `yes`, initial or cleared to `unanswered`. Retain `no` in the shared type and cart identity for older cards. Reuse `pickerDesigns` and the manual design ID so unchecking restores Magento ordering while keeping a manual selection.

Move the existing keepsake preference filter into the page's checkbox update. On uncheck, remove all memorial preferences including hidden variants, keeping regular selections intact. Let the existing eligibility, shortcut, tax and valuation computations update the preview, fixed bar, recap and submitted options, including after a direct edit. Rechecking makes keepsakes available again without selecting them. Keep the answer through preset and custom amounts even though those choices have no upgrade controls.

### Render the same card throughout

Separate the picker from `ConstructorPreviewPanel`. Place `ConstructorPreview` in one responsive preview area outside the step switch. Keep its exported dimensions, fitting, glyph notes, sample code, value placeholder and image sources. Render the visible thumbnails with Personalize and reuse `useDesignImagePreload` for speculative work after load. The companion theme's `gift-card-design-images` spec distinguishes visible requests from speculation. Never wait for preload completion.

Size the visible card to the [reference dimensions](specs/gift-card-page-presentation/spec.md#requirement-card-stays-available-for-review). Use a sticky preview in the 46:54 desktop grid, allowing for the column gap and any panel padding. At 780 px and below use full width, 31% and full width in step order. Reserve height from the selected template, including 580 × 387 and 580 × 259 designs. Extend the existing fixed bottom bar to desktop; allow for its height in page padding, sticky panel space and field scrolling. Keep the breakdown and actions reachable on short screens.

Open an accessible enlarged view on demand using the existing `SfModal` pattern, the same preview props and a scrollable surface with zoom controls. Scale the rendered design as a unit, retain the same image variant and return focus on close.

### Make shipping and tax one choice

Show presets and Other amount directly without the extra budget subheading. Introduce the visible groups in `ConstructorSelection` with “Pick a product to estimate the total.” Share one translated upgrade explanation across both upgrade modes, using the existing recipient-name interpolation. Keep inactive inputs and preferences in `useConstructor`; only the active choice contributes. Use one initially true inclusion ref. When on, reuse the existing Vuex rate entries, weighted keys, country and optional state, tax rates and rate feedback unchanged.

Both stores now use the Petsies separate shipping and tax rows. Remove the redundant combined `shippingDisplay` path and use `shippingCents` and `taxCents` separately in hints and summaries, including zero tax. Supply both label keys on Budsies. Move the positive rounding row out of the combined branch so it also works when charges are excluded. Show the breakdown once on Amount without a coverage note below the value. On Delivery use one disclosure for calculated amounts on both screen sizes: the product and quantity summary opens the existing breakdown with upgrade and destination details. Keep the store balance explanation outside the disclosure.

When off, call `constructorValuation` with the same item, active upgrades and quantity but zero shipping and both tax rates zero, before checking rate availability. This uses the existing cent math and $5 ceiling. Suppress destination inputs, fee rows, stale loading/errors and hints via the same inclusion ref in selection, `useConstructorSummary` and `useConstructorCopy`. Keep country and state for re-enabling. Existing background rate requests can complete; they cannot affect an excluded calculation. The active valuation supplies the preview and payload in USD and the converted summary, bar and recap. Preserve the distinction between an intentional exclusion and unavailable included rates.

### Keep the cart contract

`makeBuilderChoices` requires `shipping_country`. Restored lines with these choices always claim shipping coverage in cart and checkout. Call it only for a product estimate with shipping and tax included. With both excluded, retain the product breakdown locally through Delivery and submit exactly the same options as an Other amount card of that rounded value. Omit `budsies_gift_card_builder_choices` entirely. This keeps the cart, order and gift card email amount-only, with no estimated product, quantity or upgrades recorded. Keep the Petsies answer independent of that decision. Continue using `makeConstructorCardOptions` and one `cart/addItem` for quantity one; preserve the current response handling. `vsf-capybara` renders the [cart labels](specs/gift-card-cart-presentation/spec.md) from saved options.

Default `emailToMe` to true. Use two labelled alternatives and keep the existing separate address refs with only the active provider mounted at the same position. Keep the recipient's schedule in memory. Derive effective scheduling from direct delivery and the selected timing; apply it to visible validation, Christmas cutoff checks and Amasty options alike. For the buyer send only the buyer-entered address as the card destination with immediate timing. Neither comparing addresses nor adding a cart flag is necessary.

### Show only supported printing instructions

Magento's Creativity and Petsies recipient templates link to a generated card image. Amasty's `EmailSender` attaches a PDF only when `amgiftcard/email/attach_pdf_gift_card` is enabled and a card image exists. Neither a template's wording nor the existence of generated images establishes that either file is delivered. A card showing the gift code must stay out of photo shops.

Read the optional store setting `giftCardPrinting` via `backend-settings/getSettingByCompositeKey` in the shared page. Use `homePdf: true` for a printable PDF supplied by email and `photoShop: true` for an email link to the code-free shop file. Treat missing values as off. Keep this key independent of `giftCard`, which `GiftCardSettings` omits when scheduling is unavailable. Reuse the current settings response without another request. Today's response has neither flag, so both instructions and entry points start hidden.

Use the existing modal pattern for one translated guide. With any option enabled, open it from Personalize and below Your email for buyer delivery. Use `useRoute()` to honor `/giftcards/#printing` after mount when settings are available, including direct arrival from the email. The fragment opens only available guidance and carries no personal data. Separate the nearby Google Maps search from CVS Photo and Walgreens Photo online orders. Use ordinary external links without passing card data. The buyer confirms local terms, pays the shop and writes in the code after pickup.

## Risks / Trade-offs

- After submission a calculation excluding shipping and tax is indistinguishable from an equivalent amount-only gift. Review of the estimate ends at Delivery. Calculations including both charges retain their full builder data.
- The current recipient-oriented email also goes to buyers choosing their own address. It delivers the code. Buyer-specific templates, saved destination choice and print links belong to #37512.
- To activate the guide without another storefront change, #37512 must publish the matching `giftCardPrinting` flags through Magento's existing store settings when the files are delivered, refresh cached settings and link to the store's `/giftcards/#printing`. An absent setting leaves that option hidden even if a file is generated.

## Migration Plan

Pair the app's `37510-gift-card-personalization` branch off `petsies-theme` with the matching `vsf-capybara` branches suffixed `-petsies` and `-budsies` targeting their respective themes. CI selects companion theme PRs by ticket number; payment stays on `optimuspro`. Leave gitlinks untouched. Release each storefront with its matching theme independently of #37512. To roll back, restore the previous app and theme revisions together. No data migration is needed.
