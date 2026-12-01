# Design

## Context

See [proposal.md](proposal.md) for the motivation and [the capability delta](specs/alteration-form-cart-update/spec.md) for the behavior contract.

The checked-out theme contains the shared `components/customization-system/forms/alteration-product-form.vue` and `helpers/use-add-to-cart.ts`. The form determines submission availability from all selected option IDs. Its Standard enforcement inserts `PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID`, although `filterCustomizationState()` strips that synthetic value before persistence. `useAddToCart()` always updates an existing item; it has no empty-selection removal policy.

`helpers/use-existing-cart-item.ts` already resolves the cart item by the owning plushie ID. `pages/ExtraChargePurchase.vue` demonstrates the supported `cart/removeItem` payload with `removeByParentSku: false`. The action owns client removal, server synchronization and, through the normal merge, totals refresh. It resolves with a diff log even when a server response reports failure; unlike `updateClientAndServerItem`, it does not call `core/modules/cart/helpers/throwServerErrorFromDiffLog.ts` itself.

Order History provides the shared form through `o-my-account-orders-history.vue`. The form emits `added-to-cart` for add/update success, so removal must use a separate outcome without that event. Existing pricing and production-time specs describe dependency loading and presentation; their preservation clauses apply to those changes, not a prohibition on this separate empty-selection submission fix.

## Goals / Non-Goals

**Goals:** Establish the add/update/remove choice at the shared form's submission boundary, reuse the existing cart owner, and keep removal distinct from add/update success. Include products without a production-time option through the same selection rule, not a special case.

**Non-Goals:** Change generic purchase behavior, cart synchronization internals, API validation, or page routing. Do not introduce page flags, confirmation dialogs, new removal controls, a new cart subsystem, or a broad refactor of this already-large form.

## Decisions

### 1. Use one effective-upgrade predicate

Derive whether an upgrade is selected from the existing reactive `selectedOptionValuesIds`, ignoring only the exported synthetic Standard ID. Reuse this predicate for both submission availability and operation choice. A real selected upgrade, including a production-time upgrade, remains a selection regardless of its displayed price.

Submission availability becomes "existing matching item OR effective upgrade selected", with the existing in-progress disabling. The submit handler must also enforce that condition so native form submission cannot bypass a disabled empty-add button. After removal, the reactive existing-item lookup becomes empty, so the button naturally returns to disabled "Add to Cart" until another upgrade is selected.

Alternatives rejected: counting unfiltered IDs repeats the defect; checking price incorrectly treats free or discounted selections as empty; checking filtered state array length needlessly depends on array-entry shape instead of the selected option IDs already exposed by the form. Do not modify Standard enforcement, global customization filtering, or bundle-option generation.

### 2. Add a narrow alteration submission composable around existing cart operations

Put the alteration-specific selection/operation orchestration in a focused theme composable, such as `helpers/use-alteration-cart-update.ts`, rather than adding unrelated responsibilities to `useAddToCart()` or growing the form's setup logic. It consumes the form's reactive selection and existing-item inputs and reuses the existing add/update helper for nonempty submissions. Keep notification rendering and event emission at the form boundary.

For an existing item with no effective upgrade, capture that matching item, await the removal action, and pass its result to the existing `throwServerErrorFromDiffLog` helper before returning a successful removal outcome:

```ts
const diffLog = await applicationStore.dispatch('cart/removeItem', {
  product: matchingItem,
  removeByParentSku: false
});
throwServerErrorFromDiffLog(diffLog);
```

Do not call the add/update helper for this branch. Removing an item does not require validating a bundle configuration; branch to removal before upgrade validation. Nonempty additions and updates retain `validateAndGoToFirstError()` and their current payload construction and helper behavior.

Include removal in the form's exposed submitting state, using a local lock released in `finally` and the existing helper's submitting state as appropriate. This preserves disabled controls and avoids overlapping user submissions while removal is pending. Return an explicit operation outcome to the form only after the diff-log check succeeds, so feedback is based on the operation performed, not on the now-changed `existingCartItem` ref. A failed server response throws through the same helper used by the update action and reaches the form's existing danger-notification catch; an action rejection propagates there as well. Awaiting the action alone is not evidence of success. Do not add retries or cart recovery logic.

Cost: rung 2 for supported cart/helper reuse plus rung 4 for the small form-specific branch. Configuration cannot change the unconditional update path. Extending the generic purchase helper would make an alteration-only policy affect unrelated purchase forms, with greater regression and maintenance cost.

### 3. Make removal success an early-return feedback path

On a removal outcome, spawn the translated info notice "Upgrades were removed from the cart" with only the existing OK action, using the existing notification presentation and lifetime. Return before the `added-to-cart` emit and existing addition-success notice. Add the new translation key through `yarn update-i18n-files` to the theme's actual `resource/i18n/en-US.csv`.

Keep the existing event, notice and checkout action for nonempty add/update outcomes. Removal has no routing action or page-specific configuration.

### 4. Cover the public form behavior with focused regressions

Use the maintained Jest/Vue Test Utils patterns demonstrated by `order-item-photo-upload-form.spec.ts`, including explicit application-service injection and realistic customization input events. Cover only-upgrade and all-of-several removal; Standard-only and no-production-time states; empty-add disabling and direct-submit no-op; post-removal button state/re-add; partial update preservation; removal notice/actions and absence of `added-to-cart`; and continued nonempty success signaling. Include an unrelated matching-SKU item for another plushie to prove removal targets the existing plushie item rather than a whole product family. A resolved removal diff log containing a failed server response (for example 404) must reach the danger notification without a success notice/event or navigation, and release the pending lock; rejecting the dispatch alone does not cover this contract.

Composable tests can exercise selection and operation routing without loading the complete customization UI. Mounted shared-form tests must establish the notification/event behavior and absence of router calls; predicate-only tests cannot prove those outcomes. Browser inspection during implementation checks the actual button, notification actions and unchanged URL in Order History without creating a separate page-specific implementation.

## Risks / Trade-offs

- [Standard is synthetic but intentionally remains selected] → Ignore it only at this submission decision boundary; leave widget defaulting and payload normalization untouched.
- [Cart removal changes the existing-item ref before the handler resumes] → Capture the target and return an explicit removal outcome, rather than infer success type from current reactive state.
- [The customization upgrades step inherits the shared form's removal behavior] → Accepted without page-specific implementation, scenarios or browser checks.
- [A failed server removal resolves with a diff log after optimistic client deletion] → Run the existing `throwServerErrorFromDiffLog` helper before success feedback, routing a rejection to the form's existing danger notice. Client rollback and retries remain out of scope; the server item may reappear on a later cart pull after a failed removal.
- [An alteration item can appear after mount through late cart loading or cross-tab synchronization] → Accepted: customization state is restored only at mount, so the form can show an empty "Update Cart" and submitting it removes that item, consistent with the displayed selection. Add no restoration watcher or guard for this case.
- [No-production-time behavior was not part of the original browser reproduction] → It is covered at no extra implementation cost by the same predicate and existing-item rule, with focused regression coverage rather than a new production-time fallback.

## Migration Plan

No data migration, API change or dependency update is needed. The implementation is confined to the theme's shared form, focused composable, tests and translation entry. Release the compatible theme through the existing storefront release process. Rolling back that theme change restores the prior behavior without data conversion; already-removed cart items remain removed through the existing cart persistence mechanism.
