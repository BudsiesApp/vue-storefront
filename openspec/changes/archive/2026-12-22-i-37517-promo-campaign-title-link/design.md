# Design

## Context

All five theme layouts mount the app's `src/modules/promotion-platform/components/Banner.vue`. Both app branches share this component. `parseResponseData()` keeps the complete countdown object from the selected campaign, whether it came from the default index or a direct Magento response. The title already renders separately from the timer and the rich-text description.

## Goals / Non-Goals

Use the selected banner as the only source of the destination. Leave campaign selection, caching, timers, dismissal, image banners, discounts and coupon handling intact. There is no new-tab option, click tracking or HTML title support.

## Decisions

**Extend the existing type.** Add `title_url?: string` to `CountdownBanner` alongside `title: string`. Magento validates the destination on save and omits the field when cleared. Read it reactively from `bannerContent` so a campaign switch also replaces or removes the link. Copying it into separate state would require synchronizing two values.

**Use a native link for both destination forms.** Keep the existing `v-if="title"` condition, title position and `._title` styling. Inside that condition, bind `title_url` directly to an anchor's `href` when present. Otherwise render the plain title. Interpolate the original title as text in both cases. A native anchor supports keyboard activation, current-site paths and absolute addresses in the same tab, without router-specific handling or a click listener. Never send the title through the description's `v-html` or coupon processing.

**Scope the styling to the title.** Underline the anchor and use the same configured text color as the plain title. Keep the timer and controls outside the anchor. Description link styles are scoped to `._content` and do not reach the title.

## Risks / Trade-offs

- Native navigation can reload the page for a site path. This matches ordinary banner links and preserves browser handling of queries and fragments.
- Cached campaigns can omit the field. The plain title remains usable until the next campaign refresh; no cache migration is necessary.

## Migration Plan

Release the shared UI change through `petsies-theme` for Petsies, Budsies, Budsies Education and Waggables, with normal app propagation to `bulkorders-theme` for Bulk Orders. No theme submodule change is needed. Either deployment order works: older UI clients ignore `title_url`, and the updated UI accepts its absence. Rolling back the UI restores plain titles.
