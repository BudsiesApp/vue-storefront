# Proposal

## Why

Petsies buyers can estimate the cost of a plush but cannot include memorial upgrades. A design or an upgrade alone cannot tell staff whether a buyer intended a memorial gift, especially when the buyer chose an amount instead.

## What Changes

- Ask the optional question first, before choosing an amount or product. After Yes, append eligible Memory Pocket and Heartbeat Sound Insert rows to the same list, switched off and freely combinable with regular upgrades.
- On Petsies, show marked designs first after Yes. Both previews follow the first design in the current order until the buyer explicitly picks a design, even if they pick the one already shown.
- Carry a separate per-card answer for calculated, preset and custom amounts through cart writes and reconciliation. Keep the answer out of customer-facing cart and checkout details.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: Extend Petsies upgrade selection and design ordering from #37479, plus the shared image and cart identity contracts.

## Impact

The gift-card module, catalog product option types, shared cart helpers and Petsies theme revision change together. Magento supplies the flag and persists the answer through the existing VSF API. No new shipping request, analytics event or redemption rule is needed.
