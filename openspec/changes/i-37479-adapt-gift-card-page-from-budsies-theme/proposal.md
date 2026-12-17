# Proposal

## Why

Petsies buyers currently have to guess how much to put on a gift card. The Budsies constructor already calculates a gift value, previews the personalized card and sends it through the storefront cart. Petsies needs the same flow priced for its own products and variants.

## What Changes

- Replace the Petsies form at `/giftcards/` with the Budsies two-step constructor, adapted to Petsies on desktop and mobile.
- Offer three Forevers sizes, Huggables, Golf Head Covers and one named variant each of Pajamas, Pet Pillows and Pet Photo Blankets. Calculate the gift value from quantity, selected upgrades, shipping and estimated taxes. Keep the preset and custom amount paths.
- Let Petsies buyers control the cost of each upgrade. Keep product-specific Sneak Peek, offer Weighted Plush on Forevers and Huggables, and offer Toe Beans on 16" and 24" Forevers. Each has its own price and switch, off by default. Where several apply, turning “Add our most popular upgrades” on selects only the eligible upgrades. Turning it off clears all upgrades, including hidden ones. Buyers can still adjust each upgrade individually.
- Show the full set price per plush beside the shortcut. When Weighted Plush is selected, estimate shipping for the plush and its insert together for every covered unit.
- Use the Petsies gift card's assigned designs, limits and delivery settings. Carry the selected product and variant through to cart and checkout, with selected upgrades named in cart.
- Explain the photo-to-plush gift with Petsies artwork, reviews and help content.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: Extend the existing two-step purchase contract to Petsies with its own catalog, upgrades and shipping inputs.
- `gift-card-page-presentation`: Define the Petsies content, eight-card layout and responsive upgrade controls.
- `gift-card-cart-presentation`: Identify Petsies coverage by the saved variant and selected upgrades, including after cart restoration.

## Impact

The storefront owns the constructor and cart contracts and `src/modules/gift-card` helpers. Its `src/themes/petsies-capybara` submodule supplies the Petsies route, page, controls, assets, translations and browser fixtures. Companion `i-37479-weighted-plush-shipping` changes in Magento and VSF API extend the existing estimate with an optional upgrade SKU. Preview rendering and Amasty cart contracts are reused.
