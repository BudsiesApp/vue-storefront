# Design

## Context

See [proposal.md](proposal.md) for motivation and scope. The existing app [constructor specification](../../specs/gift-card-constructor/spec.md) owns purchase behavior; this change adds presentation and preview parity rather than rebuilding the flow.

The mounted app and theme now contain the merged #37351 constructor: app base `253e1b4184` and theme base `bdec48462` on `37350-gift-cards-page-redesign`. `GiftCardConstructor.vue` already composes the selection, summary, preview, fields, delivery, mobile bar and the two Storyblok blocks. Its current preview places indexed text but does not consume Magento's Christmas profile, punctuation, fonts or fitting rules.

The operator confirmed a separate Budsies staging Storyblok space and write access through the existing local token. Its name/ID has not been supplied. Identify it from the accessible space metadata before writing; do not assume the space currently read by the local storefront is that staging space.

### Design references

- [V5 desktop step 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-2823) and [step 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-4621).
- [V5 mobile step 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-6416) and [step 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-8068).
- [V5 behavior notes](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3627-1757), [step 1 mobile bar](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3656-1860) and [step 2 mobile bar](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3656-1972).

The specs record the confirmed departures: all five catalog designs, conditional buyer email, 240-character message, existing single upgrade switch, amount-only explanations, seasonal kit cutoff and the continuation of the cropped mobile summary. Design screenshots are comparison targets, not replacement card artwork or flattened marketing text.

### Preview contract

Magento #37352 owns the rendering profile and its shared golden fixtures. Its repository is `GorbunovStudio/budsies-store-m2`; the source is [`openspec/changes/i-37352-christmas-gift-card-templates/storefront-contract.md`](https://github.com/GorbunovStudio/budsies-store-m2/blob/486d3ce49d2fb90723c5864d963c012403bc2266/openspec/changes/i-37352-christmas-gift-card-templates/storefront-contract.md), read at revision `486d3ce49d2fb90723c5864d963c012403bc2266`. Implementation sources are `Budsies/GiftCard/Service/ChristmasTextFitter.php`, `Plugin/ChristmasText.php` and `view/base/web/fonts/`.

The exported `render_profile: "budsies-christmas-2026"` identifies that contract. It already specifies field geometry/CSS, matching font revisions, per-field fitting, punctuation and plain-text treatment. The browser implements that contract, not Dompdf's internal baseline compensation.

## Goals / Non-Goals

**Goals:** Reuse the existing purchase state and CMS/widget boundaries. Confine owned code to constructor presentation and the small preview-rendering adaptation needed for email parity.

**Non-Goals:** A new gift-card renderer service, font package, review-data API/cache, CMS framework, scheduler, calculation engine, design-specific ID table or changes to payment/backend contracts. No production operation is part of implementation.

## Decisions

### 1. Extend the existing components and keep purchase state intact

Reuse `useConstructor`, existing Vuex/TaskQueue loading, `useConstructorCopy`, `useConstructorSummary` and the existing validation/submission handles. Restructure `GiftCardConstructor.vue` and its `ConstructorSelection`, `ConstructorSummary`, `ConstructorFields`, `ConstructorDelivery`, `ConstructorMiniSummary` and `ConstructorPreviewPanel` rather than introduce a second page or alternate purchase state.

This is reuse plus small page-owned code (cost rungs 2–4). A second wizard would duplicate already-tested monetary and scheduling behavior. Present commission through the existing selection state as a link; changing its presentation must not change its product identity or remembered plush preferences. Keep catalog-backed current prices while removing regular-price decoration.

Move the existing recap presentation after delivery and before value/action. Retain the same Edit/back and regular/mobile action paths, including first-error navigation and submission locking. Use existing radio, input, select and accordion accessibility behavior instead of visual-only mock controls. Route, metadata and Amasty serialization remain untouched.

### 2. Scope styling and copy at the page boundary

