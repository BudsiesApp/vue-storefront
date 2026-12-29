# Spec Delta

## MODIFIED Requirements

### Requirement: Store-specific social profiles

Each storefront SHALL use only the active Store View's `social_profile` catalog data. It SHALL show a profile when `is_enabled` is true and the network is `youtube`, `facebook`, `instagram`, `x`, `pinterest`, `tiktok`, or `linkedin`. The storefront SHALL use the destination Magento exports without checking its presence, format or protocol, and SHALL order profiles by ascending `position`, then ascending `id`. The storefront MUST NOT fall back to hardcoded links or call social-network APIs.

#### Scenario: Store View and order determine the links
- **WHEN** the active Store View's catalog contains several profiles with distinct or tied positions
- **THEN** the footer links to that Store View's eligible profiles in ascending position and, for ties, ascending ID order

#### Scenario: LinkedIn is enabled without a count
- **WHEN** the active Store View has an enabled `linkedin` profile after X with a null count
- **THEN** the desktop and mobile footers show its URL after X without a count or person icon
- **AND** homepage Organization `sameAs` includes the same URL in the same position

#### Scenario: A Website has no enabled LinkedIn profile
- **WHEN** LinkedIn is absent or disabled for the active Store View, even if another Website has enabled it
- **THEN** its footer and homepage Organization `sameAs` retain only the other eligible profiles in their existing order

#### Scenario: Ineligible profiles do not make links
- **WHEN** the catalog contains a disabled profile or a profile on an unknown network alongside eligible profiles
- **THEN** the footer skips those profiles and still displays the eligible ones

#### Scenario: No eligible profiles
- **WHEN** no profiles are eligible, including when the catalog returns an empty list
- **THEN** the footer has no social block, heading or space reserved for it
- **AND** Budsies and Budsies Education omit the whole desktop Social column, and Stuffed Animal Pros omits the social list item

### Requirement: Accessible social links

Each shown profile SHALL have one operable link per visible layout, with the network icon and any visible count and its person icon inside the link. Both icons SHALL be decorative. Links SHALL open in a new tab with `rel="noopener noreferrer"`, be reachable in visual order by keyboard, and show a visible focus outline around the whole link. User-facing wording SHALL use theme translations.

#### Scenario: An accessible name identifies the network
- **WHEN** a visitor encounters a link for any supported network
- **THEN** the accessible name SHALL contain the brand, the network label, any visible count verbatim with its noun (`subscribers` for YouTube; `followers` for the others), and a new-tab announcement
- **AND** network labels SHALL be YouTube, Facebook, Instagram, X, Pinterest, TikTok and LinkedIn; X MUST NOT appear as Twitter

#### Scenario: Keyboard and assistive technology identify the same link
- **WHEN** a visitor tabs through visible profiles whose Instagram and YouTube counts are `214K` and `1.2K`, respectively
- **THEN** each receives focus once in display order, the outline surrounds the network icon and count row, and its accessible name includes the brand, network, `214K followers` or `1.2K subscribers`, and the new-tab announcement
- **AND** neither icon adds an announcement or a separate focus stop, and no hidden or empty social link receives focus

#### Scenario: An undisplayed count is not announced
- **WHEN** a profile's count is zero, hidden or unavailable
- **THEN** the accessible name announces the brand, network and new-tab behavior without count text or a count noun
