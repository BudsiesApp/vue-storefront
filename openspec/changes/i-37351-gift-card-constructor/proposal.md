# Proposal

## Why

Christmas buyers need to give a plush, a Specialty Commission or an amount without guessing how much the recipient will need. Bring the existing gift card constructor to the approved V5 functional behavior before the Christmas peak, retaining its catalog, Magento and cart integrations.

## What Changes

- Keep the Budsies two-step constructor at `/giftcards/`, between its existing Storyblok slots. Add catalog-backed Specialty Commissions, fixed storefront $50/$100/$150 amount choices and whole-dollar Other amount. All amount choices use Magento's existing open-amount path; product 740's Magento presets are neither consumed nor changed.
- Use gift-card/gift-card-constructor naming throughout the VSF app, theme, API, tests and translations, distinct from the separate future product. Use page/component `GiftCardConstructor`, root class/readiness key `gift-card-constructor`, chunk `vsf-gift-card-constructor` and Storyblok slugs `gift_cards_page_top`/`gift_cards_page_bottom`. Keep `/giftcards/` and route name `gift-cards`; both renamed CMS blocks must exist and be published before release.
- Calculate product gifts in USD cents: quantity × catalog product/upgrades + shipping + independently calculated maximum goods/shipping tax, tax rounded up to a cent, then total rounded up to the next $5. Show cents, one Shipping & taxes row, one aggregate Popular upgrades row and a positive-only rounding difference.
- Amount gifts show only their amount: no product controls, shipping/tax/upgrades/rounding rows or associated wording in either summary or mobile bar. They neither require rates nor send builder choices. Returning to a product restores its in-page configuration.
- Show the selected design preview in both steps with live value and per-field placeholders until personalized. Step 1 is one summary block: Your gift heading, card preview replacing the product photo, then breakdown, value and Next, in the desktop right panel or the mobile block after the options. Render its selected design even in SSR, rates-loading/failure, unshippable and invalid/empty Other states, with a value placeholder until known. Show no summary product photo or separate preview captions. Only selected-product catalog failure may hide it with the summary. Keep step 2 unchanged. Remove generated coverage text everywhere. Add a step-1-only Creativity Kit link to `/gift-box/`.
- Add conditional Email it to me / Your email behavior without changing the order confirmation email. Default delivery to Right after checkout; offer Christmas morning on page load only while at least one offered zone is in its local October 25 00:00–December 25 delivery-time window. Its label/payload use the December 25 ending that window, never a passed Christmas. Outside the window, including New Year, keep immediate delivery and Pick a date; a valid December 25 can still be picked explicitly.
- Add a step 2 back link, editable recap for all gift kinds, mobile fixed value/action bar sharing the normal buttons' validation, and a mobile link to the preview.
- Preserve catalog-only pricing (no campaigns), quantity 1–5 with a silent maximum, one switch for both plush upgrades, all Magento-assigned designs, 240-character messages, existing cart flow and stable builder-choice/scheduled-mode identity.
- Require only product 740's open-amount maximum $2,100 as #37352 release data for this round, with reindexing. Presets need no data change or export. No change to #37441's shipping/tax endpoint is needed.

The functional reference is [Figma V5](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-2823) and its [behavior notes](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3627-1757). Operator decisions override its outdated 80-character counter, individual-upgrade note and always-visible buyer email: keep 240, one upgrade switch, and show Your email only when emailing the card to the buyer. Copy, visual styling, template naming/assignment and surrounding CMS design are not transferred by this change; #37353/Storyblok and Magento Admin own them.

## Capabilities

### New Capabilities

- `gift-card-constructor`: Budsies product/amount selection, cent-based valuation, preview, personalization, delivery and cart integration.

### Modified Capabilities

- `cart-item-pricing`: Keep constructor product/upgrade valuation catalog-only, with cents rather than upward-rounded units; ordinary campaign-aware product/cart prices remain unchanged.

## Impact

- App: `src/modules/gift-card` catalog/money/Amasty helpers and tests; preserve existing cart checksum, reconciliation and quantity-only update behavior.
- Theme `vsf-capybara` at `src/themes/petsies-capybara`: `GiftCardConstructor.vue`, constructor components/composables, translations and tests. The app CI builds this companion ticket branch; payment remains unchanged.
- Companion `vue-storefront-api`: existing store-scoped, uncached `/api/ext/budsies/shipping-and-tax-rates` pass-through and cart options transport remain unchanged; the existing ticket PR is still a release dependency.
- Magento is read-only for this ticket. Consume the #37352 storefront contract and #37441 rates endpoint as implemented; no new API, persistence, scheduler or dependency is planned.
