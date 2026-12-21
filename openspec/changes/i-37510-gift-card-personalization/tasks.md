# Tasks

## 1. Personalize and navigate

- [ ] 1.1 Build the three named steps, current step, amount guidance, regular and fixed actions and step-one promotion once in `ConstructorPage`, `useConstructor` and `useConstructorCopy` on the Petsies app base. Exercise both existing `ConstructorConfig` objects in the same fixture and event tests. Check initial state, one browser view per visit and that store differences use configuration and slots without a second form or store-name branches.
- [ ] 1.2 Separate name and message controls from delivery validation. Exercise both Next actions with a missing name, valid names alone, session prefill changes, the message limit and unsupported characters. Check no step shortcut skips required fields.
- [ ] 1.3 Move the design picker and Petsies memorial controls into Personalize. Update the existing memorial and design tests for first render, manual selection, Yes/No/unanswered across amount paths, clearing keepsakes, and absence on Budsies.

## 2. Live preview and layout

- [ ] 2.1 Reuse the existing form controls and styles. Place the shared live preview beside each step and use the full/compact/full mobile sizes. Adjust the image and preview tests for immediate thumbnails, post-load speculation, placeholder changes and reuse of the selected background.
- [ ] 2.2 Provide an enlarged, zoomable preview from each step. Check that a long message, value and design stay identical and closing restores focus and inputs.

## 3. Amount and review

- [ ] 3.1 Show the catalog groups with photos, descriptions and prices on entry. Update selection tests for no initial value, disabled Amount actions until valid, preset/custom/product switching, retained drafts and applicable bounds on both stores.
- [ ] 3.2 Add the initially enabled shipping and tax choice and explain future-order costs, digital delivery and quantity on one card. Extend valuation and summary tests for included and excluded charges, $5 rounding, currency, pending/failed rates, retained destinations, Budsies upgrades and Petsies weighted shipping.
- [ ] 3.3 Update the Delivery recap, store balance explanation and edit actions. Extend recap tests for exact amounts, expandable mobile estimates, Back, Edit amount and direct return after editing a card, including a changed memorial selection.

## 4. Delivery and submission

- [ ] 4.1 Default to Email it to me with a fixed email field position and separate stored inputs. Update delivery tests to check active-address validation, immediate buyer delivery after a scheduled selection, restored recipient scheduling, Christmas cutoffs, dates and zones.
- [ ] 4.2 Connect both Add to Cart actions to the same validated submission. Extend payload tests for one card, personal fields, exact USD amounts, included builder data, independent Petsies answers, no delivery-choice flag, pending lock, rejection and success navigation.
- [ ] 4.3 Keep the breakdown through Delivery when shipping and tax are excluded. In both configurations compare the submitted options with an equivalent Other amount gift: assert identical options and no builder choices carrying the estimated product, quantity or upgrades into the cart, order or email. Verify re-enabling both charges restores builder choices.

## 5. Integration

- [ ] 5.1 Inspect `/giftcards/` in a development browser on desktop and mobile, starting with Petsies and then Budsies. Use the [mockup](mockups/gift-card-personalization.html) for interactions and layout. Check focus, sticky preview, zoom, short-screen scrolling, product visibility, recap, errors, email switching and fixed-bar clearance. Verify each theme keeps its existing typography, colors and controls; leave minor stylistic differences alone.
- [ ] 5.2 Run the affected gift-card suites and the app's `yarn lint`, `yarn type-check`, `yarn test:unit:maintained` and `yarn build` in the UI container. Confirm the shared module remains independent of selling-theme-only assets and the app diff has no gitlink edits.
