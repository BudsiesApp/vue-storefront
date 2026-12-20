# Proposal

## Why

On the Budsies gift page, the reminder form shows success when its Vuex action resolves. The action currently accepts a response with code 200 and result `false`, leaving the guest expecting an email that was never scheduled.

## What Changes

- Require a positive scheduling result for the submitted Budsies reminder before the form confirms success.
- Keep the form available for another attempt after a failed or unconfirmed request.
- Preserve the selected date, existing messages and other stores' behavior.

## Capabilities

### New Capabilities

- `budsies-gift-reminder-form`: Guest submission and confirmation on the Budsies gift page.

### Modified Capabilities

None.

## Impact

The `budsies/createPlushieReminder` action consumes the storefront API's scheduling result. The existing Budsies theme already waits for the action before showing or announcing success. No theme, content or payment changes are required.
