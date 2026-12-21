# Proposal

## Why

The Budsies and Petsies gift card pages ask buyers to set a budget before they can see their own gift. Let buyers personalize the card first while keeping the amount an explicit decision.

## What Changes

- Replace the two steps at `/giftcards/` with Personalize → Amount → Delivery. Collect both names once and keep the message optional. The Petsies memorial checkbox records Yes when checked and unanswered otherwise. Clearing it removes memorial upgrades and recalculates the balance.
- Keep the desktop card and its links in view on the left when they fit. In the right column, the Amount breakdown follows the form and the Delivery review precedes it. Buyers can enlarge the card, revisit completed steps and retain choices during edits.
- Offer one primary action per step. Keep it with the value in the bottom bar during desktop Amount and all mobile steps. Show the shadow only while the bar floats over content. Stop the bar at the end of the constructor. Disable Amount Next until a valid value is ready.
- Show the Budsies Creativity Kit below the entire form throughout the existing season. Changing steps or editing a card leaves the promotion in place. Petsies keeps its existing page without the kit.
- Show “Choose an amount” and “Or pick a product to estimate the total” under “Gift card amount”, with neither option preselected. Explain upgrade costs and the recipient's freedom to choose. Show estimated shipping and tax for the future order separately and include both by default. Allow excluding both. Offer one expandable calculation on Delivery and remove the claim that only the amount goes to the cart.
- Save the buyer or recipient email choice on every card through checkout. For calculated amounts also keep the product, quantity, upgrades, country and whether shipping and tax were included. Show Covers for calculated cards only, omitting shipping when excluded.
- Explain rounding up to the nearest $5 in a note beside the calculated value. Keep the cost breakdown limited to the product, upgrades and applicable shipping and tax.
- Follow the [approved mockup](mockups/gift-card-personalization.html) for spacing, smaller responsive product photos and two product columns on tablets. Keep dropdowns clear of surrounding panels. On phones and tablets put Back beside the step title where available and open both dialogs full screen.
- Offer “How to print your card” on Personalize and Amount, and on Delivery only below Your email for **Email it to me**. These links and `/giftcards/#printing` open one full-size guide. Keep the [ticket guide](https://redmine.gorbunov.studio/attachments/download/8135/37510-gift-card-mockup.html) with two wording changes: identify the high-resolution 4 × 6 PNG in both places and explain that buyers print the card themselves at home or at a photo shop.
- Default to **Email it to me** with immediate delivery. Keep separate addresses and the existing scheduling options for direct delivery. Distinguish the person named on the card from the email destination in the cart.
- Prefill **Your email** from the shopper's account or last remembered email and keep it visible and editable for **Email it to me**. Only a successful add with that choice updates the store's remembered email for other forms and existing Google Tag Manager reporting. Keep recipient addresses out of shopper data.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: step order, validation, estimate, review, delivery, submission and shopper email prefill and storage.
- `gift-card-page-presentation`: three-step layout, responsive preview and controls.
- `gift-card-preview-rendering`: live text, placeholders and proportions at each preview size.
- `gift-card-cart-presentation`: separate recipient and email labels on Budsies and Petsies, and accurate cart and checkout coverage on both stores and on Education when it restores a Budsies cart.

## Impact

Build on `petsies-theme` and change the shared `src/modules/gift-card` constructor once for Budsies and Petsies. The matching `vsf-capybara` changes supply cart and checkout presentation, translations and page integration. Education needs only the shipping phrase condition and a focused component test. Keep the shared helpers compatible with BulkOrders and Waggables. Magento's companion `gift-card-builder-choice-storage` change extends the existing cart attribute. The VSF API forwards it unchanged. Keep product settings, rates and Amasty options intact. #37512 supplies buyer-specific email selection and print files.
