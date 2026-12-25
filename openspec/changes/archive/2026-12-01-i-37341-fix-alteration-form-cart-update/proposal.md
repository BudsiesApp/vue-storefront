# Proposal

## Why

Unchecking every upgrade in the shared "Upgrade Your Plush" form currently leaves an alteration cart item that either cannot be submitted or is submitted as an invalid empty bundle. Customers need the existing "Update Cart" action to remove those unwanted upgrades and their price instead of displaying an error.

## What Changes

- Treat an existing alteration item with no selected upgrades as a removal, excluding synthetic Standard production time from the upgrade-selection check.
- Keep "Update Cart" available for that removal, including products without a production-time option; disable "Add to Cart" when there is neither an existing item nor a selected upgrade.
- Remove only the matching plushie's alteration item through the existing cart action and its totals synchronization; surface a server rejection through the existing error feedback rather than claim successful removal.
- Show only the info notice "Upgrades were removed from the cart" with an OK action after removal. Do not emit the add-success event, offer "Proceed to checkout", or navigate.
- Preserve existing add and nonempty-update behavior in the shared form without page-specific behavior.

## Capabilities

### New Capabilities

- `alteration-form-cart-update`: Empty-selection removal, submission availability, and removal feedback for the shared alteration form.

### Modified Capabilities

None. Existing alteration pricing and production-time presentation requirements remain unchanged; this change adds the missing cart-submission contract.

## Impact

- Theme repository `src/themes/petsies-capybara` (`vsf-capybara`): shared alteration form, focused form submission composable, regression tests, and `resource/i18n/en-US.csv`.
- Reuse `useExistingCartItem`, `useAddToCart`, the Standard option ID constant, `cart/removeItem`, and the existing cart diff-log error helper; no Magento API, cart-page, generic purchase-helper, or dependency changes.
- App repository `vue-storefront`: OpenSpec artifacts only. Payment and other submodules are unaffected.
