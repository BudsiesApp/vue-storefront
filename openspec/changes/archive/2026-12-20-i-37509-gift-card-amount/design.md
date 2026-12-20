# Design

## Context

The two `vsf-capybara` branches have different product models. The primary `petsies-theme` initializes `productId` to the first of eight variants, Forevers 10″. The Budsies constructor used `plush = 'budsie'`. Both treated an empty `amountChoice` as a product gift. The amount selector follows the optional memorial question on Petsies and comes first on Budsies.

## Goals / Non-Goals

Keep selection and value in the existing page state across both steps. Preserve each brand's rate prefetch, pricing helpers, custom validation, cart payload and button labels. The shared app needs only the `gift-card-constructor` specification update. Implement the behavior in the primary Petsies theme and keep the Budsies adaptation on its own branch. Verify both themes with the shared app before release.

## Decisions

**Represent an empty choice directly.** Start `productId` on Petsies and `plush` on Budsies with the empty string in `useConstructor` and `GiftSelection`. Choosing a preset or Other amount clears the active product; choosing a product clears `amountChoice`. Keep quantity, destination and upgrade preferences in their existing refs. Back and Edit only change `step`.

**Keep Petsies options independent.** Let `petsiesProductById` return `undefined` for the empty choice. Only use a selected variant for its item, rates key, eligible upgrades, recap and builder choices. Keep prefetching base rates for all eight variants; only an active Weighted Plush selection requests combined rates. Keep `memorialAnswer` separate from product and amount selection. It can reorder designs and affect eligible upgrades without selecting a gift, and keeps its value across both steps.

**Use the current amount to decide whether to advance.** Require the catalog item only for a selected product. Derive its rates, valuation, configuration controls, summary rows and coverage copy only when that product is active. The empty selection keeps the first design, the general amount explanation and the existing unknown-value placeholders. It is a normal page state, so it shows the summary and Next without a product loading error. Keep `amount` undefined until the existing validation or valuation produces a value. Require catalog readiness and a defined `amount` in `canContinue`, so prefetched rates alone cannot open personalization.

**Keep both Next buttons enabled.** Storefront UI applies `pointer-events: none` to `SfButton` when `aria-disabled` is true. Remove the regular Next button's `aria-disabled` binding, the `ConstructorSummary` `ready` prop and its binding in `GiftCardConstructor.vue`. Leave the `ConstructorFields` readiness binding in place for submission. Both buttons must reach `next()`, where `canContinue` controls the transition to personalization.

**Scroll from the shared Next handler.** Extend `ConstructorSelection`'s typed `scrollToAmount` handle with an always-mounted ref on the amount button group. For invalid Other amount, mark the field touched and scroll to its existing label and error. Otherwise scroll to the group when the value is missing, including failed or unavailable product calculations. If a valid amount exists but the card or design is unavailable, keep the catalog error as the target. Reuse the existing smooth, centered scroll and leave the successful transition and recipient focus intact.

## Risks / Trade-offs

- Scrolling to the amount choices on either storefront lets buyers choose a fixed amount immediately when rates fail. Keep the specific failure message in the summary.
- Page tests that assume a ready Forevers 10″ or Budsie would stop exercising their intended paths. Select a product explicitly in those tests and keep fresh-page fixtures empty so they expose accidental defaults.
