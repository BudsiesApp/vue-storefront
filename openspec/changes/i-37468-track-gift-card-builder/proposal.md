# Proposal

## Why

The storefront reports visits to Gift a Budsie and cart additions, but the team cannot tell where buyers stop on `/giftcards/` or which choices lead to an addition. A buyer can also add a card without changing its default product, design or delivery.

## What Changes

- Report the first interaction, individual choices and each move to “Personalize & send” as three page-level events: `gift_card_builder_start`, `gift_card_builder_choice` and `gift_card_builder_personalize`.
- Describe the card added in the existing `add_to_cart` event's `ecommerce.custom_fields`: gift type, upgrades where applicable, design and email delivery option.
- Keep personal input out of the new data. Preserve ecommerce event counts, item payloads and all other ecommerce events, including `view_item`, `view_cart`, `begin_checkout` and `purchase`.

## Capabilities

### New Capabilities

- `gift-card-builder-tracking`: Define which buyer actions count, event order and the allowed page-level fields and values.

### Modified Capabilities

- `ecommerce-data-layer`: Define event-level gift card details for accepted cart additions.

## Impact

The Budsies branch of `vsf-capybara` supplies the page interactions. The `vue-storefront` application owns the data layer contract across the `gift-card` and `google-tag-manager` modules. The existing EventBus and cart hook carry the data without new requests, storage or backend changes. Tag configuration, consent handling, recording masks and error tracking are outside this change.
