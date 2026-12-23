# Tasks

## 1. Email-faithful live preview

- [x] 1.1 Preserve the exported optional rendering profile through the app's gift-card image adapter; extend its unit tests to prove profiled and unmarked templates retain their respective semantics and Magento order/titles.
- [x] 1.2 Ship lossless WOFF2 conversions of Magento's exact four Montserrat source revisions and license in the theme, documenting provenance in `docs/gift-card-christmas-preview.md` and preserving glyph metrics; implement the contracted pure text-fitting helper and verify shared golden sizes/lines, 240-character fixtures, many breaks, blank lines, wide names and the $1,000 boundary against the shipped fonts.
- [x] 1.3 Update the shared constructor preview with the profile's punctuation, final placeholders, plain-text line rendering and browser font measurement; add component/SSR tests for both steps, unknown values, font readiness, stable first-render size and unchanged cart input.
- [x] 1.4 Verify the real loaded-font browser results against Magento's golden outputs and non-production generated images for all five designs; keep reproducible synthetic inputs and comparison instructions in `docs/gift-card-christmas-preview.md`.

## 2. Step 1 and page-local styling

- [x] 2.1 Apply V5's desktop/mobile step indicator, page typography and local green/underline styling using existing controls; verify the constructor component tests and that unrelated page styling is unchanged.
- [x] 2.2 Present Budsie/Selfie cards, Other ways to give, the catalog-priced selected commission link and amount chips/field in V5's layout, with current-only prices; update selection tests to preserve all gift-kind switching behavior and validation.
- [x] 2.3 Present live upgrade images with the approved Budsie/Selfie gift copy and mobile name-only rows; update tests proving the existing single switch and live prices still determine the same value.
- [x] 2.4 Match the summary order, normal-flow desktop placement, exact explanations and email reassurance, including the approved amount explanation and V5-styled loading/error states; update summary tests without altering the existing valuation/currency expectations.
- [x] 2.5 Render the V5 Creativity Kit block with its live image and destination in the annual Eastern-time window; test both inclusive/exclusive boundaries, a later year and step-2 absence, with an SSR-safe initial state.

## 3. Step 2 and mobile actions

- [x] 3.1 Match V5's preview/design column and named-thumbnail presentation while displaying all five complete Magento titles in order, wrapping rather than shortening them; test long Admin titles and verify every design remains reachable on desktop/mobile and selection survives back navigation.
- [x] 3.2 Match field ordering, conditional buyer email, plain delivery radios, configured-time label and time-zone help; update form/delivery tests proving existing validation/scheduling still works and the old delivery sublines/PDF promise are absent.
- [x] 3.3 Add recipient-aware/neutral copy, the exact approved gift-specific message examples and delivery-time formatting, the used-character `/ 240` counter and short gift-kind recaps after delivery, followed by value/balance and Add to Cart; update exact-string/time-format tests and the theme's translation resources.
- [x] 3.4 Match both mobile bar callouts, shorter mobile labels, detected-zone annotation and the preview jump after the counter; verify shared regular/fixed action behavior and error navigation with existing tests.
- [x] 3.5 Reuse the preview's existing missing-character classification to show the exact localized non-blocking note beneath recipient name, message and sender name independently. Add tests for unsupported emoji/CJK, supported text, per-field removal and unchanged regular/mobile action eligibility and cart input; inspect note placement at desktop/mobile widths without changing the existing box rendering.

## 4. Storyblok Christmas content (superseded by section 8)

Superseded for the release by section 8: the page no longer reads these stories, and tasks 4.1, 4.4 and 4.5 are not release steps. Their staging stories, export and transfer instructions stay as the record and starting point for #37452, as the `storyblok/` README says.

- [x] 4.1 (Superseded by section 8; not a release step.) Use the separately supplied staging write credential through the secret flow to build/publish the final hero and illustrated How it works sections in space `240095`, “Budsies - Staging”, using existing Storyblok primitives and exported Figma artwork; run the existing VSF API Storyblok sync and verify local 1440/375 px renders, responsive text and step-2 marketing visibility.
- [x] 4.2 Compose the review section with the existing unchanged `reviews` / `testimonial_carousel` block and `/reviews/` link; verify its rendered embed container and surrounding layout locally, leaving review selection, card styles, widget settings and branding untouched. Document live widget output as a release check on an already-enabled environment because local Fera is disabled.
- [x] 4.3 Build the six-question FAQ using the approved answers and existing accordion/contact destination; verify keyboard opening/closing and the same desktop question wording on mobile.
- [x] 4.4 (Superseded by section 8; not a release step.) Deliver the staging stories/artwork export and transfer instructions identifying story slugs, required component schemas and the unchanged carousel reference; cover live-space schema confirmation, asset re-upload/relinking, story copying/drafting and publication as operator-performed or explicitly approved production steps. Verify no-release content replacement in staging and document Frankie fact confirmation without performing any live-space write.
- [x] 4.5 (Superseded by section 8; not a release step.) Verify new or changed Storyblok asset output uses the public CDN helpers in SSR/client/editor updates; add regression tests for any new asset sink, preserving unrelated URLs.

## 5. Integration and visual inspection

