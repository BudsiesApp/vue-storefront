# Spec Delta

## MODIFIED Requirements

### Requirement: Initiating re-order action shows progress
Only the initiating Re-order action SHALL show immediate progress and a polite screen-reader announcement until the request settles. The storefront SHALL disable conflicting Re-order actions during a reorder, a cart write or pull, or a pending quantity change.

#### Scenario: Customer starts an item reorder
- **WHEN** the customer activates Re-order
- **THEN** that item shows progress and cannot be reordered again during the request

#### Scenario: Screen-reader user starts an item reorder
- **WHEN** the operation starts
- **THEN** a polite status announces the reorder and clears when the operation settles

#### Scenario: Another item did not initiate the reorder
- **WHEN** one item is being reordered
- **THEN** other Re-order actions are disabled without showing a loading indicator

### Requirement: Existing action behavior is preserved
The storefront SHALL pull the cart after a successful reorder and preserve unrelated Order History actions.

#### Scenario: Re-order is in progress beside another action
- **WHEN** an item reorder is in progress
- **THEN** unrelated eligible actions retain their state and behavior
