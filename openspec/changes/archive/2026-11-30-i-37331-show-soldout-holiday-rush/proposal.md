# Proposal

## Why

After a location's Holiday Rush cutoff, the Holiday widget currently hides Rush and keeps Christmas wording on Standard. Magento's new per-row Holiday flag lets the storefront show the missed Holiday offer as sold out while continuing to sell regular Rush with ordinary shipping estimates.

## What Changes

- Keep the Holiday widget and delivery-location selector after a cutoff; choose Holiday or regular presentation independently for each returned row.
- Show Standard, sold-out Holiday Rush Delivery, and regular Rush in that order for the post-cutoff contract. Reuse existing regular wording and sold-out styling, not the sketch's annotations or new badge styles.
- Keep the Holiday Rush placeholder display-only, including when it shares the regular Rush SKU. Cart, pricing and saved selections continue using existing Magento option values.
- Show regular Rush as sold out at zero slots; award “Fastest available” only to selectable cards. Hide zero-slot Holiday Rush before its location's cutoff.
- Reconcile missing or sold-out Holiday-mode selections to Standard after readiness, without adding sold-out fallback outside Holiday mode. A saved pre-cutoff Holiday Rush value restores as regular Rush after cutoff when that shared value remains selectable.
- On alteration forms after the owning order's cutoff, offer the returned regular Rush with its regular label, independent of row order. This changes today's no-Rush outcome; existing option eligibility and rendering stay unchanged, including offering otherwise-eligible zero-slot Rush, with no slot-count display or Holiday sold-out placeholder.
- Preserve current presentation when the flag is true or absent, except for the explicit zero-slot hiding and selection fixes above.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `production-time-option-presentation`: Per-row mixed presentation, post-cutoff sold-out Holiday cards, selectable-card reconciliation and regular-Rush preference on destination-owned alteration forms.

## Impact

- App repository: Rush add-on response/model/factory/type guard and `update-product-production-time-customization-data.ts`, with regression tests.
- Theme submodule `src/themes/petsies-capybara` (`vsf-capybara`): production-time timeline widget, focused card projection logic, option-card rendering and tests. Desktop and mobile must work on Budsies and Petsies.
- Consume optional boolean `is_holiday_offer` from existing `rush_upgrade` responses; null `is_holiday_offer` or `slots_left` counts as missing, not a loading failure. No endpoint, Vue Storefront API or dependency changes. The storefront remains compatible with responses predating Magento #37330.
- No Magento implementation, cutoff calculation, cart/checkout or shipment-promise-template changes; no changes to payment or cache submodules, location-line design, timeline design or refund footnote.
