# Proposal

## Why

US product gifts currently include the highest nationwide tax estimate even when the buyer knows the recipient lives in a lower-tax state. Buyers should be able to refine the gift card value without having to know the state.

## What Changes

- Offer checkout's US regions in step 1 for Budsie, Selfie and Specialty Commission gifts. Put “I don't know” first and select it by default for the nationwide estimate.
- Use Magento's estimate for the selected state in Shipping & taxes and the rounded gift card value. Keep the choice when editing and show the selected state with the country in step 2.
- Keep the state local to the constructor. It affects the amount, not the saved builder choices or where the card can be redeemed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: Select the recipient's US state, value the gift with the matching estimate and recap that choice.

## Impact

The app's `gift-card` module consumes the additive Magento response through the existing VSF API. The Budsies `vsf-capybara` theme owns the control, selection and recap. Amount gifts, Petsies, cart and checkout presentation are outside this change.
