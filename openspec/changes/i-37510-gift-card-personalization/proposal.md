# Proposal

## Why

The Budsies and Petsies gift card pages ask buyers to set a budget before they can see their own gift. Let buyers personalize the card first while keeping the amount an explicit decision.

## What Changes

- Replace the two steps at `/giftcards/` with Personalize → Amount → Delivery. Collect both names once, keep the message optional and put the Petsies memorial question with the designs.
- Keep the live card in view and let buyers enlarge it. Remember choices when they edit the card or amount.
- Show products alongside the unselected amount options. Include estimated shipping and tax for the recipient's future order by default, allow excluding both and explain how the store balance works. When excluded, show the estimate through Delivery and use an amount-only card in the cart, order and email.
- Default to **Email it to me** with immediate delivery. Keep separate addresses and the existing scheduling options for direct delivery. Distinguish the person named on the card from the email destination in the cart.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: step order, validation, estimate, review, delivery and submission.
- `gift-card-page-presentation`: three-step layout, responsive preview and controls.
- `gift-card-preview-rendering`: live text, placeholders and proportions at each preview size.
- `gift-card-cart-presentation`: separate labels for the recipient and email destination.

## Impact

Build on `petsies-theme` and change the shared `src/modules/gift-card` constructor once for both stores. Use the existing store configurations and theme styles. The matching `vsf-capybara` change supplies both themes' labels, translations and page integration. Keep existing product settings, rates, API and Magento options. The storefront can ship with the current delivery email, independently of #37512.
