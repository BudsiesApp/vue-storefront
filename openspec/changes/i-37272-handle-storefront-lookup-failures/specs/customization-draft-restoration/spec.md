# Spec Delta

## Purpose

Keep the saved wizard draft available after a failed restore until the customer chooses a product and can start again.

## ADDED Requirements

### Requirement: Failed product restoration releases the wizard

If the saved product or rush option lookup fails, the creation wizard SHALL finish restoration without applying incomplete data. It SHALL preserve the draft until the customer explicitly selects a product. That selection may replace the draft even for the same product. Page preselection MUST NOT count as a customer selection.

#### Scenario: Leave after a failed restore
- **WHEN** restoration fails and the customer leaves or reloads without choosing a product
- **THEN** loading ends, the saved photos and answers remain intact and the next visit attempts to restore the draft again

#### Scenario: The page preselects a product
- **WHEN** page preselection runs around a failed restore without a customer choice
- **THEN** the automatic selection and resulting form updates neither replace nor delete the draft

#### Scenario: Continue after a failed restore
- **WHEN** the customer successfully selects the same or another product after a failed restore
- **THEN** the wizard can advance and save the new work in place of the old draft without restoring its photos or answers first

### Requirement: Failed rush lookups do not block later loads

After a rush option request rejects, the next request from a form or customer selection in the same tab SHALL be able to load fresh options without a page reload or automatic retry.

#### Scenario: Rush service recovers after a failed restore
- **WHEN** the rush option request rejects during restoration and the customer selects a product after service recovery
- **THEN** the selection makes a fresh rush request and the wizard can continue
