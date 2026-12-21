# Proposal

## Why

The Budsies and Petsies gift card pages ask buyers to set a budget before they can see their own gift. Let buyers personalize the card first while keeping the amount an explicit decision.

## What Changes

- Replace the two steps at `/giftcards/` with Personalize → Amount → Delivery. Collect both names once and keep the message optional. The Petsies memorial checkbox records Yes when checked and unanswered otherwise. Clearing it removes memorial upgrades and recalculates the balance.
- Match the ticket's preview sizes, let buyers enlarge the card and keep the value and action fixed at the bottom on desktop and mobile. Remember choices when buyers edit the card or amount.
- Show products alongside the unselected amount options. Explain upgrade costs and the recipient's freedom to choose. Show estimated shipping and tax for the future order separately and include both by default. Allow excluding both. Offer one expandable calculation on Delivery; excluded estimates become amount-only cards in the cart, order and email.
- Offer one printing guide from Personalize and below the email field for Email it to me. Always explain how to print the card from the gift card email at home without naming a file type. Include photo-shop instructions in this change and reveal them only once the email links a file without the gift code.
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
