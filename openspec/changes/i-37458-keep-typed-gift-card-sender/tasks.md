## 1. Implementation

- [x] 1.1 In the theme's `use-constructor.ts`, make `updateSender()` replace the sender only while it is empty or still holds the last prefilled name, and remember a name only when it assigns one.
- [x] 1.2 Add page tests in `pages/gift-card-constructor/ssr.spec.ts`: a guest's typed name survives a later session start; an edited prefill survives login and logout; a typed name equal to the account name survives login then logout; a cleared field gets the account name on the next login. Keep the existing session-following test unchanged.

## 2. Validation

- [x] 2.1 Run the gift card constructor unit tests, ESLint on the changed theme files and the type check; confirm the new tests fail without the fix.
- [ ] 2.2 Reproduce on the local storefront with saved storefront state: type the sender immediately after Next and confirm it stays in the field and preview.