Use the page root and constructor-local SCSS/tokens with the existing Gotham Rounded font and Storefront UI controls. Reuse component styling extension points; do not edit the installed library or global input/brand colors. Keep translated constructor copy in the theme's existing translation resources; marketing copy belongs to Storyblok.

Retain a responsive desktop two-column composition and the mobile order from V5. Desktop step 1 summary and step 2 preview/design column use the reference's sticky behavior. The five-design picker wraps within its column rather than clipping the fifth design or shrinking labels into unreadability. This is the lowest-cost adaptation of the approved four-example layout to Magento's actual list.

Recipient-dependent copy is derived from current personalization in the existing copy composable, including a neutral empty-name form. Use the existing gift-specific message-example distinction; use V5's drawing example for Budsie/commission and corresponding photo/neutral examples for Selfie/amount. Counter formatting changes, not its limit or stored text.

### 3. Compose marketing sections from existing Storyblok primitives

Keep `MBlockStory` and `useStoryblokReadinessTracker` with `gift_cards_page_top` / `gift_cards_page_bottom`. Compose their content using existing page sections, grids/columns, responsive images, headings, text, `collapsible_block` and `reviews`, with page-local presentation classes. These already support configurable layout, artwork, text, editor preview and collapsible FAQ behavior.

The top block owns the hero; the bottom owns How it works, reviews and FAQ. On mobile step 2, suppress the surrounding marketing sections as shown by that frame; desktop step 2 retains them. Prefer responsive presentation over a second CMS copy, preserving the existing story lifecycle/readiness.

Export decorative Christmas artwork and the three illustrations from the approved Figma nodes into durable CMS assets, keeping live text separate. Product, upgrade and kit imagery remain the live site's assets, not screenshots or substitute illustrations. Continue the public Storyblok asset helpers at rendering boundaries for SSR, browser and editor updates. Avoid raw HTML asset sinks: composing existing blocks is cheaper and already meets the CDN policy.

This is primarily CMS configuration/reuse (rungs 1–2), with small page-local styles (4). A new seasonal CMS subsystem or hardcoded marketing sections would add maintenance and would fail no-release replacement. Preserve a staging content export and short publishing instructions with the change's implementation documentation so the release does not depend on a private workstation.

### 4. Keep reviews inside the maintained widget boundary

Reuse the site's Fera integration and Storyblok `reviews` testimonial carousel. Configure the gift-page widget through Fera's supported configuration for five-star Budsies/Selfies reviews and mobile horizontal movement; do not change another placement's shared filters. The production-facing configuration/publication is an operator release step.

Match the surrounding section to V5 and style cards only through supported widget configuration. Native card appearance is explicitly accepted; scraping widget internals or building our own Fera data/rendering pipeline climbs the cost ladder without a required benefit.

Keep the hero's rating line editable in Storyblok for this release. Existing `WebsiteRating` is a Google-review summary, not the Fera rating source requested here. Building another automatic rating feed solely for the optional synchronization would cost more than maintaining this short CMS line; do not mislabel the Google value as synchronized Fera data.

### 5. Adapt the preview once, at its existing data/rendering boundaries

Extend app `GiftCardImage` / `adaptGiftCardImage` to retain the optional exported profile. Reuse `ConstructorPreview` in both steps, including its responsive canvas and reserved first-render size. Branch by the exported profile, not image title, ID, filename or list position; retain the unmarked path without a compatibility migration.

Bundle the four exact Montserrat TTF revisions and OFL license from Magento #37352 as local theme assets. Use their contracted face identities independently of the page's Gotham Rounded. Wait for the required face before measuring/revealing its text; preserve the existing background-only first-render path while waiting, without a fallback-font fit or new font-loading service.

Implement a pure app helper for the contracted text fit, with browser glyph measurement supplied at the preview boundary. Reuse the server's decisions: isolated-glyph advances, largest fitting candidate, whitespace-aware greedy wrapping, baseline size from the space-joined message, and input-order break restoration only when it fits at that same size. Render the resulting line lists as inert text without a second browser wrap. Template geometry, colors and tilt still come from indexed CSS.

