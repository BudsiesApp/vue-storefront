# Design

## Context

Both `/giftcards/` pages mount `ConstructorPage.vue` from `src/modules/gift-card`. Today the first step owns the amount selector, memorial controls and summary; the second renders another preview, the picker and a single validation group for names, message, email and delivery. `useConstructor` already holds their values for the page lifetime. The [approved mockup](mockups/gift-card-personalization.html) shows the three steps and interactions. Its prices, rates and cart line are examples.

## Goals / Non-Goals

Keep one shared flow and one source of truth for the selected design and USD amount. Preserve the existing catalog, store differences, currency conversion, sender prefill, date rules, image renderer and cart transport. Reuse the storefront's shopper email storage. Magento's companion change extends builder choice storage. No new route, persistent card draft, dependency, product configuration or email template changes. The guide explains printing. Leave file generation, PDF attachment settings and email links unchanged. There is no download screen.

## Decisions

### Build on the main Petsies theme

Both brands run the app's `petsies-theme` branch. Implement the step layout, validation, preview, calculator and delivery once in its existing `src/modules/gift-card` components and composables. Keep the Petsies theme as the starting point for common changes in `vsf-capybara`, including the shared cart detail rows. Carry those changes to Budsies with the same markup and behavior. Maintaining a second constructor or styling shared controls through theme-specific overrides would duplicate every subsequent fix.

Each theme's `pages/GiftCardConstructor.vue` selects the existing `ConstructorConfig` from the app's `helpers/petsies-constructor-config.ts` or `helpers/budsies-constructor-config.ts`. Keep product definitions and grouping, copy, `memorialEnabled`, `upgradeMode`, `preferenceFor`, `ratesUpgradeSku`, `recipientCalendarCheck` and `kitSku` there. Reuse the configured individual and grouped upgrade controls. Common steps need no brand checks. Keep translations, inherited colors and fonts, artwork, marketing slots and the seasonal kit content in the theme.

Reuse the existing theme controls, colors and fonts. Apply the approved spacing, heading sizes and responsive layout in the shared constructor. The card itself continues to use Magento's exported design fonts.

### Keep the draft in the mounted page

Use the existing step ref and one local return-to-Delivery flag. Make completed steps buttons that reuse Back and Edit. From Amount, Personalize acts like Back. From Delivery, Amount acts like Edit amount and Personalize acts like Edit card. Only opening Personalize from Delivery sets the flag. During that edit, the Delivery indicator and the primary action both validate Personalize and return directly using the existing `canContinue` check. Clear the flag on leaving the edit, including through the indicator. Keep the mounted page's SSR boundary and once-only events.

### Keep the Creativity Kit outside the steps

Render the existing `promotion` slot once in `ConstructorPage`, after the entire form and its action bar and before How it works. Remove the step condition from the slot. The Budsies theme already sets `kitAvailable` on mount using `creativityKitInSeason`; that remains the only visibility check. Keep its live image and `/gift-box/` link. Petsies supplies no promotion slot content.

Split `ConstructorFields` into personal and delivery controls, each with its own vee-validate observer and first-error anchors. Keep `ConstructorDelivery` for timing. Personalize validates trimmed names and the card selection. Only Personalize and Delivery scroll to the first error on an invalid attempt. Reuse the name check if session prefill clears on logout. Limit submission to Delivery, validate only active fields and keep the pending lock.

Replace the previous enabled Amount buttons and click-to-scroll behavior with one Next button disabled until `canContinue` is true. While the value is unknown, show “Choose an amount to continue.” beside desktop Next and announce changes politely to screen readers. Keep custom amount feedback at the field on blur and rate feedback in the calculation. A ready value enables Next without advancing automatically.

