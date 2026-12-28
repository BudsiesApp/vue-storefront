# Proposal

## Why

The storefront filters out `linkedin`. Even after Magento accepts it, that filter would keep the former Budsies, Budsies Education and Stuffed Animal Pros links out of the footer.

## What Changes

- Include enabled LinkedIn profiles in the active Store View's ordered list for the footer, existing Storyblok Social Profiles blocks and homepage Organization `sameAs`.
- Recognize the accessible label “LinkedIn” and clarify how the existing narrow-screen layout handles six or more profiles.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `storefront-social-profiles`: Include LinkedIn in the supported networks and accessible labels across storefronts.
- `storyblok-social-profiles`: Cover LinkedIn in both icon sets and correct the documented wrapping threshold now that seven networks are possible.

## Impact

The social profiles module needs the new network code. The companion theme supplies its icons and label. The Vue Storefront API, Storyblok content and settings, page cache and homepage schema code stay unchanged.
