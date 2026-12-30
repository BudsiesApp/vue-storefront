# promotion-platform-campaign-synchronization Specification

## Purpose

Protect root hydration while the browser receives the customer's campaign, then keep the banner and product and cart discounts in sync across tabs. Prices and product cards in Storyblok blocks that hydrate later, even those visible at load, also hydrate safely when the campaign adds, changes or removes a discount.

## Requirements

### Requirement: Campaign requests proceed independently of mount

The storefront SHALL start campaign requests at their existing session, login and cart recovery triggers. Each operation SHALL complete for its caller with its existing return value and make the campaign token available for cart creation as soon as the response arrives, without waiting for the app to mount.

#### Scenario: Returning customer needs a second request
- **WHEN** a signed-in customer with a cart and no campaign link receives an empty cart campaign before mount
- **THEN** the storefront starts the follow-up campaign update immediately, even if the app has not mounted
- **AND** the empty response does not replace the server campaign during root hydration

#### Scenario: Cart creation needs an early token
- **WHEN** a campaign response supplies a token before mount and the browser starts cart creation before mount
- **THEN** cart creation uses the received token while the page still uses the server campaign

### Requirement: Root hydration preserves the server campaign

The layout, banner and page content that hydrate during root mount SHALL use the server campaign and its discounts. Campaign responses, including failed requests treated as empty campaigns, and changes from another tab MUST NOT cause a mismatch during root hydration or interrupt root mount. The storefront SHALL keep server-rendered Storyblok blocks visible during page initialization.

#### Scenario: Blocked campaign update on a content page
- **WHEN** a fresh browser session loads `/gift-box/` in development with `active-campaign-update-requests` blocked
- **THEN** the console shows no campaign hydration mismatch warning and the top Storyblok block keeps its server-rendered height throughout page initialization
- **AND** after mount the empty campaign hides the banner and removes campaign discounts

#### Scenario: Customer campaign adds a banner or timer
- **WHEN** the server renders no visible banner or a banner without a timer and the browser receives a campaign adding that missing banner or timer before mount
- **THEN** the app mounts and links work even with development-only hydration checks disabled
- **AND** the new banner or running timer appears after mount

#### Scenario: Customer campaign removes the title and timer
- **WHEN** the server renders a titled countdown and an early campaign supplies a visible description without a title and with the timer disabled
- **THEN** the loaded page shows the new description without the old title or timer

### Requirement: Banner and prices follow the latest campaign

Immediately after root mount the storefront SHALL apply the latest campaign content received across requests and other tabs, including a removal. In content hydrated during root mount, the banner, title, timer and eligible product and cart prices SHALL reflect that campaign under the existing display and pricing rules. Subsequent responses and cross-tab changes SHALL apply immediately.

#### Scenario: Another tab changes the campaign during startup
- **WHEN** an early request completes and another tab then saves a different campaign with discounts before this tab mounts
- **THEN** root hydration completes without a mismatch and the content hydrated during root mount shows the latest saved banner and discounted product and cart prices
- **AND** the earlier response does not overwrite that campaign in storage

#### Scenario: A request completes after an early storage change
- **WHEN** this tab receives a campaign from another tab and then receives a newer request result before mount
- **THEN** the banner and eligible product and cart prices in the content hydrated during root mount reflect the request result

#### Scenario: Campaign changes after mount
- **WHEN** a mounted tab receives a campaign response or a campaign change from another tab
- **THEN** it updates the banner and campaign discounts immediately without navigation or reload

### Requirement: Storyblok prices hydrate after a discount change

Prices in Storyblok rich text and product cards SHALL hydrate without a mismatch when the browser's campaign adds, changes or removes a discount after the server rendered them. Price and badge elements that do not apply MUST NOT be visible or announced by screen readers.

#### Scenario: Campaign adds a discount
- **WHEN** the server renders a full price in a Storyblok block and the campaign adds a discount before the block hydrates
- **THEN** the block hydrates without a mismatch and shows the discounted price, the crossed-out regular price and, on a product card, the discount badge

#### Scenario: Campaign removes a discount
- **WHEN** the server renders a discounted price in a Storyblok block and the campaign removes the discount before the block hydrates
- **THEN** the block hydrates without a mismatch and shows only the full price

### Requirement: Clearing storage resets promotions without disabling later saves

When another tab clears `localStorage`, the receiving tab SHALL clear its campaign token, last closed banner version and production spot countdown expiration immediately, unless storage holds a newer value when the clear event arrives. It SHALL clear campaign content and both sets of campaign discounts under the same condition, at the same mount boundary as any other campaign change, without errors or loss of subsequent persistence.

#### Scenario: Clear supersedes pending content
- **WHEN** another tab clears storage after this tab receives a campaign but before it mounts
- **THEN** this tab uses the server campaign during root hydration and finishes mounting without a visible banner or active campaign discounts
- **AND** the pending campaign does not return to storage

#### Scenario: Clear event arrives after a newer save
- **WHEN** another tab clears storage and this tab saves a newer campaign before the clear event arrives
- **THEN** this tab keeps the newer campaign, its token and its discounts, matching storage

#### Scenario: Clear and save again in a mounted tab
- **WHEN** another tab clears storage while this tab has campaign data and discounts
- **THEN** this tab immediately clears all campaign data, hides the banner and removes campaign discounts from product and cart prices without a console error
- **AND** it saves a subsequent campaign and a later banner dismissal to storage without a reload
