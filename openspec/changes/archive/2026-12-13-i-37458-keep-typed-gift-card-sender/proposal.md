# Proposal

## Why

On the Budsies `/giftcards/` constructor, the required sender name ("Your name") is replaced on every session start, login and logout event. For a guest it becomes empty even after the buyer typed a name. With saved storefront state, such as a returning visitor with a cart, the session start event arrives about a second after the page loads, so a name entered right after "Next" disappears from the field and the card preview. A logged-in buyer who edits the prefilled name loses the edit on the next login event.

## What Changes

- The sender prefill follows the customer session only while the field still holds the name the page filled in. A name the buyer typed or edited is kept on session start, login and logout.
- An untouched prefilled name keeps the current behavior: it updates to the current customer's full name and becomes empty after logout.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: the sender prefill no longer replaces a name the buyer typed or edited.

## Impact

- Theme `vsf-capybara`: `components/gift-card-constructor/use-constructor.ts` and its page tests in `pages/gift-card-constructor/ssr.spec.ts`.
- No API, store, cart payload or translation changes.
