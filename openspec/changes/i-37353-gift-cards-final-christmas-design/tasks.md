# Tasks

## 1. Email-faithful live preview

- [ ] 1.1 Preserve the exported optional rendering profile through the app's gift-card image adapter; extend its unit tests to prove profiled and unmarked templates retain their respective semantics and Magento order/titles.
- [ ] 1.2 Bundle Magento's exact four Montserrat font revisions and license in the theme, and implement the contracted pure text-fitting helper; verify shared golden sizes/lines, 240-character fixtures, many breaks, blank lines, wide names and the $1,000 boundary.
- [ ] 1.3 Update the shared constructor preview with the profile's punctuation, final placeholders, plain-text line rendering and browser font measurement; add component/SSR tests for both steps, unknown values, font readiness, stable first-render size and unchanged cart input.
- [ ] 1.4 Verify the real loaded-font browser results against Magento's golden outputs and non-production generated images for all five designs; keep reproducible synthetic inputs and comparison instructions with the preview tests.

## 2. Step 1 and page-local styling

- [ ] 2.1 Apply V5's desktop/mobile step indicator, page typography and local green/underline styling using existing controls; verify the constructor component tests and that unrelated page styling is unchanged.
- [ ] 2.2 Present Budsie/Selfie cards, Other ways to give, the catalog-priced selected commission link and amount chips/field in V5's layout, with current-only prices; update selection tests to preserve all gift-kind switching behavior and validation.
- [ ] 2.3 Present live upgrade images with the approved Budsie/Selfie gift copy and mobile name-only rows; update tests proving the existing single switch and live prices still determine the same value.
- [ ] 2.4 Match the summary order, desktop sticky placement, explanations and email reassurance, including amount-only wording and V5-styled loading/error states; update summary tests without altering the existing valuation/currency expectations.
- [ ] 2.5 Render the V5 Creativity Kit block with its live image and destination in the annual Eastern-time window; test both inclusive/exclusive boundaries, a later year and step-2 absence, with an SSR-safe initial state.

## 3. Step 2 and mobile actions

- [ ] 3.1 Match V5's preview/design column and named-thumbnail presentation while displaying all five Magento titles in order; verify every design remains reachable on desktop/mobile and selection survives back navigation.
- [ ] 3.2 Match field ordering, conditional buyer email, plain delivery radios, configured-time label and time-zone help; update form/delivery tests proving existing validation/scheduling still works and the old delivery sublines/PDF promise are absent.
- [ ] 3.3 Add recipient-aware/neutral copy, the used-character `/ 240` counter and short gift-kind recaps after delivery, followed by value/balance and Add to Cart; update copy/recap tests and the theme's translation resources.
- [ ] 3.4 Match both mobile bar callouts, shorter mobile labels, detected-zone annotation and the preview jump after the counter; verify shared regular/fixed action behavior and error navigation with existing tests.

## 4. Storyblok Christmas content

- [ ] 4.1 Identify the confirmed separate Budsies staging space through the existing local token's accessible space metadata, then build the final top hero and bottom illustrated How it works sections there using existing Storyblok primitives and exported Figma artwork, with live text and responsive variants; verify them at 1440/375 px and verify desktop/mobile step-2 marketing visibility.
- [ ] 4.2 Add the live Fera review section with supported five-star Budsies/Selfies selection, `/reviews/` link and mobile carousel, accepting native card styling where necessary; verify actual widget output without changing other placements' filters.
- [ ] 4.3 Build the six-question FAQ using the approved answers and existing accordion/contact destination; verify keyboard opening/closing and the same desktop question wording on mobile.
- [ ] 4.4 Deliver a portable staging content export and publishing instructions identifying the final stories, artwork and widget configuration; verify the blocks' content can be edited/replaced without a code release and document the operator publication and Frankie fact-confirmation steps without performing them.
- [ ] 4.5 Verify new or changed Storyblok asset output uses the public CDN helpers in SSR/client/editor updates; add regression tests for any new asset sink, preserving unrelated URLs.

## 5. Integration and visual inspection

- [ ] 5.1 Run focused app/theme constructor, preview and Storyblok checks in the documented UI container, then `yarn test:unit:maintained`, `yarn type-check`, lint and production builds with the companion theme selected; report any required check that cannot run and its blocker.
- [ ] 5.2 Inspect the rendered page against all four V5 frames and both bar callouts at 1440/375 px, using the real site font and final staging blocks; correct in-scope artwork, layout, contrast, overflow, sticky/fixed positioning and copy mismatches, including commission/amount and loading/error presentations.
- [ ] 5.3 Run strict OpenSpec validation and review the app/theme diffs against the Epic base, confirming no purchase-contract changes, unrelated submodule updates, Petsies redesign, backend source changes or production publication.
