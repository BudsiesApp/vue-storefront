# Proposal

## Why

US product gifts can overestimate tax when the recipient lives in a lower-tax state. Buyers should be able to find a destination quickly in the long country and state lists and refine the estimate when they know the state.

## What Changes

- Offer checkout's US regions in step 1 for Budsie, Selfie and Specialty Commission gifts. Put “I don't know” first and select it by default for the nationwide estimate.
- Let buyers type part of a country or state name, or a US state abbreviation, to narrow the existing choices. Reuse checkout's searchable control and keyboard and mobile behavior with the gift card page's styling.
- Use Magento's estimate for the selected state in Shipping & taxes and the rounded gift card value. Keep the choice when editing and show the selected state with the country in step 2.
- Keep the state local to the constructor. It affects the amount, not the saved builder choices or where the card can be redeemed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: Search the available destinations, select the recipient's US state, value the gift with the matching estimate and recap that choice.

## Impact

The app's `gift-card` module consumes the additive Magento response through the existing VSF API. The Budsies `vsf-capybara` theme owns selection, search and recap. Search is storefront-only: the constructor opts into additional behavior on the shared `MMultiselect` without changing checkout's fields. Amount gifts, Petsies and cart presentation are outside this change.
