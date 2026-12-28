# Proposal

## Why

Gift-card buyers cannot currently review recipient, delivery and product-coverage details on cart lines before placing an order. Showing the saved choices reduces wrong-address and wrong-delivery mistakes, especially for Christmas gifts.

## What Changes

- Show recipient name/email, sender, the optional message and virtual-card delivery on the cart page. Messages over 100 UTF-16 code units after whitespace folding start as an approximately 90-unit preview with Show more / Show less; shorter messages show whole without a control. Wordless previews use a hard cut that preserves surrogate pairs.
- Use Right after checkout for immediate virtual-card delivery, matching the constructor, and short-month dates with the year for scheduled virtual-card delivery.
- Distinguish physical cards using their saved card type and omit their Delivery row throughout cart and checkout. Keep their other applicable details; do not introduce a postal-delivery promise.
- Show product coverage, quantity, selected upgrades and shipping country for cards with saved builder choices; omit coverage for amount-only cards.
- Use one shorter summary throughout checkout: recipient name/email, virtual-card delivery and applicable quantity/product/country coverage. Sender, message and upgrades remain cart-only.
- Derive the same presentation from local and Magento-restored gift-card options on every brand, including Petsies amount-only cards.
- Translate new labels and render personal input as plain text without changing ordinary product options.
- Follow the [approved mockup](mockups/gift-card-cart-checkout.html): label columns where space permits, inline labels in narrow columns, and a muted saved-zone name only on sufficiently wide scheduled-delivery lines.

## Capabilities

### New Capabilities

- `gift-card-cart-presentation`: Read-only presentation of gift-card personalization, stored delivery and product coverage on the cart page and checkout.

### Modified Capabilities

None. Generic cart-option fallback, gift-card construction, pricing, identity and scheduling contracts remain unchanged.

## Impact

- App: small pure display adapters and shared product/upgrade label metadata in `src/modules/gift-card`, with tests for the existing Amasty and builder-choice contracts.
- Shared theme: a reusable gift-card detail component and its integration into the detailed cart, checkout table/sidebar and mobile review list, plus translation resources and component tests, delivered through the shared theme mainline to all brands.
- Budsies constructor: a separate small consumer adaptation imports the app-owned label metadata. Shared theme code must work with the existing Petsies gift-card form and must not import constructor-only theme files.
- The shared theme integration requires the app's constructor contracts and new display exports to be available before or with it; it does not require the Budsies-only page or layout on other brands.
- No Magento or VSF API changes, new dependencies, storage, requests or migrations. The payment submodule is built with the app by CI but needs no change.
- My Account/order emails, mini cart, editing gift-card details, sender email, card-design display and a separate per-card coverage label for line quantities above 1 remain out of scope.
