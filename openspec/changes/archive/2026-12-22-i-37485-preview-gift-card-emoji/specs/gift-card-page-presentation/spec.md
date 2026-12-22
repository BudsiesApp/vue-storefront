# Spec Delta

## MODIFIED Requirements

### Requirement: Non-blocking unsupported-character note

For `budsies-3x2-v1` and `petsies-3x2-v1` on Budsies and Petsies the page SHALL show “Some characters can't be printed on the card and will show as boxes.” beneath a recipient name, message or sender name if and only if substitution leaves a generated fallback box or an ordinary non-control character missing from that field's face. The note SHALL follow the selected design and disappear once the affected characters are removed. It SHALL NOT change input, validation, Next or Add to Cart eligibility.

#### Scenario: Each personal field warns independently
- **WHEN** a buyer enters `🫪` (absent from set `16.0.0-1`), a private-use character or `你好` in any personal field
- **THEN** the exact note appears beneath and is associated with each affected field and not beneath unaffected fields
- **AND** the preview shows one box per such character and the entered and submitted text remains unchanged

#### Scenario: Device rendering does not determine printability
- **WHEN** a field contains only printable text, indexed emoji, bare symbols resolved to emoji or ignored joiners and selectors
- **THEN** no note appears even if the sheet fails, an emoji has no cell or the device cannot display it
- **AND** the 240-unit message limit and counter still count UTF-16 units, including eight for `👨‍👩‍👧`

#### Scenario: Correcting the text removes only its note
- **WHEN** the buyer removes the unprintable characters from one field or clears it
- **THEN** that field's note disappears without waiting for submission, and any other affected field keeps its note
- **AND** supported text does not show the note; clearing a required name still follows its existing required-field validation

#### Scenario: Advisory does not prevent purchase
- **WHEN** the constructor is otherwise valid and a personal field has the note
- **THEN** the buyer can still advance, save an edit and add the card to the cart using the single primary action for each step
- **AND** the note introduces no rejection, character stripping or replacement in the saved message or names

#### Scenario: Switch to a legacy design
- **WHEN** the buyer selects a design without a card format
- **THEN** no unsupported-character note appears
