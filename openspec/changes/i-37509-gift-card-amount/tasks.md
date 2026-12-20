# Tasks

## 1. Budsies gift selection

- [x] 1.1 Start `useConstructor` and `ConstructorSelection` with no active product or amount. Keep the two choices mutually exclusive and derive `canContinue` from catalog readiness and the current value. Check that loaded rates alone cannot set a balance and a preset still works while rates are pending.
- [x] 1.2 Update the page, summary and copy to show the preview, unknown value and Next before selection. Check that product controls, breakdown, coverage wording and rate errors appear only for a selected product where applicable.
- [x] 1.3 Update `pages/gift-card-constructor` tests that depend on the old default to choose a product explicitly. Cover empty server render, hydration and loaded rates in `ssr.spec.ts` and `selection-amounts.spec.ts`; verify destination defaults after product selection and retain the existing pricing and cart assertions.

## 2. Next and return to step 1

- [x] 2.1 Remove `aria-disabled` from the regular Next button, the `ready` prop from `ConstructorSummary.vue` and its binding in `GiftCardConstructor.vue`. Keep the `canContinue` check in `next()` and the `ConstructorFields` binding. Update `ssr.spec.ts` and `valuation-currency.spec.ts` to assert that regular Next has neither `disabled` nor `aria-disabled` before selection and while rates load.
- [x] 2.2 Update `GiftCardConstructor.vue` and `ConstructorSelection.vue` so either Next button scrolls to the amount group when the current value is missing, or the custom field and error for invalid Other amount. In `selection-amounts.spec.ts`, assert the actual scroll target and active step for an empty selection, a switch to a pending product, failed or unavailable rates and blank or invalid input.
- [x] 2.3 Verify in page tests that Next opens personalization with the current preset, valid custom amount or calculated product value. Check that Back and Edit retain the choice and configuration, and a late rate response cannot replace a chosen amount or advance the step.

## 3. Integration checks

- [x] 3.1 From the UI app container, run `yarn test:unit:maintained gift-card-constructor`, ESLint on changed theme files and `yarn type-check`. Resolve any regressions.
- [ ] 3.2 Inspect the local Budsies `/giftcards/` page in a browser. With no selection, confirm the empty preview value and use a real pointer click on regular Next at desktop width and a tap on fixed Next at mobile width. Verify that step 1 stays open and the amount buttons come into view. Check that invalid Other amount reveals the field and error clear of the fixed bar and that returning from personalization preserves a valid choice.
