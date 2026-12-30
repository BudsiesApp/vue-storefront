# Spec Delta

## Purpose

Keep the cart visible across open storefront tabs without sharing unsent edits.

## ADDED Requirements

### Requirement: Adopt stored cart changes
Other tabs SHALL take the cart ID, items, totals and pending coupon from browser storage. A waiting quantity SHALL stay in its own tab.

#### Scenario: A second tab changes quantity
- **WHEN** the second tab saves a quantity and receives new totals
- **THEN** the first tab shows the saved line and totals without a reload, item request or shopper add event