This small owned adaptation is rung 4, required because CSS wrapping and the current renderer do not reproduce the server's shrink/break choices. Calling Magento for a generated image per keystroke or adding a shared rendering service would add endpoints, latency and personal-text traffic; forking a text-layout package or patching Dompdf would cost more without meeting parity better.

Use Magento's golden fixtures and identical fonts to keep this implementation aligned. Cover browser text measurement with the real loaded font as well as deterministic helper tests; synthetic width mocks alone cannot prove parity. Unknown balance retains its existing placeholder; the pre-purchase sample code is intentionally not the recipient's eventual real code. The amount and personal fields passed to the cart remain unchanged.

### 6. Evaluate the kit's season without involving delivery

Use the browser's current date expressed in `America/New_York` on page load for the annual October 25–December 15 promotion. Keep the existing step-1-only placement and use a small date helper with boundary tests. Do not reuse the delivery Christmas window: that ends later and follows configured recipient zones.

Because SSR HTML is URL-cached, start with the seasonal promotion hidden until client initialization rather than cache a season-dependent server decision. No scheduler, annually edited year, live countdown or new settings endpoint is needed. This is a page-owned visibility rule, not a shipping-price or delivery-rule change.

## Risks / Trade-offs

- [Widget styling differs] → Accept native Fera card presentation; the section layout, correct live review selection and mobile scrolling remain required.
- [Hero rating can become stale] → Keep it visibly editable with the CMS content; automatic Fera synchronization is deferred rather than replaced by the unrelated Google rating.
- [Fonts/fitting drift from email] → Bundle identical files and compare shared golden outputs and real browser rendering against non-production generated images for every offered design.
- [Profile/font unavailable during initial render] → Retain the correctly proportioned background until font measurement completes. Do not invent a fallback rendering profile or change purchase validation.
- [V5's sample values/text differ from reality] → Live catalog/value/profile data win over printed sample prices, `$154.95` card screenshots, four design labels and `/80` counter.
- [No fee/no expiry is unconfirmed in production] → Frankie confirms the production facts before the operator publishes the FAQ; no expiry/fee setting is changed here.
- [CMS space identity] → Staging access is confirmed; identify the separate staging space before the first write and record its non-secret identifier in the publishing instructions. If accessible metadata cannot distinguish it, ask the operator rather than use the storefront's current read space. Live-space publication remains a separately approved production step.
- [Tab remains open across the kit cutoff] → Visibility is evaluated on page load, without a background timer; a fresh page after the cutoff hides the promotion.

## Migration Plan

1. Keep app and companion theme branches `37353-gift-cards-final-christmas-design` based on and targeting the Epic `37350-gift-cards-page-redesign`. The constructor prerequisite is already merged into that base. Preserve unrelated payment-submodule state.
2. Push both implementation branches and open the companion theme PR so the app's CI selector uses it. The unchanged payment companion remains at the target's normal selection. Do not change CI selection rules or commit unrelated submodule pointers.
3. Use the existing #37352 product images/profile and reindex contract. This change requires no new Magento design settings or API deployment; coordinate the backend prerequisite before testing/releasing its profiled preview.
4. Build the two blocks first in the staging workspace, with the final artwork, FAQ answers and supported Fera widget selection. Check desktop/mobile renders and verify the content team can replace each section with existing blocks.
5. Prepare the final blocks/assets/widget configuration in the live site's space for operator publication. Document story identifiers, assets, widget selection and the staging-to-live transfer procedure without credentials. Frankie confirms FAQ production facts. Do not publish production content as an implementation shortcut.
6. Release the app/theme together after the operator publishes the final content. Keep the previous published story versions available through normal CMS history. Rollback uses the normal coordinated app/theme release and operator-approved restoration of those prior story/widget versions; no database or customer-data migration is introduced.
