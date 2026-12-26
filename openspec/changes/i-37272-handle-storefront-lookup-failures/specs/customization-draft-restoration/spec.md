# Spec Delta

## Purpose

Preserve saved creation wizard work while resolving the product needed to restore it.

## ADDED Requirements

### Requirement: Failed product restoration releases the wizard

If the saved product lookup fails, the creation wizard SHALL finish restoration without deleting the draft, overwriting it with initial values or applying incomplete data. Customers SHALL be able to select a product again and continue editing.

#### Scenario: Leave after a failed restore
- **WHEN** the saved product request rejects and the customer leaves without making a new choice
- **THEN** loading ends and the saved draft remains available for a later visit

#### Scenario: Continue after a failed restore
- **WHEN** the customer successfully selects a product after a failed restore
- **THEN** the wizard can advance and preserve new edits normally without waiting for the failed request again
