# Tasks

## 1. Personalize and navigate

- [ ] 1.1 Build the three named steps, current step, amount guidance, regular and fixed actions and step-one promotion once in `ConstructorPage`, `useConstructor` and `useConstructorCopy` on the Petsies app base. Exercise both existing `ConstructorConfig` objects in the same fixture and event tests. Check initial state, one browser view per visit and that store differences use configuration and slots without a second form or store-name branches.
- [ ] 1.2 Separate name and message controls from delivery validation. Exercise regular Next and mobile bar Next with a missing name, valid names alone, session prefill changes, the message limit and unsupported characters. Check no step shortcut skips required fields.
- [ ] 1.3 Move the picker to Personalize. Replace Petsies radios with the [specified checkbox and help text](specs/gift-card-constructor/spec.md#requirement-optional-memorial-answer-for-every-petsies-gift). Test keyboard use, initial and restored order, manual selection, `yes` and `unanswered` across all amount paths, no new `no` answers, legacy cart identity and absence on Budsies.
- [ ] 1.4 On uncheck clear visible and hidden keepsakes, keeping regular choices. Test recalculation of eligibility, shortcut, tax, rounded value and saved codes after direct edit and after rechecking.

## 2. Live preview and layout

- [ ] 2.1 Reuse the existing form controls and styles. Match the [visible card sizes](specs/gift-card-page-presentation/spec.md#requirement-card-stays-available-for-review) on desktop and in the storefront's stacked tablet and phone layout. Test initial and updated height for standard and wide templates, immediate thumbnails, post-load speculation, placeholders and reuse of the background.
- [ ] 2.2 Provide an enlarged, zoomable preview from each step. Check that a long message, value and design stay identical and closing restores focus and inputs.
- [ ] 2.3 Show the bottom bar only on Amount for desktop and on every mobile step. Stop it at the end of the constructor. Test step changes, editing, validation, disabled states and pending lock against the regular controls.

## 3. Amount and review

- [ ] 3.1 Remove the extra budget subheading. Show “Pick a product to estimate the total.” with photos, descriptions and prices on entry. Explain upgrade costs and the recipient's choice in both upgrade modes. Test no initial value, disabled Amount actions until valid, preset/custom/product switching, retained drafts and bounds on both stores.
- [ ] 3.2 Add the initially enabled shipping and tax choice and explain future-order costs, digital delivery and quantity on one card. Extend valuation and summary tests for included and excluded charges, $5 rounding, currency, pending/failed rates, retained destinations, Budsies upgrades and Petsies weighted shipping.
- [ ] 3.3 Share separate shipping and estimated tax values in hints and breakdowns. Remove the combined display branch and rounding row. Test one rounding note on Amount and in Delivery details when rounding increases the value, including with charges excluded. Cover exact multiples, zero tax, conversion and switching to a preset or custom amount.
- [ ] 3.4 Remove the duplicate coverage note. Provide one expandable estimate on Delivery at both widths and keep the balance explanation and edits accessible. Test exact amounts without a calculation, included and excluded estimates, Back, Edit amount and direct return after editing a card, including a changed memorial selection.

## 4. Delivery and submission

- [ ] 4.1 Default to Email it to me with a fixed email field position and separate stored inputs. Update delivery tests to check active-address validation, immediate buyer delivery after a scheduled selection, restored recipient scheduling, Christmas cutoffs, dates and zones.
- [ ] 4.2 Connect regular and mobile bar Add to Cart to the same validated submission. Extend payload tests for one card, personal fields, exact USD amounts, included builder data, independent Petsies answers, no delivery-choice flag, pending lock, rejection and success navigation.
- [ ] 4.3 Keep the breakdown through Delivery when shipping and tax are excluded. In both configurations compare the submitted options with an equivalent Other amount gift: assert identical options and no builder choices carrying the estimated product, quantity or upgrades into the cart, order or email. Verify re-enabling both charges restores builder choices.
- [ ] 4.4 Connect “How to print your card” and `/giftcards/#printing` to one full-size informational dialog without a download screen. Test exactly one link per step: under the card on Personalize, among the card’s links on Amount even before choosing a value, and on Delivery moving between Your email and the card’s links when switching destinations in either direction. Check direct arrival, keyboard dismissal, focus return and retained form state.
- [ ] 4.5 Match the [ticket guide](https://redmine.gorbunov.studio/attachments/download/8135/37510-gift-card-mockup.html) word for word except for using “high-resolution 4 × 6 PNG” in the introduction and first photo-print step. Verify every entry shows the introduction, PDF instructions, four steps for the code-free PNG including writing the code after pickup, the tip, nearby searches, local confirmation and online ordering links. Check all four destinations. Use no feature flag or alternate copy.

## 5. Integration

- [ ] 5.1 Inspect `/giftcards/` in a development browser on Petsies and Budsies. Compare the visible artwork with the [mockup](mockups/gift-card-personalization.html) on desktop and phone across all steps. Check the tablet layout stacks, card height follows each design and the bar stops before Reviews and FAQ. Compare the guide on every step with the [specified size and reading order](specs/gift-card-page-presentation/spec.md#requirement-full-size-printing-guide). Check focus, zoom, short screens, product visibility, recap, errors and email switching.
- [ ] 5.2 Run the affected gift-card suites and the app's `yarn lint`, `yarn type-check`, `yarn test:unit:maintained` and `yarn build` in the UI container. Confirm the shared module remains independent of selling-theme-only assets and the app diff has no gitlink edits.
