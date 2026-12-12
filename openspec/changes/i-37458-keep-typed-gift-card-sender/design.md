## Context

`useConstructor()` (theme `components/gift-card-constructor/use-constructor.ts`) prefills the sender from the persisted customer name in `updateSender()`. It runs on mount and on `session-after-started`, `user-after-loggedin` and `user-after-logout`, and always assigned the session's name, which is empty for a guest. `session-after-started` can arrive after the buyer has typed, because session restoration with saved storefront state finishes about a second after the page loads.

## Goals / Non-Goals

**Goals:** keep a sender name the buyer typed or edited; keep the existing session-following behavior for an untouched prefill.

**Non-Goals:** buyer-email prefill (the page has none), other personal fields, delaying the step 2 form until the session starts.

## Decisions

### Replace only the page's own prefill

`updateSender()` remembers the last name it filled in (initially empty). On each event it computes the current account name, assigns it only when the trimmed field value still equals the remembered prefill, and then remembers the new account name. An empty field counts as untouched, so a buyer who clears the field still gets the account name on a later login.

A "touched" flag set on input was considered. It needs the field component to report edits and still has to decide whether clearing the field resets it; comparing with the last prefill keeps the change inside `updateSender()` and gives the same result.

## Risks / Trade-offs

- A buyer who types exactly the account name is treated as untouched; the next event then sets the same or the new account name, which is the prefill the page would show anyway.
