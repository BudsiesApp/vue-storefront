# Tasks

## 1. Personalize and navigate

- [ ] 1.1 Build the three named steps, current step, amount guidance, regular and fixed actions and step-one promotion once in `ConstructorPage`, `useConstructor` and `useConstructorCopy` on the Petsies app base. Exercise both existing `ConstructorConfig` objects in the same fixture and event tests. Check initial state, one browser view per visit and that store differences use configuration and slots without a second form or store-name branches.
- [ ] 1.2 Separate name and message controls from delivery validation. Exercise both Next actions with a missing name, valid names alone, session prefill changes, the message limit and unsupported characters. Check no step shortcut skips required fields.
- [ ] 1.3 Move the picker to Personalize. Replace Petsies radios with the [specified checkbox and help text](specs/gift-card-constructor/spec.md#requirement-optional-memorial-answer-for-every-petsies-gift). Test keyboard use, initial and restored order, manual selection, `yes` and `unanswered` across all amount paths, no new `no` answers, legacy cart identity and absence on Budsies.
- [ ] 1.4 On uncheck clear visible and hidden keepsakes, keeping regular choices. Test recalculation of eligibility, shortcut, tax, rounded value and saved codes after direct edit and after rechecking.

## 2. Live preview and layout

- [ ] 2.1 Reuse the existing form controls and styles. Apply the [ticket preview sizes](specs/gift-card-page-presentation/spec.md#requirement-card-stays-available-for-review) to the sticky desktop and full/compact/full mobile card. Adjust preview tests for immediate thumbnails, post-load speculation, exported aspect ratios, placeholders and reuse of the background.
- [ ] 2.2 Provide an enlarged, zoomable preview from each step. Check that a long message, value and design stay identical and closing restores focus and inputs.
- [ ] 2.3 Extend the fixed bottom bar to desktop. Reserve clearance and check both widths share the current value, action, error navigation, disabled states and pending lock with the regular controls.

## 3. Amount and review

- [ ] 3.1 Remove the extra budget subheading. Show “Pick a product to estimate the total.” with photos, descriptions and prices on entry. Explain upgrade costs and the recipient's choice in both upgrade modes. Test no initial value, disabled Amount actions until valid, preset/custom/product switching, retained drafts and bounds on both stores.
- [ ] 3.2 Add the initially enabled shipping and tax choice and explain future-order costs, digital delivery and quantity on one card. Extend valuation and summary tests for included and excluded charges, $5 rounding, currency, pending/failed rates, retained destinations, Budsies upgrades and Petsies weighted shipping.
- [ ] 3.3 Share separate shipping and estimated tax values in hints and breakdowns. Remove the combined display branch and check both configurations for zero tax, conversion and positive-only rounding with fees included and excluded.
- [ ] 3.4 Remove the duplicate coverage note. Provide one expandable estimate on Delivery at both widths and keep the balance explanation and edits accessible. Test exact amounts without a calculation, included and excluded estimates, Back, Edit amount and direct return after editing a card, including a changed memorial selection.

## 4. Delivery and submission

- [ ] 4.1 Default to Email it to me with a fixed email field position and separate stored inputs. Update delivery tests to check active-address validation, immediate buyer delivery after a scheduled selection, restored recipient scheduling, Christmas cutoffs, dates and zones.
- [ ] 4.2 Connect both Add to Cart actions to the same validated submission. Extend payload tests for one card, personal fields, exact USD amounts, included builder data, independent Petsies answers, no delivery-choice flag, pending lock, rejection and success navigation.
- [ ] 4.3 Keep the breakdown through Delivery when shipping and tax are excluded. In both configurations compare the submitted options with an equivalent Other amount gift: assert identical options and no builder choices carrying the estimated product, quantity or upgrades into the cart, order or email. Verify re-enabling both charges restores builder choices.
- [ ] 4.4 Build one informational guide for Personalize, buyer delivery below Your email and `/giftcards/#printing`. Always show “Print the card from your gift card email at home.” Test direct arrival without settings, destination switching, keyboard dismissal and retained state. Check that the guide names no home file type and offers no download screen.
- [ ] 4.5 Build the photo-shop section and use the existing settings getter for `giftCardPrinting.photoShop`. Test absent and false values hide all shop content; true adds it alongside home guidance independently of scheduling. Check separate Google Maps, CVS Photo and Walgreens Photo links, local availability, timing, price, buyer arrangements and payment, use of only the file without the code and writing it in after pickup.

## 5. Integration

- [ ] 5.1 Inspect `/giftcards/` in a development browser on desktop and mobile, starting with Petsies and then Budsies. Compare the [mockup](mockups/gift-card-personalization.html) with the specified behavior. Measure the visible card at 390 px and full desktop width across all steps. Check focus, zoom, short-screen scrolling, product visibility, recap, errors, email switching and fixed-bar clearance. Retain existing typography, colors and controls.
- [ ] 5.2 Run the affected gift-card suites and the app's `yarn lint`, `yarn type-check`, `yarn test:unit:maintained` and `yarn build` in the UI container. Confirm the shared module remains independent of selling-theme-only assets and the app diff has no gitlink edits.
