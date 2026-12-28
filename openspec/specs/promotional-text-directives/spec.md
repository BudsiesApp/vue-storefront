# promotional-text-directives Specification

## Purpose

Keep promotional text and coupon links usable when only part of a campaign's pricing is available.

## Requirements

### Requirement: Campaign text survives a failed browser price lookup

Browser banners and rich text SHALL finish rendering the current campaign after a failed product lookup. They SHALL omit unavailable product prices and preserve the surrounding content, working coupon links, fixed prices and available product prices.

#### Scenario: A campaign replaces a previous offer
- **WHEN** a new campaign loads and the browser cannot fetch one of its price products
- **THEN** the new text and coupon link replace the previous campaign and the missing price is omitted

#### Scenario: Previous campaign finishes late
- **WHEN** a previous campaign's price lookup fails after a newer campaign has rendered
- **THEN** the newer text, prices and coupon link remain unchanged

#### Scenario: Rich text combines prices
- **WHEN** a failed lookup leaves a product price or a specific regular or special price unavailable alongside known and fixed prices
- **THEN** the other prices and text render without a substitute amount or a broken price component
