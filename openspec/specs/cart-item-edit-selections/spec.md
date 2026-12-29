# cart-item-edit-selections Specification

## Purpose

Keep an edited cart item limited to selections the store still offers, without losing the customer's other selections, so that the customer pays only for what the edit form offers.

## Requirements

### Requirement: Editing a cart item removes disabled selections
When a customer edits a cart item in a form, the storefront SHALL remove every selected customization and every selected option value that is disabled in the catalog, and every selection that is no longer available because of that removal. This SHALL apply to all option widgets, including checkboxes, and to every form that updates an existing cart item, including the Order History upgrades form. The updated item and the form's price SHALL NOT include the removed selections, and the form's price SHALL NOT include a starting price for a disabled required customization. Text a customer can type freely, such as a breed, is not an option value and SHALL be kept while its customization is enabled.

#### Scenario: One value of a customization is disabled
- **WHEN** a cart item has two selected addons, one of them is disabled in the catalog, and the customer opens the edit form and submits "Update"
- **THEN** the saved item keeps the other addon and has neither the disabled addon nor its bundle selection
- **AND** the price does not include the disabled addon

#### Scenario: Whole customization is disabled
- **WHEN** a cart item has a selection of a customization that is now disabled, although its values are still enabled, and the customer submits "Update"
- **THEN** the saved item has no state and no selected bundle item for that customization
- **AND** the form's price includes nothing for it, even when it is required and its values have prices

#### Scenario: Nothing else changes when the form opens
- **WHEN** the disabled selection does not affect the availability of any other option
- **THEN** it is still removed when the form opens, before the customer changes anything

#### Scenario: "Send Photos Later" value is disabled
- **WHEN** a Budsie in the cart has "Send Later Upload Method" set to "Yes" and that value is now disabled
- **THEN** the form removes it and continues as for a new item, where the remaining "No" value applies and the photo upload is shown

#### Scenario: Another selection depended on the disabled one
- **WHEN** a selected customization is available only while the disabled value is selected
- **THEN** both selections are removed

#### Scenario: Every upgrade in the Order History form is disabled
- **WHEN** the form is still shown and all upgrades of the alteration item in the cart are disabled
- **THEN** "Update Cart" removes the alteration item, as it does when the customer clears every upgrade

### Requirement: Available selections survive an edit
An edit SHALL keep every selection that is still available, with its quantity, whether or not the form shows it. An update with nothing disabled and nothing edited SHALL keep the item's customization states, selected bundle items and price. Selections SHALL NOT be judged before the product's customizations and Rush data have been loaded.

#### Scenario: Unedited item is updated
- **WHEN** a customer opens a cart item with no disabled selection and submits "Update" without changes
- **THEN** its customization states, selected bundle items and price are unchanged

#### Scenario: Selection is hidden in the form
- **WHEN** a cart item has a breed and an A/B test hides the breed field
- **THEN** the updated item keeps the breed

#### Scenario: Uploaded image is kept
- **WHEN** a cart item has an uploaded image and a disabled value of a customization the image does not depend on
- **THEN** the updated item keeps the image and loses only the disabled value

#### Scenario: Rush is still offered
- **WHEN** a cart item has a Rush option that is still offered and the customer submits "Update"
- **THEN** the updated item keeps that Rush option and its price

#### Scenario: Order History opens before Rush data is loaded
- **WHEN** an alteration item with an offered Rush upgrade is in the cart and the customer opens Order History directly
- **THEN** the upgrades form appears after the Rush data request finishes, with that Rush upgrade selected

### Requirement: Customization states and bundle options agree
The customization states and bundle options sent when a cart item is updated SHALL describe the same selections: a bundle item SHALL be selected only for an option value that is present in the states.

#### Scenario: Update after a removal
- **WHEN** a disabled selection was removed and the item is updated
- **THEN** neither the customization states nor the selected bundle items contain it

### Requirement: The form handles removed selections as usual
After the removal, the form SHALL follow its existing rules for defaults, hidden fields, Production Time and required fields, with no separate handling or message for removed selections.

#### Scenario: Required customization has no default
- **WHEN** the removal leaves a shown required customization empty and it has no default value
- **THEN** "Update" shows the regular required-field error at that customization and does not save the item until the customer chooses a value

#### Scenario: Customization has a default
- **WHEN** the removal leaves a customization empty and the form has a default for it
- **THEN** the form selects that default, as for a new item

#### Scenario: Selected Rush is no longer offered
- **WHEN** the selected Rush option was removed and Production Time is still offered
- **THEN** the form selects Standard

### Requirement: Cart page upgrade actions send only available selections
"Remove" and "Restore" of an upgrade on the cart page SHALL send only available selections and SHALL keep the other available ones. "Restore" SHALL NOT return a selection that is no longer available, and SHALL NOT be offered for such a value. An upgrade whose availability depends only on selections outside the cart item, such as the size in the original order, SHALL be treated as available while it is enabled. Until the item is updated, the cart page SHALL show its disabled selections as selected.

#### Scenario: Removing one upgrade from an item with a disabled one
- **WHEN** a cart item has an available and a disabled addon and the customer removes the available one
- **THEN** the saved item has neither addon, and its other available selections are unchanged

#### Scenario: Restoring the removed upgrade
- **WHEN** the customer then restores the available addon
- **THEN** the saved item has that addon again and does not have the disabled one
- **AND** the disabled addon is shown as removed, without "Restore"

#### Scenario: Upgrade depends on the original order
- **WHEN** an Order History upgrade item in the cart has "Toe Beans", which is offered only for some sizes of the ordered plush, and another addon, and the customer removes the other addon
- **THEN** the saved item keeps "Toe Beans" and its color

#### Scenario: Selection depends on the removed upgrade
- **WHEN** the customer removes "Toe Beans" from that item and then restores it
- **THEN** "Remove" also removes the color of "Toe Beans", and "Restore" returns both

#### Scenario: Update is rejected
- **WHEN** the server rejects a "Remove" request
- **THEN** the cart page shows the item's previous selections again, together with the existing error message

#### Scenario: Item is not edited
- **WHEN** a cart item with a disabled addon is shown on the cart page and the customer has not changed it
- **THEN** the addon is shown as selected
- **AND** it can be removed there if its customization is enabled and still has an available value
