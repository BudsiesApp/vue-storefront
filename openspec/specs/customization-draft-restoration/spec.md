# customization-draft-restoration Specification

## Purpose

Keep the saved wizard draft available after a failed restore while no product is selected, and let customers continue saving new work.

## Requirements

### Requirement: Failed product restoration releases the wizard

If the saved product or rush option lookup fails, the creation wizard SHALL finish restoration without applying incomplete data or deleting the draft. The draft SHALL remain available until the customer or a link selects a product. That selection may replace the draft even for the same product. Saving and cleanup SHALL work normally.

#### Scenario: Leave or reload with no product selected
- **WHEN** restoration fails and the customer leaves or reloads with no product selected
- **THEN** loading ends, the saved photos and answers remain intact and the next visit attempts to restore the draft again

#### Scenario: Continue after a failed restore
- **WHEN** the same or another product is selected after a failed restore
- **THEN** the wizard can advance and save new work in place of the old draft
- **AND** a successful add to cart clears the draft as usual

### Requirement: Failed rush lookups do not block later loads

After a rush option request rejects, the next request from a form or customer selection in the same tab SHALL be able to load fresh options without a page reload or automatic retry.

#### Scenario: Rush service recovers after a failed restore
- **WHEN** the rush option request rejects during restoration and the customer selects a product after service recovery
- **THEN** the selection makes a fresh rush request and the wizard can continue
