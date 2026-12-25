# Design

## Context

See [proposal.md](proposal.md) for the motivation and [the capability delta](specs/alteration-form-cart-update/spec.md) for the behavior contract.

The theme contains the shared `components/customization-system/forms/alteration-product-form.vue` and `helpers/use-add-to-cart.ts`. The form's customization state includes selected option IDs. Its Standard enforcement inserts `PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID`, although `filterCustomizationState()` strips that synthetic value before persistence. `useAddToCart()` always updates an existing item; it has no empty-selection removal policy.

`helpers/use-existing-cart-item.ts` already resolves the cart item by the owning plushie ID. `pages/ExtraChargePurchase.vue` demonstrates the supported `cart/removeItem` payload with `removeByParentSku: false`. The action owns client removal, server synchronization and, through the normal merge, totals refresh. It resolves with a diff log even when a server response reports failure; unlike `updateClientAndServerItem`, it does not call `core/modules/cart/helpers/throwServerErrorFromDiffLog.ts` itself.

Order History provides the shared form through `o-my-account-orders-history.vue`. The form emits `added-to-cart` for add/update success, so removal must use a separate feedback path without that event. Existing pricing and production-time specs describe dependency loading and presentation; their preservation clauses apply to those changes, not a prohibition on this separate empty-selection submission fix.

## Goals / Non-Goals

**Goals:** Establish the add/update/remove choice at the shared form's submission boundary, reuse the existing cart owner, and keep removal distinct from add/update success. Include products without a production-time option through the same selection rule, not a special case.

**Non-Goals:** Change generic purchase behavior, cart synchronization internals, API validation, or page routing. Do not introduce page flags, confirmation dialogs, new removal controls, a new cart subsystem, or a broad refactor of this already-large form.

## Decisions

### 1. Derive one operation and read it once at submission

Derive whether an upgrade is selected from the existing reactive `selectedOptionValuesIds`, ignoring only the exported synthetic Standard ID. The composable exposes one `operation` computed of type `AlterationCartOperation | undefined`, where `AlterationCartOperation` is `'save' | 'remove'`: select `'save'` when an effective upgrade is selected, `'remove'` when only an existing matching item remains, and `undefined` otherwise. Derive `canSubmit` from this operation, the form's submitting state and the cart-wide `IS_CART_SYNCING` getter. The getter is needed because each order item has its own form: a removal submitted while another form's synchronization is pending would be skipped by the cart hash check and leave the item in the server cart. A real selected upgrade, including a production-time upgrade, remains a selection regardless of its displayed price.

The form reads `operation.value` once into `pendingOperation` at submission. It returns when that operation is undefined or `canSubmit` is false, validates only for `'save'`, checks `canSubmit` again because a submission or synchronization can start during validation, then calls `submit(pendingOperation)`. The same captured operation selects the feedback path after the await; neither validation nor cart changes trigger a second operation decision. After removal, the reactive existing-item lookup becomes empty, so the button naturally returns to disabled "Add to Cart" until another upgrade is selected. The undefined-operation guard also prevents native form submission from bypassing a disabled empty-add button.

Alternatives rejected: counting unfiltered IDs repeats the defect; checking price incorrectly treats free or discounted selections as empty; checking filtered state array length needlessly depends on array-entry shape instead of the selected option IDs already exposed by the form. Do not modify Standard enforcement, global customization filtering, or bundle-option generation.

### 2. Add a narrow alteration submission composable around existing cart operations

Put the alteration-specific selection/operation orchestration in `helpers/use-alteration-cart-update.ts`, rather than adding unrelated responsibilities to `useAddToCart()` or growing the form's setup logic. It consumes the form's reactive selection and existing-item inputs and exposes `operation`, `canSubmit`, `isSubmitting`, and `submit(pendingOperation): Promise<void>`. `submit` executes the supplied operation without deriving it again or returning an outcome. It reuses the existing add/update helper for `'save'`. Keep notification rendering and event emission at the form boundary.

For `'remove'`, read and capture the matching item; if no item exists, return without a cart request. Otherwise await the removal action and pass its result to the existing `throwServerErrorFromDiffLog` helper:

```ts
const diffLog = await applicationStore.dispatch('cart/removeItem', {
  product: matchingItem,
  removeByParentSku: false
});
throwServerErrorFromDiffLog(diffLog);
```

Do not call the add/update helper for this branch. Removing an item does not require validating a bundle configuration; branch to removal before upgrade validation. Nonempty additions and updates retain `validateAndGoToFirstError()` and their current payload construction and helper behavior.

