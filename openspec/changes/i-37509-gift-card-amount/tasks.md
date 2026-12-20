# Tasks

## 1. Budsies adaptation: gift selection

- [x] 1.1 Start `useConstructor` and `ConstructorSelection` with no active product or amount. Keep the two choices mutually exclusive and derive `canContinue` from catalog readiness and the current value. Check that loaded rates alone cannot set a balance and a preset still works while rates are pending.
- [x] 1.2 Update the page, summary and copy to show the preview, unknown value and Next before selection. Check that product controls, breakdown, coverage wording and rate errors appear only for a selected product where applicable.
- [x] 1.3 Update `pages/gift-card-constructor` tests that depend on the old default to choose a product explicitly. Cover empty server render, hydration and loaded rates in `ssr.spec.ts` and `selection-amounts.spec.ts`; verify destination defaults after product selection and retain the existing pricing and cart assertions.

## 2. Budsies adaptation: Next and return to step 1

- [x] 2.1 Remove `aria-disabled` from the regular Next button, the `ready` prop from `ConstructorSummary.vue` and its binding in `GiftCardConstructor.vue`. Keep the `canContinue` check in `next()` and the `ConstructorFields` binding. Update `ssr.spec.ts` and `valuation-currency.spec.ts` to assert that regular Next has neither `disabled` nor `aria-disabled` before selection and while rates load.
- [x] 2.2 Update `GiftCardConstructor.vue` and `ConstructorSelection.vue` so either Next button scrolls to the amount group when the current value is missing, or the custom field and error for invalid Other amount. In `selection-amounts.spec.ts`, assert the actual scroll target and active step for an empty selection, a switch to a pending product, failed or unavailable rates and blank or invalid input.
- [x] 2.3 Verify in page tests that Next opens personalization with the current preset, valid custom amount or calculated product value. Check that Back and Edit retain the choice and configuration, and a late rate response cannot replace a chosen amount or advance the step.

## 3. Budsies integration checks

- [x] 3.1 From the UI app container, run `yarn test:unit:maintained gift-card-constructor`, ESLint on changed theme files and `yarn type-check`. Resolve any regressions.
- [x] 3.2 Inspect the local Budsies `/giftcards/` page in a browser. With no selection, confirm the empty preview value and use a real pointer click on regular Next at desktop width and a tap on fixed Next at mobile width. Verify that step 1 stays open and the amount buttons come into view. Check that invalid Other amount reveals the field and error clear of the fixed bar and that returning from personalization preserves a valid choice.

## 4. Primary Petsies theme: gift selection

- [ ] 4.1 In `petsies-theme`, start `productId` and `amountChoice` empty and clear one when selecting the other. Only derive product controls, upgrades, rates, summary and builder choices for a selected variant. In `ssr.spec.ts` and `selection-amounts.spec.ts`, verify the empty selection, preview and unknown value through hydration and rate loading. Select products explicitly in tests that relied on Forevers 10″.
- [ ] 4.2 Keep base rate prefetch and weighted estimates independent of an empty choice. In `valuation-currency.spec.ts`, check that selecting a product uses its current estimate, a pending weighted calculation clears the old value and a late result cannot replace a chosen amount. Retain the pricing and cart assertions.
- [ ] 4.3 In `memorial.spec.ts`, verify that answering Yes or No alone leaves the gift unselected and Next on step 1. Check that skipping the question permits a valid gift, the preview follows the existing design ordering and Back and Edit preserve the answer and gift.

## 5. Primary Petsies theme: Next and return to step 1

- [ ] 5.1 Remove the summary Next button's `aria-disabled` and unused `ready` wiring. Keep `canContinue` based on catalog readiness and a defined current amount. Replace disabled-state assertions in `ssr.spec.ts` and `valuation-currency.spec.ts` with checks for an enabled button and blocked advancement while the value is missing.
- [ ] 5.2 Route both Next buttons through `next()` and `ConstructorSelection.scrollToAmount`. In `selection-amounts.spec.ts`, assert step 1 and the actual amount group target for no selection and pending, failed or unavailable calculations, including the missing product data case. Verify that blank or invalid Other amount targets the custom field and displays its error.
- [ ] 5.3 Exercise presets, valid custom amounts and completed product calculations in page tests. Confirm that each opens personalization with the current amount and both return paths preserve the selection and configuration.

## 6. Integration checks before releasing both storefronts

- [ ] 6.1 Run the Petsies constructor tests with `yarn test:unit:maintained gift-card-constructor`, ESLint on changed files and `yarn type-check` in the UI app container. Resolve any regressions.
- [ ] 6.2 Check Petsies `/giftcards/` in a browser at desktop and mobile widths. Verify the empty preview value, the amount selector after a real regular Next click and a fixed Next tap, the visible custom error and preservation of the optional memorial answer and gift after returning. Confirm the corresponding Budsies checks still apply to the release revision.
