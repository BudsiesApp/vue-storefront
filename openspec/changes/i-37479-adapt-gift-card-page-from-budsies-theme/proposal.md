# Proposal

## Why

Petsies buyers currently have to guess how much to put on a gift card. The Budsies constructor already calculates a gift value, previews the personalized card and sends it through the storefront cart. Petsies needs the same flow priced for its own products and variants.

## What Changes

- Replace the Petsies form at `/giftcards/` with the Budsies two-step constructor, adapted to Petsies on desktop and mobile.
- Offer three Forevers sizes, Golf Head Covers, Huggables and one named variant each of Pajamas, Pet Pillows and Pet Photo Blankets. Include the applicable Sneak Peek, quantity, shipping and estimated taxes in the calculation. Keep the preset and custom amount paths.
- Use the Petsies gift card's assigned designs, limits and delivery settings. Carry the selected product and variant through to cart and checkout.
- Explain the photo-to-plush gift with Petsies artwork, reviews and help content.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: Extend the existing two-step purchase contract to Petsies with its own catalog, upgrades and shipping inputs.
- `gift-card-page-presentation`: Define the Petsies content, eight-card layout and responsive presentation.
- `gift-card-cart-presentation`: Identify Petsies coverage by the saved variant, including after cart restoration.

## Impact

The storefront owns the constructor and cart contracts and `src/modules/gift-card` helpers. Its `src/themes/petsies-capybara` submodule supplies the Petsies route, page, controls, assets, translations and browser fixtures. The existing preview rendering, VSF API, Magento rates and Amasty cart contracts are reused. No new dependencies, Admin changes, design uploads, new card formats or email changes are required.
