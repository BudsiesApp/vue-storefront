# Spec Delta

## ADDED Requirements

### Requirement: Purchase reporting is independent of product search

The storefront SHALL report a confirmed order to Google Tag Manager without requesting product search for the purchase event. It SHALL preserve the existing event count, ordering and complete payload for the same order and customer context.

#### Scenario: An ordered SKU is absent from the browser catalog
- **WHEN** an order is confirmed while one or more products are unknown in the browser and search is unavailable
- **THEN** the existing `purchase` event is pushed once without a product query, with the same transaction, monetary, item, customer and integration fields

#### Scenario: No confirmation
- **WHEN** the order placement event has no confirmation
- **THEN** no purchase is reported
