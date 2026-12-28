# Design

## Context

See [proposal.md](proposal.md) for motivation and scope. The existing app [constructor specification](../../specs/gift-card-constructor/spec.md) owns purchase behavior; this change adds presentation and preview parity rather than rebuilding the flow.

The mounted app and theme now contain the merged #37351 constructor: app base `253e1b4184` and theme base `bdec48462` on `37350-gift-cards-page-redesign`. `GiftCardConstructor.vue` already composes the selection, summary, preview, fields, delivery, mobile bar and the two Storyblok blocks. Its current preview places indexed text but does not consume Magento's Christmas profile, punctuation, fonts or fitting rules.

The staging Storyblok space is `240095`, “Budsies - Staging”, already read by the local storefront. The marketing sections were first built there as Storyblok content (decision 3, superseded); that content and its export stay as the starting point for the follow-up Epic #37452. This change writes no further Storyblok content.

### Design references

- [V5 desktop step 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-2823) and [step 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-4621).
- [V5 mobile step 1](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-6416) and [step 2](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3624-8068).
- [V5 behavior notes](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3627-1757), [step 1 mobile bar](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3656-1860) and [step 2 mobile bar](https://www.figma.com/design/CELJ4HMDBuyOpstG330W60/Petsies-and-Budsies-Emails?node-id=3656-1972).

The deltas specify lasting behavior rather than this release's exact Christmas copy, artwork, colors or visual composition. The V5 references remain the delivery's design source, and the current build, tuned through the operator's feedback rounds, is the approved result for the marketing sections; layout departures are documented below. Design screenshots are comparison targets, not replacement card artwork or flattened marketing text.

### Preview contract

Magento #37352 owns the rendering profile and its shared golden fixtures. Its repository is `GorbunovStudio/budsies-store-m2`; the source is [`openspec/changes/i-37352-christmas-gift-card-templates/storefront-contract.md`](https://github.com/GorbunovStudio/budsies-store-m2/blob/486d3ce49d2fb90723c5864d963c012403bc2266/openspec/changes/i-37352-christmas-gift-card-templates/storefront-contract.md), read at revision `486d3ce49d2fb90723c5864d963c012403bc2266`. Implementation sources are `Budsies/GiftCard/Service/ChristmasTextFitter.php`, `Plugin/ChristmasText.php` and `view/base/web/fonts/`.

The exported `render_profile: "budsies-christmas-2026"` identifies that contract. It already specifies field geometry/CSS, matching font revisions, per-field fitting, punctuation and plain-text treatment. The browser implements that contract, not Dompdf's internal baseline compensation.

## Goals / Non-Goals

**Goals:** Reuse the existing purchase state and the existing reviews widget boundary. Confine owned code to constructor presentation and the small preview-rendering adaptation needed for email parity.

**Non-Goals:** A new gift-card renderer service, font package, review-data API/cache, CMS framework, scheduler, calculation engine, design-specific ID table or changes to payment/backend contracts. No production operation is part of implementation.

## Decisions

### 1. Extend the existing components and keep purchase state intact

Reuse `useConstructor`, existing Vuex/TaskQueue loading, `useConstructorCopy`, `useConstructorSummary` and the existing validation/submission handles. Restructure `GiftCardConstructor.vue` and its `ConstructorSelection`, `ConstructorSummary`, `ConstructorFields`, `ConstructorDelivery`, `ConstructorMiniSummary` and `ConstructorPreviewPanel` rather than introduce a second page or alternate purchase state.

This is reuse plus small page-owned code (cost rungs 2–4). A second wizard would duplicate already-tested monetary and scheduling behavior. Present commission through the existing selection state as a link; changing its presentation must not change its product identity or remembered plush preferences. Keep catalog-backed current prices while removing regular-price decoration.

Move the existing recap presentation after delivery and before value/action. Retain the same Edit/back and regular/mobile action paths, including first-error navigation and submission locking. Use existing radio, input, select and accordion accessibility behavior instead of visual-only mock controls. Route, metadata and Amasty serialization remain untouched.

### 2. Scope styling and copy at the page boundary

Use the page root and constructor-local SCSS/tokens with the existing Gotham Rounded font and Storefront UI controls. Reuse component styling extension points; do not edit the installed library or global input/brand colors. Keep translated constructor and marketing-section copy in the theme's existing translation resources.

Retain a responsive desktop two-column composition and the mobile order from V5, keeping desktop columns in normal flow as in the existing constructor. Do not add desktop sticky behavior: it is not required for this visual refresh, and an oversized summary must not obstruct Next on short screens. The five-design picker wraps within its column rather than clipping the fifth design or shrinking labels into unreadability. Display complete Admin titles with wrapping rather than shortening, renaming or ellipsizing them; title edits remain catalog data changes, not frontend releases. This is the lowest-cost adaptation of the approved four-example layout to Magento's actual list.

Recipient-dependent copy is derived from current personalization in the existing copy composable, including a neutral empty-name form. This release uses the approved V5 message examples, amount explanation and commission line, with the confirmed gift-specific variants; their exact wording is delivery copy rather than an archived behavior contract. The delivery label reflects Magento's configured time. Counter formatting changes, not its limit or stored text.

### 2a. Keep field feedback and spacing changes local

Adjust the existing `ConstructorSelection` layout so the custom amount input/error does not determine the price chips' height. In `ConstructorFields`, reuse the existing validation interaction metadata and shared submit path to show a newly revealed Your email required error only after blur or Add to Cart, following the existing Other amount feedback pattern. This changes feedback timing, not required-email validation or any global validation mode.

Adapt `ConstructorDelivery` locally to accommodate the full Magento time-zone label and mobile detected marker beside the existing dropdown arrow. Keep Magento's labels rather than introduce a display-name mapping or change the shared select.

The shared select scrolls its selected option into view before it has sized its list, so on a first open an unbounded country list scrolls the whole page to that option. The page bounds its own selects' lists with CSS instead of changing the shared select. Because the list still changes size, and on mobile may flip upward, after that first scroll, a small page helper then returns the page to where it was and scrolls only as far as the selected option and the whole list need. The shared fix belongs in the Storefront UI fork. The message field grows with its text through a small height update in `ConstructorFields`, because `field-sizing: content` is not yet supported by every browser the site serves. Selected states change only colours, never a control's size or offset; content that a selection shows or hides still appears or goes as before. The focus rings of the product cards and the design thumbnails follow `:focus-visible`, because a pointer click also focuses the hidden radio. The card preview requests a double-size image from the image resizer for high-density screens through `srcset`, since it is laid out at the template's size and Magento's originals are larger. A field error shows without moving anything: each text field, the time-zone select, the delivery date and Other amount keep a line for their error below the field, in the flow (two lines for Other amount on mobile, where it wraps). Only an error that wraps beyond its kept line, for example on a narrow screen or with larger text spacing, pushes the content below down; it never covers the next field. The unprintable-character note takes its field's error line, since a field never shows both at once, so only the note's further lines push the content below; that is accepted because the note is rare and appears while the buyer is typing in that field. Under the message box, which keeps no error line, the note moves the counter and the content below. Your email shows in Recipient email's place rather than after Your name, so ticking "Email it to me instead" swaps one field for another of the same height; the two fields are keyed so they never share validation state. Tab order and the first-error scroll follow this order, as they follow the page order everywhere else. The commission link is an inline block with vertical margin, so its selected outline and keyboard focus ring stay clear of the line above in both states.

Keep fixed-bar clearance at the end of all rendered page content rather than after the constructor, so the Creativity Kit and How it works retain ordinary section spacing. Remove the hidden-answer spacing from closed FAQ rows through the FAQ section's own styling of the shared accordion's extension points, preserving open-answer spacing and the shared accordion. These are small page-owned adaptations (rung 4); redesigning shared controls or CMS schemas costs more and is outside this change.

Retain the accepted differences from V5: the FAQ chevron and the flat green section backgrounds without paper texture stay as built, because the operator reviewed and tuned the page with them; Magento's full time-zone labels stay because V5's short names would need a mapping of Magento's data. These are explicit exceptions to V5, not remaining redesign work.

### 3. Render the marketing sections as page code until Storyblok can carry them

The hero, How it works, the reviews section and the FAQ are theme components of the page (`components/gift-card-constructor/GiftCards*.vue`): the hero above the constructor, the other three below it. Their copy is in the theme's translation resources and their artwork, exported from the approved Figma nodes, in the theme's assets as CSS backgrounds of decorative elements hidden from assistive technology.

The artwork ships as AVIF at the exports' full dimensions (2× density), encoded at quality 55 with 4:4:4 chroma, about the size the former Storyblok image pipeline served (AVIF quality 55): the hero photo and desktop decoration, the page's LCP images at 375 and 1440 px, are 14 KB and 36 KB instead of 230 KB and 163 KB as PNG. Full chroma keeps the thin coloured lines of the decorations sharp for about 15% more bytes than 4:2:0. Every browser in the project's browserslist decodes AVIF, so there is no PNG fallback; the PNG sources are the Figma nodes listed in `storyblok/README.md`, attached to #37452. Two small app changes make this work: the webpack asset rule accepts `.avif`, and the production static server registers the `image/avif` type, which Express 4's file server predates and would otherwise send as `application/octet-stream`. Desktop/mobile copy variants use the site's `desktop-only` / `mobile-only` classes. The FAQ uses the shared `MExpandableSection` accordion and its styling variables. Product, upgrade and kit imagery remain the live site's assets. On mobile step 2 the sections are hidden, as that frame shows; desktop step 2 keeps them.

This supersedes the first decision, which composed the sections from existing Storyblok primitives in `gift_cards_page_top` / `gift_cards_page_bottom` and styled them through their `css_classes` in a page stylesheet (`pages/gift-card-constructor/_stories.scss`). That stylesheet made a page depend on class names set in CMS content, and the comparison of current Storyblok capabilities against the design (ticket analysis, 2026-12-11) showed the blocks cannot express the section decorations behind content, mobile spacing and alignment, heading sizes, card styling or a boxed accordion. The operator chose page code for this release and the follow-up Epic #37452 to add those capabilities to Storyblok as reusable block options and move these sections back. Until then, changing a section's copy, artwork or order is a code release, and the seasonal swap in January is one too. The stories already built in staging and their export in this change's `storyblok/` folder are not read by the page; they remain the starting point for #37452.

Page code is cheaper than the six CMS capabilities (rung 4 against a cross-cutting CMS extension) and keeps the approved look exactly. It removes the story fetches from the page, so readiness no longer waits for them: the page reports itself rendered once it mounts in the browser, as other pages without stories do.

### 4. Keep reviews inside the maintained widget boundary

Reuse the site's Fera integration through the existing `reviews` block component (`components/storyblok/Reviews.vue`), rendered by the reviews section with `testimonial_carousel`, exactly as configured today. Its current selection and card appearance are the approved outcome. Do not add gift-page filters or a new widget, change Fera branding, restyle its cards, or alter any shared widget settings.

Match only the surrounding section and `/reviews/` link to V5. This is existing-code reuse (rung 2), with no Fera account access. The block has no per-placement product/rating filter, and `/reviews/` shares the same widget type; changing its dashboard selection would affect other pages. A custom review pipeline or widget-instance extension adds cost for an explicitly excluded outcome.

Keep the hero's V5 rating line as translated text for this release; it changes with a code release until #37452 returns it to Storyblok. Considered the existing Fera `overall_rating_banner`: it supplies a live rating without a new feed (rung 1), but embeds the widget's own presentation rather than the specified live-text hero line. Choose the exact hero presentation and defer optional automatic synchronization instead of adding or restyling a rating widget. Existing `WebsiteRating` is a Google-review summary and is not a substitute for the Fera value.

The local Fera public key is empty, so local verification covers the existing `data-fera-widget="testimonial_carousel"` container, section layout and link. Do not fake real reviews or change shared configuration to make that check render. Release verification on an environment with the existing Fera integration enabled establishes the live widget output.

### 5. Adapt the preview once, at its existing data/rendering boundaries

Extend app `GiftCardImage` / `adaptGiftCardImage` to retain the optional exported profile. Reuse `ConstructorPreview` in both steps, including its responsive canvas and reserved first-render size. Branch by the exported profile, not image title, ID, filename or list position; retain the unmarked path without a compatibility migration.

Ship lossless WOFF2 conversions of the four exact Montserrat source revisions from Magento #37352, with the OFL license beside them in the theme's `assets/fonts/gift-card/`. Their source checksums, conversion command and replacement procedure, and the manual preview-against-Magento comparison, are lasting documentation in the app's [`docs/gift-card-christmas-preview.md`](../../../docs/gift-card-christmas-preview.md), not documents among the theme's source files. For this change, the conversion was checked as lossless (every table except the reconstructed `glyf`/`loca`/`head` byte-identical, glyph set, outlines and `hmtx` advances unchanged), and the comparison was run against Magento-generated images for all five designs with that document's inputs. Preserve all glyphs and metrics without subsetting; use TTF fallback only if a supported browser needs it. Serving the four original TTFs by default would transfer about 1.82 MB before preview text appears. WOFF2 reduces that cost without changing the contracted face identities or fitting metrics.

Wait for the required shipped face before measuring/revealing its text; preserve the existing background-only first-render path while waiting, without a fallback-font fit or new font-loading service. Verify source-to-shipped metric equivalence and run golden fixtures against the WOFF2 files actually loaded by the browser, not only the source TTFs.

Implement a pure app helper for the contracted text fit, with browser glyph measurement supplied at the preview boundary. Reuse the server's decisions: isolated-glyph advances, largest fitting candidate, whitespace-aware greedy wrapping, baseline size from the space-joined message, and input-order break restoration only when it fits at that same size. Render the resulting line lists as inert text without a second browser wrap, preserving blank lines without introducing extra ones. Measure characters the shipped faces lack as spaces and draw them as Magento's missing-glyph boxes, never through a browser fallback font. Generate the supported code-point list from Dompdf's font metrics so detection and rendering share the server's coverage. Template geometry, colors and tilt still come from indexed CSS.

This small owned adaptation is rung 4, required because CSS wrapping and the current renderer do not reproduce the server's shrink/break choices. Calling Magento for a generated image per keystroke or adding a shared rendering service would add endpoints, latency and personal-text traffic; forking a text-layout package or patching Dompdf would cost more without meeting parity better.

Use Magento's golden fixtures and metric-identical fonts to keep this implementation aligned. Cover browser text measurement with the real loaded shipped font as well as deterministic helper tests; synthetic width mocks alone cannot prove parity. Unknown balance retains its existing placeholder; the pre-purchase sample code is intentionally not the recipient's eventual real code. The amount and personal fields passed to the cart remain unchanged.

Keep every empty personal field's placeholder in both steps, including the optional empty message in step 2. This only marks the card area in the preview: an empty saved message stays empty, and the purchased card prints none. Reuse the current placeholder/rendering boundary; no backend or email change is needed.

### 5a. Reuse missing-glyph detection for an advisory, not validation

Keep the accepted Magento-matching boxes in both previews. In `ConstructorFields`, reuse the existing pure missing-character classification from `christmasTextParts` / `christmas-charset`, which already drives those boxes, to show the approved localized note independently under recipient name, message and sender name. It needs no canvas measurement or font-loading request, and disappears reactively as the affected text changes.

This is existing-code reuse with small field presentation (rungs 2–4), not another character blacklist or font-support service. Keep the advisory separate from validation errors and purchase readiness: it must neither block regular/mobile actions nor change the text or cart payload. Existing required-field and other validation still apply.

Printing unsupported characters on the card belongs to Magento #37352 and is outside this change. Stripping/replacing or rejecting them is also excluded: the recipient email's live-text message can display them, and preserving that content avoids losing what the buyer typed. The note makes the card-image limitation visible without adding purchase friction.

### 6. Evaluate the kit's season without involving delivery

Use the browser's current date expressed in `America/New_York` on page load for the annual October 25–December 15 promotion. Keep the existing step-1-only placement and use a small date helper with boundary tests. Do not reuse the delivery Christmas window: that ends later and follows configured recipient zones.

Because SSR HTML is URL-cached, start with the seasonal promotion hidden until client initialization rather than cache a season-dependent server decision. No scheduler, annually edited year, live countdown or new settings endpoint is needed. This is a page-owned visibility rule, not a shipping-price or delivery-rule change.

## Risks / Trade-offs

- [Widget differs from the Figma examples] → Use the current testimonial carousel unchanged, as approved; only its surrounding section is restyled. No widget curation or Fera account change is part of this release.
- [Local Fera integration disabled] → Check the existing embed container and surrounding layout locally; confirm live widget output during release verification where the integration is already enabled.
- [Hero rating can become stale] → It is translated text that a release updates; #37452 returns it to Storyblok, and automatic Fera synchronization is deferred rather than replaced by the unrelated Google rating.
- [Marketing changes need a release] → Accepted by the operator for this season; #37452 moves the sections back to Storyblok with reusable capabilities. The January non-Christmas swap is a code release unless #37452 lands first.
- [Fonts/fitting drift from email] → Preserve source metrics in lossless WOFF2 and compare shared golden outputs using the shipped faces and real browser rendering against non-production generated images for every offered design.
- [Profile/font unavailable during initial render] → Retain the correctly proportioned background until font measurement completes. Do not invent a fallback rendering profile or change purchase validation.
- [V5's sample values/text differ from reality] → Live catalog/value/profile data win over printed sample prices, `$154.95` card screenshots, four design labels and `/80` counter.
- [No fee/no expiry is unconfirmed in production] → Frankie confirms the production facts before the release; no expiry/fee setting is changed here.
- [Tab remains open across the kit cutoff] → Visibility is evaluated on page load, without a background timer; a fresh page after the cutoff hides the promotion.
- [Card fonts lack an entered character] → Preserve Magento's box output in the preview and warn under the affected field without blocking or modifying input. The advisory does not promise that emoji will print on the card.

## Migration Plan

1. Keep app and companion theme branches `37353-gift-cards-final-christmas-design` based on and targeting the Epic `37350-gift-cards-page-redesign`. The constructor prerequisite is already merged into that base. Preserve unrelated payment-submodule state.
2. Push both implementation branches and open the companion theme PR so the app's CI selector uses it. The unchanged payment companion remains at the target's normal selection. Do not change CI selection rules or commit unrelated submodule pointers.
3. Use the existing #37352 product images/profile and reindex contract. This change requires no new Magento design settings or API deployment; coordinate the backend prerequisite before testing/releasing its profiled preview.
4. The release needs no Storyblok step: the page no longer reads `gift_cards_page_top` / `gift_cards_page_bottom`, and neither staging nor live content is changed. Frankie confirms the FAQ's production facts before the release. Leave Fera widgets and branding untouched.
5. Release the app/theme together. Rollback is the normal coordinated app/theme release; no CMS, Fera setting, database or customer-data migration is introduced. The staging stories and the `storyblok/` export stay for #37452.
