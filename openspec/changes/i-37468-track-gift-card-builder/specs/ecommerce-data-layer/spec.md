# Spec Delta

## ADDED Requirements

### Requirement: Gift card details on accepted additions

The existing `add_to_cart` for a virtual gift card SHALL describe the single card added, including unchanged defaults, in `ecommerce.custom_fields`. The storefront SHALL derive the following fields from that card without waiting for or requesting design data:

| Field | Value |
| --- | --- |
| `gift_card_type` | Covered product `budsie`, `selfie` or `commission`; without coverage, `amount_preset` for USD 50, 100 or 150 and `amount_custom` otherwise |
| `gift_card_upgrades` | Boolean indicating included plush upgrades, `false` for a commission, key omitted for an amount gift |
| `gift_card_design` | Title for the added design if available, otherwise its ID |
| `gift_card_delivery` | `immediate` without a delivery date, `christmas` for December 25 in the recipient's calendar, `scheduled` for any other scheduled day |

The new fields SHALL NOT include names, email addresses, the gift message, the typed amount, the selected US state, the delivery date or time zone. Existing monetary fields SHALL keep their values.

#### Scenario: Default design and delivery
- **WHEN** a buyer adds an upgraded Budsie card without changing the first design or immediate delivery
- **THEN** the existing event includes `gift_card_type: budsie`, `gift_card_upgrades: true`, the first design's title and `gift_card_delivery: immediate`

#### Scenario: Covered product takes precedence
- **WHEN** a card covers a commission after upgrades were enabled for a plush
- **THEN** the addition reports `commission` with `gift_card_upgrades: false` regardless of the card's face value

#### Scenario: Typed preset and picked Christmas date
- **WHEN** the buyer adds an amount-only card after typing 50 and selecting December 25 through Pick a date
- **THEN** the addition reports `amount_preset` and `christmas`, just as for the $50 button and Christmas morning
- **AND** `gift_card_upgrades` is absent, even after an upgraded card

#### Scenario: Other amount with no title available
- **WHEN** an amount-only card for USD 75 with a non-Christmas scheduled day is added and the design title is unavailable
- **THEN** the event immediately reports `amount_custom`, the design ID and `scheduled`, without an upgrades key or a title lookup request

### Requirement: Gift card fields stay local to the addition

The four `gift_card_*` fields SHALL appear only at event level inside `ecommerce.custom_fields` of gift card additions, never on items or any other event. The storefront SHALL preserve existing event counts, timing, clearing of `ecommerce` and all existing fields.

#### Scenario: Several additions in one visit
- **WHEN** the buyer adds two different cards followed by a non-card product
- **THEN** each accepted add produces one `add_to_cart` after its usual `ecommerce: null` push
- **AND** each card event describes only its own card and the non-card event retains its original payload with no gift card fields

#### Scenario: Other ecommerce events
- **WHEN** the buyer views a gift card, views the cart, starts checkout and purchases with a gift card in the cart
- **THEN** `view_item`, `view_cart`, `begin_checkout` and `purchase` keep their existing payloads and counts, including the checkout's existing `express_checkout` flag
- **AND** no gift card fields appear on any item

#### Scenario: Rejected or restored card
- **WHEN** an addition is rejected or a card is restored from the server
- **THEN** no `add_to_cart` is emitted for it
