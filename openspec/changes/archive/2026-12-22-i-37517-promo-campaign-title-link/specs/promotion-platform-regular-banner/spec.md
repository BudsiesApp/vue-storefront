# Spec Delta

## ADDED Requirements

### Requirement: Optional link on the selected campaign title

Every storefront showing the top Promotion Platform banner SHALL render the entire title as one underlined link in the configured banner text color when `campaignContent.countdown.title_url` is present. Activating the link SHALL open the supplied site path or full web address in the same tab. The title SHALL remain plain text and the link SHALL exclude the timer, description and controls.

#### Scenario: Default campaign links to a site path
- **WHEN** a shopper activates the title of a timer-enabled default banner with `title_url` set to `/christmas-sale/`
- **THEN** the current tab opens `/christmas-sale/` on the current storefront
- **AND** the timer remains separate from the link

#### Scenario: Campaign link or cart selects a banner without a timer
- **WHEN** a campaign link or cart selects a timer-disabled banner with `title_url` set to `https://example.org/offers?ref=winter#sale`
- **THEN** the entire title is an underlined link in the banner text color and no timer appears
- **AND** activating the link opens that exact address in the current tab

#### Scenario: The title contains special characters
- **WHEN** the banner supplies the title `Gifts < $50 & More` and a destination
- **THEN** the link text reads `Gifts < $50 & More` and the title contributes no markup

### Requirement: Unlinked campaign titles remain compatible

The storefront SHALL display the existing title without a link when the selected banner omits `title_url`. A banner without a title SHALL continue to show no title or title link.

#### Scenario: Older campaign data or cleared destination
- **WHEN** the selected banner omits `title_url`
- **THEN** the title is plain, unlinked text even if the previous campaign had a linked title
- **AND** links and coupon shortcuts in the description retain their existing behavior
