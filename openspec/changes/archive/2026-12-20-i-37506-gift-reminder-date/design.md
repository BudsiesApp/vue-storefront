# Design

## Context

The Budsies theme's `m-remind-me-about-budsies-form.vue` uses `toIsoDateString` to format local date parts. It sets `isSubmitted` only after `budsies/createPlushieReminder` resolves and clears `isSubmitting` in `finally`. Both the visible success message and the live announcement depend on `isSubmitted`.

## Goals / Non-Goals

Keep the existing component, wording and date picker. The action owns the API response check. Magento owns the pending reminder and the storefront API reports scheduling success.

## Decisions

- In `src/modules/budsies/store/actions.ts`, keep the existing `TaskQueue.execute` POST and its `customerEmail` and `remindDate` strings. `TaskQueue` exposes the response envelope as `resultCode` and `result`. It can resolve even when scheduling failed.
- Require `resultCode === 200` and `result === true` for the Budsies store (`currentStoreView().storeId`, store 1). Preserve the current code check elsewhere because the app ships with multiple themes. A truthiness check could mistake an error payload for acknowledgement.
- Reject unconfirmed submissions through the existing action failure path. The component already stays available on rejection. Checking the result again in the theme would duplicate the decision and require a second repository change.

## Risks / Trade-offs

The action relies on the API's positive result for this submission. Reading back a guest's reminder would add a request and expose private scheduling data. A lost response leaves the form unconfirmed; retrying the same date is safe under Magento's repeat-submission behavior.

## Migration Plan

Release the corrected Magento service before the storefront API. The new UI rejects the legacy API's 200/false response. The updated API also returns an error code on failure for clients still running the previous UI.
