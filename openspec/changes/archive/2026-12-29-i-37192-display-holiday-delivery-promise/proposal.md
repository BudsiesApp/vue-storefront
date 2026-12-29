# Proposal

## Why

Order History currently shows an exact estimated shipment date for holiday-linked items instead of their holiday delivery promise. Magento now supplies each item's holiday name, allowing the storefront to present that promise without calculating eligibility itself.

## What Changes

- Replace the whole estimated-shipment-date line with translated `In time for {holidayName}` when the item's own API holiday name is non-empty.
- Preserve the existing shipment-section and estimate visibility rules, actual shipment dates, tracking, and available actions. Nonholiday items keep the existing localized estimate.
- Apply this on every store without a per-brand option: whether a store shows the promise depends only on its holiday-linked items.
- Add the placeholder-based translation to the shared theme; do not hardcode Christmas or translate the API-supplied name.
- Keep a still-unshipped item's otherwise visible promise after the holiday has passed while the API still supplies its name; do not add frontend expiry or missed-promise wording (D9).

## Capabilities

### New Capabilities

- `order-history-holiday-delivery-promise`: Item-specific holiday promise presentation in Order History, on every store, preserving existing shipment behavior.

### Modified Capabilities

None. Existing cart promises, production-time options, photo upload, and reorder requirements remain unchanged.

## Impact

- App: `src/modules/orders-history/types/order-item-extension-attributes.ts`, `components/order-item-extended-info.vue`, `components/order-item-shipment-info.vue`, and focused unit tests in that module.
- Configuration: none.
- Theme submodule (`src/themes/petsies-capybara`, repository `vsf-capybara`): `resource/i18n/en-US.csv`; app and theme changes target the existing `petsies-theme`-based task branches.
- Magento #37191 and the VSF API are read-only dependencies, not changed repositories: both order endpoints already carry the optional `extension_attributes.shipping_holiday_name` unchanged.
- Release: all five production brands (Budsies, Budsies Education, Petsies, Bulk Orders and Waggables) through the routine deployment. End-to-end verification uses the local Petsies storefront. Email templates, eligibility calculation, scheduling, and production verification are out of scope.
