# Proposal

## Why

The Budsies and Petsies gift card pages ask buyers to set a budget before they can see their own gift. Let buyers personalize the card first while keeping the amount an explicit decision.

## What Changes

- Replace the two steps at `/giftcards/` with Personalize → Amount → Delivery. Collect both names once and keep the message optional. The Petsies memorial checkbox records Yes when checked and unanswered otherwise. Clearing it removes memorial upgrades and recalculates the balance.
- Match the ticket's visible card sizes and preserve each design's proportions. Keep the value and action at the bottom during Amount on desktop and all three steps on mobile. Stop the bar at the end of the constructor. Let buyers enlarge the card and retain choices during edits.
- Show products alongside the unselected amount options. Explain upgrade costs and the recipient's freedom to choose. Show estimated shipping and tax for the future order separately and include both by default. Allow excluding both. Offer one expandable calculation on Delivery; excluded estimates become amount-only cards in the cart, order and email.
- Explain rounding up to the nearest $5 in a note beside the calculated value. Keep the cost breakdown limited to the product, upgrades and applicable shipping and tax.
- Offer the same full-size “How to print your card” guide on Personalize, Amount and Delivery. Match the [ticket mockup](https://redmine.gorbunov.studio/attachments/download/8135/37510-gift-card-mockup.html) in sections, size and wording, with one correction: name the photo-print file as a PNG. The guide is informational and has one version.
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

Build on `petsies-theme` and change the shared `src/modules/gift-card` constructor once for both stores. Use the existing store configurations and theme styles. The matching `vsf-capybara` change supplies both themes' labels, translations and page integration. Keep existing product settings, rates, API and Magento options. The print files described by the guide come with #37512.
