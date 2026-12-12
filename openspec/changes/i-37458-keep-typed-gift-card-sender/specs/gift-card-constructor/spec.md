## MODIFIED Requirements

### Requirement: Personal fields preserve existing limits and prefill

Recipient/sender names SHALL remain required and editable. The optional message SHALL retain its 240-character limit and counter. Sender prefill SHALL appear only in the browser and follow the current customer session while the field is empty or still holds the prefilled name; a non-empty sender name the buyer typed or edited SHALL NOT be replaced by session start, login or logout, even when it equals the account name. Buyer-email prefill and mobile detected-zone annotation MAY be added.

#### Scenario: Names and message
- **WHEN** a required name is empty or a message is typed/pasted beyond the limit
- **THEN** blank names block addition at their fields and the message retains at most 240 characters with the existing counter

#### Scenario: Session changes
- **WHEN** client session initializes, logs in or logs out and the sender field is empty or still holds the prefilled name
- **THEN** sender name updates to the current customer's full name, empty after logout
- **AND** if optional Your email prefill exists, it remains editable/client-only and is cleared on logout

#### Scenario: Typed sender name survives session changes
- **WHEN** a guest types a sender name before the client session finishes initializing, or a logged-in buyer edits the prefilled name, and a session start, login or logout follows
- **THEN** the field and both card previews keep the buyer's name
- **AND** a guest's typed name that equals the account name is still kept after logging in and out