- [x] 5.1 Run focused app/theme constructor, preview and Storyblok checks in the documented UI container, then `yarn test:unit:maintained`, `yarn type-check`, lint and production builds with the companion theme selected; report any required check that cannot run and its blocker.
- [x] 5.2 Inspect the rendered page against all four V5 frames and both mobile bar callouts at 1440/375 px, using the real site font and final synced staging blocks; correct in-scope artwork, layout, contrast, overflow, fixed mobile positioning and exact copy, including commission/amount and loading/error presentations. Keep desktop columns in normal flow and the testimonial carousel unchanged.
- [x] 5.3 Run strict OpenSpec validation and review the app/theme diffs against the Epic base, confirming no purchase-contract changes, unrelated submodule updates, Petsies redesign, backend source changes or production publication.

## 6. Page-local feedback and spacing refinements

- [x] 6.1 Keep price chips at their normal height while Other amount and its error are visible, with the input/error next to or below them; retain existing amount validation tests and inspect valid/error layouts at 1440/375 px.
- [x] 6.2 Delay a newly revealed Your email required error until blur or regular/mobile Add to Cart using the existing form validation boundary; add tests for reveal without error, empty blur, untouched submission, valid correction and unchanged destination behavior. Retain the intended empty-message preview placeholder and verify an empty message is still submitted empty.
- [x] 6.3 Keep the full Magento time-zone label and mobile “· detected” readable when the label wraps to two lines, clear of the dropdown arrow; add a long-label case and inspect it at 375 px without changing shared select behavior or renaming zones.
- [x] 6.4 Remove the excess bottom space from closed FAQ rows using gift-page-local styling; inspect initially closed and reopened/reclosed rows at desktop/mobile widths, preserving full open answers and the existing chevron.
- [x] 6.5 Move fixed-bar clearance to the end of the complete page content so no bar-sized gap separates the mobile Creativity Kit and How it works; inspect kit-present/kit-hidden step 1 and step 2, confirming final controls remain unobscured. Keep the accepted flat green backgrounds and the decorative artwork hidden from screen readers.

## 7. Compact and steady constructor controls

- [x] 7.1 Bound the country and time-zone lists before their first open, so the shared select's scroll to the selected option stays inside the list. Once a list has its final size and direction, return the page to where it was and move it only as far as the selected option and the whole list need; check the page position and the selected option on first and later opens, by click and keyboard, with the field high and low on screen at 1440/375 px.
- [x] 7.2 Tighten step 2 field spacing and the message field's padding, and grow/shrink the message field with its text; add a size test and inspect empty, long and error states at 1440/375 px.
- [x] 7.3 Keep the commission link's box the same in both states, put the Other amount field on its own row under the chips, and show the product card focus ring only for keyboard focus; inspect pointer and keyboard selection.
- [x] 7.4 Make mobile step 1 section spacing larger than the spacing within sections, keeping desktop unchanged.
- [x] 7.5 Show field errors without moving other fields: a kept in-flow line under each text field and for the time-zone, delivery date and Other amount errors, which a wrapped error extends rather than overlaps; the unprintable-character note takes its field's error line. Show Your email in Recipient email's place so ticking "Email it to me instead" moves nothing, keeping validation and submission unchanged. Keep the commission link's selected outline and focus ring clear of the line above. Inspect errors, the tick and keyboard focus at 1440/375 px.
- [x] 7.6 Centre the quantity stepper's minus and plus signs in their buttons by drawing them as bars, since the font's glyphs sit above the middle, and keep them visible in forced-colors mode; inspect at 1440/375 px and with forced colors.
- [x] 7.7 Show the design thumbnails' focus ring only for keyboard focus, as on the product cards, and give the card preview a double-size image on high-density screens; inspect pointer and keyboard selection and the image chosen at 1x and 2x.
- [x] 7.8 Hide the message box's own scrollbar, which a sub-pixel difference between its text and its fitted height could show; the box is always sized to its text.

## 8. Marketing sections as page code

Section 4 built the sections as Storyblok content; this section supersedes it for the release. The staging stories and the `storyblok/` export stay for #37452.

- [x] 8.1 Render the hero, How it works, the reviews section and the FAQ as theme components of the page with the current build's look and copy; put the copy in the theme's translations and the artwork in theme assets, hiding decorative artwork from screen readers. Reuse the existing `reviews` block component with `testimonial_carousel` and the shared accordion unchanged.
- [x] 8.2 Stop reading `gift_cards_page_top` / `gift_cards_page_bottom`, remove `_stories.scss` and the readiness tracker, and report the page rendered once it mounts; update the page tests and cover the sections, their SSR output, the FAQ and the rendered event.
- [x] 8.3 Compare the page with the previous build at 1440 and 375 px (text geometry, screenshots, open FAQ), and check SSR output, hydration, mobile step 2 and the browser console.
- [x] 8.4 Update the proposal, design decisions 2–4, the spec deltas and the `storyblok/` README: no Storyblok release step, and editing without a release returns with #37452.
- [x] 8.5 Ship the artwork as AVIF at full dimensions, about the size the former Storyblok pipeline served; let the webpack asset rule accept `.avif` and the static server send `image/avif`. Check the LCP element, transferred sizes and unchanged look at 1440 and 375 px.
