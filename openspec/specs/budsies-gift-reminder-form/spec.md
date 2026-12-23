# budsies-gift-reminder-form Specification

## Purpose

Guests on the Budsies gift page can trust the form's confirmation that their reminder is scheduled for the selected date.

## Requirements

### Requirement: Confirm only a scheduled Budsies reminder

The Budsies gift form SHALL submit the guest's email and selected calendar date and show and announce success only when the storefront API returns code 200 with boolean result `true` for that submission. An unconfirmed submission SHALL leave the form available for another attempt.

#### Scenario: Confirmed submission
- **WHEN** a guest selects June 15, 2031 on `/info/gift/` and submits an email address
- **THEN** the request carries that email as `customerEmail` and `2031-06-15` as `remindDate`
- **AND** when the API confirms scheduling, the form shows its success message and announces the selected date

#### Scenario: False result with status 200
- **WHEN** the API returns code 200 with result `false`
- **THEN** the form neither shows nor announces success and the guest can submit again

#### Scenario: Request fails
- **WHEN** the API returns an error code or the request fails to complete successfully
- **THEN** the form neither shows nor announces success and the guest can submit again

#### Scenario: Another store uses the reminder action
- **WHEN** a guest submits a reminder from a different store
- **THEN** that store's existing confirmation behavior is unchanged
