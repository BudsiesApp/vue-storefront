# Tasks

## 1. Require confirmation in the Budsies action

- [x] 1.1 Update `createPlushieReminder` in `src/modules/budsies/store/actions.ts` to resolve for Budsies only on code 200 and boolean `true`. Extend `src/modules/budsies/test/unit/store/actions.spec.ts` to check the unchanged request body, success, 200/false, error code, request rejection and another store's existing behavior.
- [x] 1.2 Run the focused action tests, lint and type checks. Verify that only the Budsies reminder action and its tests need source changes.

## 2. Inspect the existing form in a browser

- [ ] 2.1 On the local Budsies `/info/gift/` page, inspect a guest submission with a future date. Check that the request carries the selected day, a 200/false response leaves the form enabled without a success message or announcement, and a confirmed retry shows the message and announces the selected date. Use controlled responses for this UI check.