Replace the Petsies radios in `ConstructorSelection` with a labelled checkbox and associated help text under Choose a design, gated by `memorialEnabled`. Use the [specified wording](specs/gift-card-constructor/spec.md#requirement-optional-memorial-answer-for-every-petsies-gift). Bind the checkbox to the existing page answer: checked maps to `yes`, initial or cleared to `unanswered`. Retain `no` in the shared type and cart identity for older cards. Reuse `pickerDesigns` and the manual design ID so unchecking restores Magento ordering while keeping a manual selection.

Move the existing keepsake preference filter into the page's checkbox update. On uncheck, remove all memorial preferences including hidden variants, keeping regular selections intact. Let the existing eligibility, shortcut, tax and valuation computations update the preview, fixed bar, recap and submitted options, including after a direct edit. Rechecking makes keepsakes available again without selecting them. Keep the answer through preset and custom amounts even though those choices have no upgrade controls.

### Render the same card throughout

Separate the picker from `ConstructorPreviewPanel`. Place `ConstructorPreview` in one responsive preview area outside the step switch. Keep its exported dimensions, fitting, glyph notes, sample code, value placeholder and image sources. Render the visible thumbnails with Personalize and reuse `useDesignImagePreload` for speculative work after load. The companion theme's `gift-card-design-images` spec distinguishes visible requests from speculation. Never wait for preload completion.

Keep the desktop card panel on the left. Only the card and its links stay in view. In the right column, place the Amount breakdown after the form and the Delivery review before its form. Both scroll with the page. At 1366 × 768 the header and Amount bar leave about 500 px for the panel; putting the breakdown under the card would require about 750 px. Below 1024 px stack the preview and form, keeping the full, compact and full card in step order.

Measure the [preview size](specs/gift-card-page-presentation/spec.md#requirement-card-stays-available-for-review) by the visible artwork. Keep the standard card at about 495 × 330 px wherever it fits. Use the exported template proportions from first render and when switching designs. In shorter desktop windows shrink the card proportionally so the panel and links fit below the header and above the Amount bar when present. In very short windows (below about 570 px in the mockup), restore full size and scroll the panel with the page.

Use one primary action per step with the same handler across layouts. On desktop, place it at the end of Personalize and Delivery and in the bottom bar on Amount. On mobile the bottom bar holds the only primary action on every step. Keep the bar within the constructor. Show its top line throughout and its shadow only while floating. Use the end of the constructor to distinguish floating from docked, as in the [mockup](mockups/gift-card-personalization.html). Keep the bar clear of the seasonal kit and marketing sections.

Open an accessible enlarged view on demand using the existing `SfModal` pattern, the same preview props and a scrollable surface with zoom controls. Scale the rendered design as a unit, retain the same image variant and return focus on close. Use the storefront's full-screen modal layout for the enlarged card and guide on phones and tablets. Keep zooming and panning inside the enlarged view.

### Keep related controls together and lists usable

Use the theme's existing spacers for the [shared spacing scale](specs/gift-card-page-presentation/spec.md#requirement-consistent-spacing-across-the-three-steps). Count reserved error space once within each field gap. Group the cost rows together on Amount and in Delivery details. On phones and tablets use the theme's 1.375rem heading size. Keep Personalize centered and put Back beside the title on Amount and Delivery.

Keep two products per row down to 560 px of page width, even when the preview stacks above the form. Below that, show one per row. Use 35% of the product card's inner width for the photo, capped at 7.5rem. Keep the country, US state and time-zone lists clear of their enclosing panels and the action bar. Preserve search and keyboard selection, including for options reached by scrolling.

### Make shipping and tax one choice

Set the Amount title to “Gift card amount” in `useConstructorCopy`. In `ConstructorSelection`, use “Choose an amount” as the visible and accessible label for presets and Other amount. Give “Or pick a product to estimate the total” the same heading level. Share one translated upgrade explanation across both upgrade modes, using the existing recipient-name interpolation. Keep inactive inputs and preferences in `useConstructor`; only the active choice contributes. Use one initially true inclusion ref. When on, reuse the existing Vuex rate entries, weighted keys, country and optional state, tax rates and rate feedback unchanged.

Both stores use the Petsies separate shipping and tax rows. Remove the redundant combined `shippingDisplay` path and use `shippingCents` and `taxCents` separately in hints and summaries, including zero tax. Supply both label keys on Budsies. Show the breakdown once on Amount without a coverage note below the value. On Delivery use one disclosure for calculated amounts on both screen sizes: the product and quantity summary opens the existing breakdown with upgrade and destination details. Keep the store balance explanation outside the disclosure.

Remove the rounding row from `useConstructorSummary`. When `roundingCents` is positive, show “Rounded up to the nearest $5” once as a note with the estimate on Amount and in the Delivery details. Keep the existing USD calculation and convert the final balance directly. The note explains why the balance exceeds the estimated costs without suggesting a fee.

When off, call `constructorValuation` with the same item, active upgrades and quantity but zero shipping and both tax rates zero, before checking rate availability. This uses the existing cent math and $5 ceiling. Suppress destination inputs, fee rows, stale loading/errors and hints via the same inclusion ref in selection, `useConstructorSummary` and `useConstructorCopy`. Keep country and state for re-enabling. Existing background rate requests can complete; they cannot affect an excluded calculation. The active valuation supplies the preview and payload in USD and the converted summary, bar and recap. Preserve the distinction between an intentional exclusion and unavailable included rates.

### Save the active choices on each card

Use the existing `budsies_gift_card_builder_choices` attribute for the [submission contract](specs/gift-card-constructor/spec.md#requirement-one-gift-card-through-existing-cart-flow). Map `emailToMe` directly to `email_to` (`buyer` or `recipient`). For a preset or Other amount, send just that member, even with remembered product inputs. For a calculation, combine it with the result of `makeBuilderChoices(sku, quantity, codes, country)` and `include_shipping_and_tax` from `includeCharges`. Keep that four-argument helper and its four-field product return type intact. Education, BulkOrders and Waggables call it in `m-gift-card-details.spec.ts`, `o-cart-items-table.spec.ts` and `pages/DetailedCart/cart-line-item.spec.ts`. The country can be the retained default when excluded. Included tax can be zero.

Represent delivery-only and product choices separately in `GiftCardBuilderChoices`, allowing the original product shape on reads. Extend `giftCardBuilderChoicesIdentity` in a fixed order for supplied members, preserving explicit `false` and the existing identity for older cards. Reuse the current cart option forwarding, quantity-only updates, independent Petsies answer, `makeConstructorCardOptions` and one `cart/addItem` for quantity one. The VSF API update and pull routes pass through the complete cart item. Magento owns persistence through order conversion.

In `getGiftCardDetails`, derive coverage only from a saved product. Keep `GiftCardCoverage.countryCode: string` and map the saved boolean, when present, to `includeShippingAndTax?: boolean`. Budsies, Petsies and Education omit the separator and shipping phrase only for explicit `false` in [cart and checkout](specs/gift-card-cart-presentation/spec.md). This preserves legacy coverage and lets Education display a restored Budsies cart without a constructor. Keep the role private and upgrade names in cart only. Remove `amountOnlyNote` from the Delivery review; retain the exclusion indication and single balance explanation. These rules supersede the mockup's amount-only note, sample cart and annotations about discarding choices.

Default `emailToMe` to true. Keep “Who should get the gift card email?” unchanged. Use the recipient name in “Email it to {name}”, the recipient email and timing controls and the balance explanation. Keep separate address refs with only the active provider mounted at the same position. Keep the recipient's schedule in memory. Derive effective scheduling from direct delivery and the selected timing; apply it to visible validation, Christmas cutoff checks and Amasty options alike. For buyer delivery use the submitted Your email with immediate timing. The recorded choice never overrides the active address or schedule.

### Remember the shopper email when the cart accepts a card sent to the buyer

In `useConstructor`, read `PERSISTED_CUSTOMER_EMAIL` from `persisted-customer-data` through the existing `useStore()` instance. Match `usePersistedEmail`'s empty-field and sign-in behavior. The page mounts two steps before Delivery, so fill an empty `buyerEmail` on entering Delivery in the browser. Keep the input visible and editable for “Email it to me”. Preserve the two drafts across step and destination changes. Never bind the recipient's `email` to shopper data.

Extend the page's existing session listeners and cleanup. On `user-after-loggedin`, fill `buyerEmail` with the account email even if a guest address was present. On `user-after-logout`, clear an untouched prefill, retaining a typed draft. The shared module already clears the stored email on logout.

Use the destination choice and address submitted to `cart/addItem`. Both destinations share `am_giftcard_recipient_email`, so only `email_to: "buyer"` qualifies. After the call succeeds and the existing cart notification check passes, commit `SET_PERSISTED_CUSTOMER_EMAIL` with that submitted address before navigating to the cart. This keeps edits, failed adds and recipient delivery out of shopper data.

The existing module stores the address and emits `customer_data_changed` when the effective shopper data changes. Google Tag Manager then reports `user_data_changed` with `customerEmail` and the [existing email hashes](../../specs/ecommerce-data-layer/spec.md#requirement-customer-email-hashes). The account email takes precedence while signed in. An unchanged effective email needs no extra event. No direct storage writes, tracking calls or theme changes are needed for this behavior.

### Offer one full-size printing guide where buyers can use it

Use one dialog in the shared constructor. Always show “How to print your card” once in the note under the card on Personalize and among the card’s links on Amount, including during edits. The guide starts by asking buyers to choose Email it to me. On Delivery, show the link only below Your email while `emailToMe` is true. Keep it out of the Delivery preview for both destinations. Open the same dialog for `/giftcards/#printing` via `useRoute()` after mount. The fragment carries no personal data.

Use the [approved guide](mockups/gift-card-personalization.html#guide) with its introduction ending “PNG to print at home or at a photo shop.” Keep “high-resolution 4 × 6 PNG” in the introduction and first photo-print step. Magento already generates PNG images, so no JPEG conversion is needed. Use the same translation keys for every entry point. Always include the introduction, home PDF instructions, four photo-print steps, price and pickup tip, nearby searches and online ordering links. Keep Google Maps searches separate from online orders at CVS Photo and Walgreens Photo. External links carry no card data.

The guide needs no feature flag, email detection or alternate wording. #37512 can link to the same guide and supply the files without changing the storefront.

## Risks / Trade-offs

- BulkOrders and Waggables have separate carts and no gift card constructor. Neither receives these excluded estimates. Their `m-gift-card-details.vue` components keep the existing shipping phrase and require a country string. Leave both themes unchanged when the shared code reaches them. Revisit that phrase if either starts accepting these cards.
- The current recipient-oriented email also goes to buyers choosing their own address. It delivers the code. #37512 will use the saved choice for template selection and supply print links. Older cards without a choice keep the existing recipient email.
- The operator accepted a temporary mismatch for independent release. Production emails link a PNG showing the redeemable code and PDF attachments are off. A buyer who sends today's PNG to a shop exposes the code to anyone who can see it. #37512 supplies the home-print PDF with the code and the 4 × 6 photo-print PNG with a blank code line.

## Migration Plan

Pair the app's `37510-gift-card-personalization` branch off `petsies-theme` with the matching `vsf-capybara` branches suffixed `-petsies`, `-budsies` and `-education`. Education has its own focused PR into `budsies-education-theme`. CI selects companion theme PRs by ticket number; payment stays on `optimuspro`. Leave gitlinks untouched. Release compatible Magento storage first and clean the Magento cache after its deploy (`bin/magento cache:clean`, no `setup:upgrade`): the web API caches interface metadata and drops the new members until then. Release the app and all three themes together after that, independently of #37512. During rollback retain support for reading new cards in Magento and the storefront: older readers assume all choices describe products with shipping. No data migration is needed.
