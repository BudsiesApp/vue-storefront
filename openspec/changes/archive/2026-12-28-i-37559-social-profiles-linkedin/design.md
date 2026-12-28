# Design

## Context

The Vue Storefront API passes `social_profile` documents through from the configured Store View. `normalizeSocialProfiles` filters by `is_enabled` and `Object.values(SocialNetwork)`, formats counts and sorts the result. The theme reads this list for the footer, Social Profiles blocks and homepage Organization `sameAs`.

## Goals / Non-Goals

Make LinkedIn eligible through the existing data flow. Keep URLs, visibility and ordering in Magento. Leave fetching, caching, Storyblok settings and layout unchanged.

## Decisions

Add `LinkedIn = 'linkedin'` to `src/modules/social-profiles/types/SocialNetwork.ts`. This includes the URL in `sameAs` even with a null count. A hardcoded footer link would bypass Magento and leave the other consumers out of sync. The companion `vsf-capybara` change supplies both icons and the accessible label.

## Risks / Trade-offs

- The theme keys its icon and name maps by the enum → build the app and theme changes together. Use matching ticket branches for PR checks. A build with only one change can have missing map entries or an unknown enum member.
- The existing grid switches to three columns below 390px when a sixth profile exists → Budsies and Budsies Education show two rows of three; Stuffed Animal Pros keeps one row of two. Seven profiles would leave the last icon alone. The block spec previously described only six; no CSS change is needed.

## Migration Plan

The `petsies-theme` app serves Petsies, Budsies, Budsies Education and Waggables. Carry the app change into `bulkorders-theme` for Stuffed Animal Pros and pair each build with its updated theme. Magento and the storefront may deploy in either order. Add the two Website profiles only after both are live, as described in the Magento change. Roll back app and theme together; the prior app skips `linkedin`.
