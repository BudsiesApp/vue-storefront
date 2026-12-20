# Design

## Context

The Budsies theme's `useConstructor` initializes `plush` to `budsie`. An empty `amountChoice` therefore implies a product everywhere from the quantity controls to the rates lookup. `GiftCardConstructor.vue` already routes both Next buttons through `next()`, but its only amount scroll target lives inside the conditional Other amount field.

## Goals / Non-Goals

Keep selection and value in the existing page state across both steps. Preserve the current rate prefetch, pricing helpers, custom validation, cart payload and button labels. The shared app needs only the `gift-card-constructor` specification update; runtime changes belong to the Budsies theme.

## Decisions

**Represent an empty choice directly.** Allow `plush` to start unset in `useConstructor` and `GiftSelection`. Choosing a preset or Other amount clears the active product; choosing a product already clears `amountChoice`. This removes the assumption that an empty amount choice implies Budsie without adding a separate interaction flag. Keep quantity, destination and upgrade preferences in their existing refs. Back and Edit only change `step`.

**Use the current amount to decide whether to advance.** Require the catalog item only for a selected product. Derive its rates, valuation, configuration controls, summary rows and coverage copy only when that product is active. The empty selection keeps the first design, the general amount explanation and the existing unknown-value placeholders. It is a normal page state, so it shows the summary and Next without a product loading error. Keep `amount` undefined until the existing validation or valuation produces a value. Require catalog readiness and a defined `amount` in `canContinue`, so prefetched rates alone cannot open personalization.

**Keep both Next buttons enabled.** Storefront UI applies `pointer-events: none` to `SfButton` when `aria-disabled` is true. Remove the regular Next button's `aria-disabled` binding, the `ConstructorSummary` `ready` prop and its binding in `GiftCardConstructor.vue`. Leave the `ConstructorFields` readiness binding in place for submission. Both buttons must reach `next()`, where `canContinue` controls the transition to personalization.

**Scroll from the shared Next handler.** Extend `ConstructorSelection`'s typed `scrollToAmount` handle with an always-mounted ref on the amount button group. For invalid Other amount, mark the field touched and scroll to its existing label and error. Otherwise scroll to the group when the value is missing. Reuse the current smooth, centered scroll and leave the successful transition and recipient focus intact.

## Risks / Trade-offs

- Budsies currently scrolls to the summary when rates fail. Sending buyers to the amount choices for every missing product value lets them choose a fixed amount immediately. Keep the specific failure message in the summary and leave Petsies unchanged.
- Page tests that assume a ready Budsie would stop exercising their intended paths. Select a product explicitly in those tests and keep fresh-page fixtures empty so they expose accidental defaults.
