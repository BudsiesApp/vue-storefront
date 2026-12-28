# Design

## Context

See [proposal.md](proposal.md) for the motivation and [the spec](specs/cart-item-edit-selections/spec.md) for the behavior.

The catalog exports disabled customizations and values with `isEnabled: false`. `useAvailableCustomizations()` already computes what is available from `isEnabled` and the availability rules, and its `removeUnavailableOptionValues()` already removes the rest from the form state. Disabled selections still get through for these reasons:

- The removal runs only when the list of available options changes. `useCustomizationState()` fills the state from the cart item on mount. If that does not make another option available or unavailable, the removal never runs.
- `ignoreAvailableOptionsCheckFor` contains `CHECKBOX`, so a disabled checkbox value is never removed. The other widgets in the list hold text or files and have no value IDs to check.
- One pass can leave a selection that depended on a value removed later in the same pass.
- On the cart page, `useCartItemRemovableOptions()` runs the removal on "Remove" and records everything removed as related to that upgrade. "Restore" puts all of it back, including disabled values.
- `useCustomizationsPrice()` adds the lowest price of every required customization without a selection, even when the customization is disabled. Only the image gallery form uses it.

`useCustomizationsBundleOptions()` derives bundle options from the same state and finds only available values. States and bundle options therefore disagree only while a disabled selection is still in the state.

The alteration loaders pass a product to the form as soon as it is in the product dictionary. The cart puts the alteration product there, so on Order History it is often present before the Rush data. `updateProductProductionTimeCustomizationData()` then finds no Rush options and removes Production Time from the stored product, and the cart item's Rush selection is lost. The other edit forms render, or load their product, only after both requests finish.

## Goals / Non-Goals

**Goals:** Reuse the existing removal, run it at the right moments, and leave everything after it to the existing form logic.

**Non-Goals:** Default, validation or message logic for removed selections. Changes to cart synchronization, the update payload or `useCustomizationsBundleOptions()`. Removing disabled selections from items the customer does not edit.

## Decisions

### 1. Remove `CHECKBOX` from `ignoreAvailableOptionsCheckFor`

Checkbox customizations store option value IDs, like the list widgets, so the same check applies. A checkbox customization with no available value also stops being available, instead of rendering a checkbox that cannot be selected.

`SEARCH_FIELD` stays in the list: it stores the typed name and accepts any text.

### 2. Run the existing removal once the cart item is in the form

`useAvailableCustomizations()` also returns `removeAllUnavailableOptionValues()`, which repeats `removeUnavailableOptionValues()` until a pass removes nothing. Every pass that continues the loop has removed something, so it ends.

A new composable, `useExistingCartItemCleanup(existingCartItem, customizations, removeAllUnavailableOptionValues)`, calls it in `onMounted`, only when there is an existing cart item and `customizations` is not empty. Each of the five forms calls it after `useCustomizationState()`, so its hook runs after the state is filled. It gets the same customization list as `useAvailableCustomizations()`.

The form must show the cart item's own product, or the removal judges the item against another one and drops everything. The Forevers "Customize Later" page serves three products and always selected the first. It now selects the cart item's product, also when the cart loads after the page, and renders the form only for that product. It remounts the form when the item arrives, because the form reads it only on mount.

When the product arrives after mount (creation wizard, Order History), `customizations` is empty on mount and the composable does nothing. The existing watcher runs the removal when the product's options appear, and again for selections that depended on them.

Cost: rung 2, plus a few lines of own code (rung 4).

Alternatives rejected:

- Watching the selections in `useAvailableCustomizations()`: it would clear the creation wizard's state while its product is still loading, and would change new-item and order forms.
- Filtering the payload in `useAddToCart()`: the form would still show and price the disabled selection, and the required-field check would pass.

### 3. Cart page: no automatic removal, and a removal after "Restore"

`useAvailableCustomizations()` gets an optional last parameter that turns off its watcher. It is on by default, and only `useCartItemRemovableOptions()` turns it off. Today the watcher can drop a disabled upgrade from the local state as soon as the cart opens, so the page shows it as removed while the customer still pays for it. "Remove" already runs the removal itself, following dependent selections.

Some upgrades of an alteration product depend on the original order item. "Toe Beans" of the Forevers alterations is available only for the Medium and Large sizes of the ordered plush. The alteration form passes the order item's values as `extraSelectedOptionValueIds`, but the cart item does not have them, so on the cart page the removal would drop an enabled "Toe Beans". `useCartItemRemovableOptions()` therefore passes, through the same parameter, the IDs from every availability rule in which no ID belongs to the cart item's own customizations. A rule that also names an own value, such as that of "Toe Beans Color", still depends on the own selection.

`restoreOption()` calls `removeAllUnavailableOptionValues()` after `restoreRelatedOptions()` and before the update. The rollback of a failed "Remove" also uses `restoreRelatedOptions()` and must not run the removal, because the server item still has those selections.

`removableOptions` omits a removed value that is not in `availableOptionValues`, so no "Restore" button is rendered for it. A value that has not been removed keeps its "Remove" button while its customization is available. As today, there is no button when the whole customization or its only value is disabled; "Edit" removes such a selection.

### 4. Alteration loaders return the product only after loading finishes

`useAlterationProductsLoader()` and `useOrderItemAlterationProductLoader()` return no product until their first load, including the Rush request, has finished. A flag set in the existing `finally` blocks is enough. The form already handles a missing product and hides itself.

The flag is also set when a request fails. `OrderItemCustomize.vue` waits for this product, so waiting for a success would block that page.

Alternative rejected: only stopping `updateProductProductionTimeCustomizationData()` from changing the stored product. Production Time would come back when the Rush data arrives, but the form would already have dropped the Rush selection.

### 5. Skip disabled customizations in the form's price

`useCustomizationsPrice()` ignores a customization with `isEnabled: false`.

Alternative rejected: passing it only the available customizations. All values of the required pajamas "Variant" depend on another selection, so a new item would lose its starting price until that selection is made.

## Risks / Trade-offs

- [The cleanup removes a valid selection] → It uses the same availability rules as the form for a new item; decision 3 covers the rules the cart page cannot check. The planned rules were replayed over 436 cart and recent order items in a local copy of the store data. 435 were unchanged; the other one has a design that no longer exists in the catalog. The replay did not cover Rush availability, which comes from a separate request; decision 4 and the tests cover it.
- [Decision 1 also affects new items and forms for placed orders] → Accepted: a disabled checkbox value is dropped there as other disabled values already are. A mode switch only for checkboxes would cost more than it protects.
- [Disabling "Send Later Upload Method", or its "No" value, also removes an uploaded image that is available only with "No"] → Accepted: the form no longer offers the image field, as for a new item.
- [A Specialty Commission or a Budsie cannot be edited in `petsies-theme`: only the Budsies themes have their creation pages] → They use the same shared vertical steps and image gallery forms, which this change fixes. The Budsies themes have no other form that edits a cart item, so merging `petsies-theme` is enough there.
- [The Rush request fails on Order History] → Accepted: the form appears without Production Time, as today, and an update drops the Rush upgrade.
- [The storefront's catalog data is older than Magento's] → Accepted: a value disabled moments ago is removed only after the catalog data is refreshed.
- [The cart page does not check rules that depend only on the original order] → Accepted: the alteration form checked them when the upgrade was added. In the local catalog, only "Toe Beans" of the two Forevers alterations has such a rule.
- [The cart page can clear a disabled value of a required customization] → Accepted: the cart page has no field to choose another one.

## Migration Plan

Release the app and theme changes together: the theme uses the new export. No data migration. Reverting both restores the previous behavior.