Include removal in the form's exposed submitting state by combining `isRemoving` with the existing helper's submitting state. Set `isRemoving` around the removal action and diff-log check and release it in `finally`. This preserves disabled controls while removal is pending. After `submit(pendingOperation)` resolves, the form uses the captured operation for feedback rather than the now-changed `existingCartItem` ref. A failed server response recorded in the diff log throws through the same helper used by the update action and reaches the form's existing danger-notification catch; an action rejection propagates there as well. Awaiting the action alone is not evidence of server success, and the diff-log check retains the shared transport limitations recorded below. Do not add retries or cart recovery logic.

Cost: rung 2 for supported cart/helper reuse plus rung 4 for the small form-specific branch. Configuration cannot change the unconditional update path. Extending the generic purchase helper would make an alteration-only policy affect unrelated purchase forms, with greater regression and maintenance cost.

### 3. Make removal success an early-return feedback path

After `submit(pendingOperation)` resolves with captured operation `'remove'`, spawn the translated info notice "Upgrades were removed from the cart" with only the existing OK action, using the existing notification presentation and lifetime. Return before the `added-to-cart` emit and existing addition-success notice. Add the new translation key through `yarn update-i18n-files` to the theme's actual `resource/i18n/en-US.csv`.

Keep the existing event, notice and checkout action for nonempty add/update outcomes. Removal has no routing action or page-specific configuration.

### 4. Cover the public form behavior with focused regressions

`components/customization-system/forms/alteration-product-form.spec.ts` mounts the shared form with the real `useCustomizationState` and real Standard and `OptionType` constants. It uses customization input events, mocks the application services and surrounding UI helpers, and exercises the real alteration cart composable through the form. There is no separate composable spec file.

The ten mounted cases cover: a second form blocked until the first form's removal synchronizes; no save when a synchronization starts during validation; removal after unchecking the only upgrade while Standard remains selected; removal after unchecking both of two upgrades; saving the remaining upgrade after a partial uncheck; removal without a production-time customization; disabled empty add sending no request; re-adding after removal; a resolved 404 removal diff log showing the exact danger message "Your cart is no longer available. Please add your items again." with the option controls enabled again; and nonempty success retaining validation, the add handler, `added-to-cart`, and the checkout action. The removal-success case checks the exact info notice with only OK, no add-success event or router call, and the disabled post-removal "Add to Cart" state. The 404 case checks a single danger notice with no add-success event or router call. These cases do not assert in-flight lock timing or unrelated-item preservation through a simulated cart.

Browser inspection checks the actual button, notification actions and unchanged URL in Order History without creating a separate page-specific implementation.

## Risks / Trade-offs

- [Standard is synthetic but intentionally remains selected] → Ignore it only at this submission decision boundary; leave widget defaulting and payload normalization untouched.
- [Cart removal changes the existing-item ref before the handler resumes] → Capture the operation once in the form and the target in `submit`, rather than infer the feedback path from current reactive state or return an operation outcome.
- [The customization upgrades step inherits the shared form's removal behavior] → Accepted without page-specific implementation, scenarios or browser checks.
- [A failed server response is recorded in the removal diff log after optimistic client deletion] → Run the existing `throwServerErrorFromDiffLog` helper before success feedback, routing a recorded rejection to the form's existing danger notice. Client rollback and retries remain out of scope; the server item may reappear on a later cart pull after a failed removal.
- [Cart-sync transport failures can leave the server item despite removal-success feedback] → When the cart pull during removal sync returns a status other than 200 or 404, `performSync` returns an empty diff log; when `CartService.deleteItem` throws, `mergeServerItems` swallows the exception without recording a failed response. In both cases `throwServerErrorFromDiffLog` passes and the form shows "Upgrades were removed from the cart" while the item remains in the server quote and can return on a later pull. Accepted: this transport behavior is shared by all cart actions, and cart synchronization internals are a non-goal.
- [An alteration item can appear after mount through late cart loading or cross-tab synchronization] → Accepted: customization state is restored only at mount, so the form can show an empty "Update Cart" and submitting it removes that item, consistent with the displayed selection. Add no restoration watcher or guard for this case.
- [No-production-time behavior was not part of the original browser reproduction] → It is covered at no extra implementation cost by the same predicate and existing-item rule, with focused regression coverage rather than a new production-time fallback.

## Migration Plan

No data migration, API change or dependency update is needed. The implementation is confined to the theme's shared form, focused composable, tests and translation entry. Release the compatible theme through the existing storefront release process. Rolling back that theme change restores the prior behavior without data conversion; already-removed cart items remain removed through the existing cart persistence mechanism.
