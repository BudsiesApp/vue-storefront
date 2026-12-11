# Proposal

## Why

Christmas buyers need to give a plush, Specialty Commission or amount without guessing its value. Bring the gift card constructor to approved V5 behavior while retaining catalog, Magento and cart integrations.

## What Changes

- Keep Budsies `/giftcards/` as a responsive two-step constructor with product metadata and Storyblok content.
- Use gift-card-constructor naming, distinct from the separate future product. Keep route name `gift-cards`; publish renamed `gift_cards_page_top`/`gift_cards_page_bottom` content before release.
- Offer catalog-backed Budsie, Selfie and commission, plus fixed $50/$100/$150 or whole-dollar Other amounts. Amount gifts omit product configuration/choices and never wait for rates.
- Value products in USD cents with independent country maximum goods/shipping taxes, one cent tax ceiling and final $5 rounding. Show aggregate upgrades, combined Shipping & taxes and positive-only rounding; exclude campaigns.
- Display two decimals with normal currency conversion, accepting minor-unit row gaps. Preview/cart input remain USD.
- Show live card previews in both steps. Step 1 replaces the summary photo, without captions, and remains visible with an unknown-value placeholder from first render except on selected-product catalog failure. Keep step 2 unchanged and remove coverage text everywhere.
- Add conditional buyer-email delivery, immediate/default, seasonal Christmas and chosen-date delivery. Christmas uses each offered zone's October 25–December 25 window and never submits a passed season.
- Retain in-page choices, quantity 1–5, one upgrades switch, assigned designs, 240-character messages and existing cart identity. Add editable recap/back paths, mobile action bar/preview jump and a step-1-only kit link.
- Require #37352's $2,100 maximum/reindex and existing builder-choice/settings support, plus #37441 rates through the existing API pass-through. Magento presets stay unchanged.

[Figma V5](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-2823) and [behavior notes](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3627-1757) are functional references. Operator decisions retain 240 characters, one upgrade switch and conditional Your email. Unrelated copy/visual/CMS design stays #37353/Storyblok; template names/assignment stay in Admin.

## Capabilities

### New Capabilities
- `gift-card-constructor`: Selection, valuation, preview, personalization, delivery and cart integration.

### Modified Capabilities
- `cart-item-pricing`: Catalog-only constructor valuation without changing ordinary campaign-aware prices.

## Impact

- App gift-card module and existing shared Amasty cart integration; companion theme page/components, translations and tests. Payment remains unchanged.
- Existing API shipping/tax pass-through and Magento #37352/#37441 contracts; no new API, persistence, scheduler or dependency.
- Coordinated code/content release with the renamed Storyblok blocks. Magento source and production operations remain outside this change.
