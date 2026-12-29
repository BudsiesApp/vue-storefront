# Proposal

## Why

When a customization or one of its values is turned off in Magento after a customer added it to the cart, editing that cart item can save the disabled selection again. The customer then pays for something the form no longer offers, or the saved customization states and bundle options disagree. Magento will start to reject such items (#37554), so edits must stop sending them.

## What Changes

- Opening a cart item in an edit form removes its disabled customizations and values, and any selection that was available only because of them. The rest of the form then works as it does for any item: existing defaults, hidden fields, Production Time and the required-field error are unchanged.
- The Forevers "Customize Later" page opens a cart item with its own product (Dog, Cat or Other) instead of always Dog.
- The price in the image gallery form no longer includes a starting price for a disabled required customization.
- Checkbox customizations, such as "Send Later Upload Method", are no longer exempt from that removal.
- "Remove" and "Restore" of an upgrade on the cart page send only available selections. "Restore" is not offered for a value that is no longer available. Upgrades that depend on the original order, such as "Toe Beans", are kept.
- The cart page shows an unedited item's disabled upgrade as still selected, because the customer still pays for it, instead of sometimes showing it as removed.
- The Order History upgrades form waits for the product and Rush data before it reads the cart item, so a Rush option that is still offered is not lost.

## Capabilities

### New Capabilities

- `cart-item-edit-selections`: which selections of a cart item survive an edit in a form or an upgrade "Remove" or "Restore" on the cart page.

### Modified Capabilities

None. `alteration-form-cart-update` already defines what "Update Cart" does when no upgrade is left, and `production-time-option-presentation` already defines when Standard is selected.

## Impact

- App: `src/modules/customization-system` (availability and price composables, one new composable, exports).
- Theme `vsf-capybara`: the image gallery, vertical steps, creation wizard, phrase pillow and alteration forms, the cart page upgrade helper, the two alteration product loaders, and the Forevers "Customize Later" page and its product helper.
- No API, dependency, data or translation change. `vsf-payment-braintree` is not affected.
