# Spec Delta

## ADDED Requirements

### Requirement: Constructor prices use catalog cents without campaign discounts

Gift a Budsie constructor product/upgrade prices SHALL use catalog specials when set, including zero, otherwise regular prices, excluding campaigns. Unit/regular prices SHALL retain USD cents before quantity/conversion and display two decimals. Only the product gift's final balance SHALL round up to $5; preset/Other amounts SHALL NOT. Ordinary product/cart pricing SHALL remain unchanged.

#### Scenario: Constructor excludes campaigns without changing product pages
- **WHEN** a plush, commission or upgrade has a campaign price different from its catalog price
- **THEN** the constructor uses the catalog special when set, otherwise regular price, preserving cents
- **AND** ordinary product pages and cart lines continue their existing campaign-aware pricing rules, including free campaign prices

#### Scenario: Zero catalog special price
- **WHEN** a constructor product or upgrade has catalog special price 0
- **THEN** zero remains its final unit price rather than falling back to regular price

#### Scenario: Quantity is multiplied before conversion
- **WHEN** two products have catalog unit price $129.95 and display rate 0.86134 EUR
- **THEN** the row converts USD 259.90 directly, not twice the already-formatted EUR unit
- **AND** all constructor unit/row prices retain two decimals without upward rounding
