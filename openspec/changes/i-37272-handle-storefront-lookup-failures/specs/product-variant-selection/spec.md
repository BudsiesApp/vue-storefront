# Spec Delta

## Purpose

Keep the product and its selected options consistent when customers change size or color.

## ADDED Requirements

### Requirement: Failed variant lookup preserves the last valid choice

When a size or color lookup fails, the storefront SHALL keep the previous valid product, selected options and variant URL, and show the existing “Something went wrong. Please try again.” notification.

#### Scenario: An attempted option change fails
- **WHEN** a customer changes size or color and the variant search rejects
- **THEN** the customer sees the notification and the previous selection remains active without a stock refresh for the failed choice
- **AND** a later successful selection updates the variant normally
