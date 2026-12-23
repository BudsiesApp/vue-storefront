# Spec Delta

## MODIFIED Requirements

### Requirement: Optional link on the selected campaign title

Every storefront showing the top Promotion Platform banner SHALL render the entire title as one underlined link in the configured banner text color when `campaignContent.countdown.title_url` is present. Activating the link SHALL open the supplied site path or full web address in the same tab, from any storefront page. A site path that matches the address of a storefront page, including its letter case, SHALL open that page on the current storefront without a page reload. A full web address SHALL open exactly as supplied. The title SHALL remain plain text and the link SHALL exclude the timer, description and controls.

#### Scenario: Default campaign links to a site path
- **WHEN** a shopper activates the title of a timer-enabled default banner with `title_url` set to `/christmas-sale/`, on the homepage or on a nested page such as `/selfies-services/`
- **THEN** the current tab opens `/christmas-sale/` on the current storefront without a page reload
- **AND** the timer remains separate from the link

#### Scenario: Campaign link or cart selects a banner without a timer
- **WHEN** a campaign link or cart selects a timer-disabled banner with `title_url` set to `https://example.org/offers?ref=winter#sale`
- **THEN** the entire title is an underlined link in the banner text color and no timer appears
- **AND** activating the link on the homepage or on a nested page opens that exact address in the current tab

#### Scenario: The title contains special characters
- **WHEN** the banner supplies the title `Gifts < $50 & More` and a destination
- **THEN** the link text reads `Gifts < $50 & More` and the title contributes no markup
