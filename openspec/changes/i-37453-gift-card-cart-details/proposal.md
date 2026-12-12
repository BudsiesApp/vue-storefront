# Proposal

## Why

Gift-card buyers cannot currently review recipient, delivery and product-coverage details on cart lines before placing an order. Showing the saved choices reduces wrong-address and wrong-delivery mistakes, especially for Christmas gifts.

## What Changes

- Show recipient name/email, sender, the full optional message and delivery on the cart page.
- Show product coverage, quantity, selected upgrades and shipping country for cards with saved builder choices; omit coverage for amount-only cards.
- Use one shorter summary throughout checkout: recipient name/email, delivery and applicable quantity/product/country coverage. Sender, message and upgrades remain cart-only.
- Derive the same presentation from local and Magento-restored gift-card options on every brand, including Petsies amount-only cards.
- Translate new labels and render personal input as plain text without changing ordinary product options.

## Capabilities

### New Capabilities

- `gift-card-cart-presentation`: Read-only presentation of gift-card personalization, stored delivery and product coverage on the cart page and checkout.

### Modified Capabilities

None. Generic cart-option fallback, gift-card construction, pricing, identity and scheduling contracts remain unchanged.

## Impact

- App: small pure display adapters in `src/modules/gift-card`, with tests for the existing Amasty and builder-choice contracts.
- Theme: a reusable gift-card detail component and its integration into the detailed cart, checkout table/sidebar and mobile review list, plus translation resources and component tests.
- No Magento or VSF API changes, new dependencies, storage, requests or migrations. The payment submodule is built with the app by CI but needs no change.
- My Account/order emails, mini cart, editing gift-card details, sender email and card-design display remain out of scope.
