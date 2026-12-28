## Context

`useConstructor()` (theme `components/gift-card-constructor/use-constructor.ts`) prefills the sender from the persisted customer name in `updateSender()`. It runs on mount and on `session-after-started`, `user-after-loggedin` and `user-after-logout`, and always assigned the session's name, which is empty for a guest. `session-after-started` can arrive after the buyer has typed, because session restoration with saved storefront state finishes about a second after the page loads.

## Goals / Non-Goals

**Goals:** keep a sender name the buyer typed or edited; keep the existing session-following behavior for an untouched prefill.

**Non-Goals:** buyer-email prefill (the page has none), other personal fields, delaying the step 2 form until the session starts.

## Decisions

### Replace only the page's own prefill

`updateSender()` remembers the last name it filled in (initially empty). On each event it assigns the current account name only when the trimmed field is empty or still equals the remembered prefill, and remembers a name only when it assigns one. A typed name therefore never becomes the remembered prefill, even when it equals the account name, so a later logout does not clear it. An empty field always counts as untouched, so a buyer who clears the field gets the account name on a later login.

A "touched" flag set on input was considered. It needs the field component to report edits and still has to decide whether clearing the field resets it; comparing with the last prefill keeps the change inside `updateSender()` and gives the same result.

## Risks / Trade-offs

- A buyer who edits the field back to exactly the last prefilled name is treated as untouched again; the next event then sets the current account name, which is the prefill the page would show anyway.
