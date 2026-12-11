# Tasks

Run project checks in documented Docker containers. Preserve unrelated work and existing PR branches; checked tasks are complete, and task 7.7 remains a release prerequisite.

## 1. Existing integration baseline
- [x] 1.1 Serve Budsies `/giftcards/` with Storyblok content/readiness and page-owned choices; retain route/readiness tests.
- [x] 1.2 Provide the shipping/tax adapter, request lifecycle and uncached store-scoped API pass-through; test validation, cheapest rates, unavailable quantities, independent taxes, reuse and failures.
- [x] 1.3 Preserve structured choices, cart identity/reconciliation and quantity-only updates; retain maintained cart-update and core regression tests.

## 2. Product and amount state/catalog
- [x] 2.1 Support catalog-backed commission without upgrades; test special/regular prices, campaign exclusion, selected-product readiness and restoration when switching to plush.
- [x] 2.2 Offer fixed $50/$100/$150 and Other independently of Magento presets; test exclusive selection, restored product configuration and retained personal/design/delivery fields.
- [x] 2.3 Validate whole-dollar Other amounts against indexed limits; test empty/fractional/out-of-range input, inclusive $5/$2,100 boundaries, no $5 rounding and independence from unrelated catalog/rate failures.
- [x] 2.4 Keep quantity 1–5 with a silent maximum; test + at 5, restored quantity and no product-choice gating by the open maximum.

## 3. Cent-based arithmetic and mode-aware summaries
- [x] 3.1 Implement exact cent valuation and final $5 rounding; test the spec's $170/$150/$470 examples, exact multiples, zero specials, quantities, independent/four-decimal taxes and authoritative upgrade prices.
- [x] 3.2 Support commission rates without changing transport; test three SKUs, reuse/retry/late-response isolation, no selection-only requests and valid amounts despite rate failures.
- [x] 3.3 Show aggregate upgrades, combined Shipping & taxes, positive-only rounding and quantity-aware country hints; test commission description/no upgrades, zero tax/rounding and loading/failure states.
- [x] 3.4 Display two decimals with normal conversion; test $170→€146.20, the 0.8502 row gap, quantity/regular totals and unchanged USD preview/cart input.
- [x] 3.5 Hide all product configuration/wording for amount gifts in both summaries and mobile bar; test no stale content or rate dependency.

## 4. Preview, navigation and step-one kit
- [x] 4.1 Show live previews with per-field placeholders in both steps; test design defaults/new IDs, selection changes, entering/clearing text and no submitted placeholders.
- [x] 4.2 Remove generated coverage from preview/page/payload; test old templates with/without coverage elements and retained structured choices, without fitting redesign.
- [x] 4.3 Provide the step-1-only localized kit link, step 2 back link and editable recap; test retained choices, visibility and any new asset sinks.
- [x] 4.4 Match the single-block heading/preview/breakdown/value/Next order at desktop/mobile sizes; test no product photo/captions, preserved amount name/value outside artwork, catalog failure/recovery and unchanged step 2.
- [x] 4.5 Keep the preview visible without a value and stable from first paint; test SSR/hydration, 580 × 387 at 320 px→213.52 px, no movement after measurement, zero/unknown/stale values, rate/Other failures and valid recovery. Inspect desktop/mobile; retain the catalog-failure exception and blocked invalid actions.
- [x] 4.6 Navigate to the localized kit page without document reload; test destination and step-1-only visibility.

## 5. Personalization and delivery
- [x] 5.1 Validate/deliver to only the active recipient or buyer email; test toggling, retained fields, names, 240-character message and unchanged confirmation email.
- [x] 5.2 Preserve client-only sender prefill/session cleanup and SSR isolation; verify editable/current customer name and logout clearing. Optional buyer-email prefill is not taken.
- [x] 5.3 Offer immediate/default, Christmas and chosen-date delivery from existing settings; test ordered labels, zone visibility/detection/aliases, independence from country/email and missing/invalid settings.
- [x] 5.4 Validate chosen dates in their selected zone; test valid serialization, missing/impossible/past dates, midnight crossing, required zone and clean immediate payload.
- [x] 5.5 Test mount-time latest-zone cutoff, option-order/browser independence and no timer/automatic switch. Task 5.8 supersedes this baseline for the full window and stale-tab protection.
- [x] 5.6 Verify any detected-zone marker is presentation-only and follows detection/manual changes. This optional enhancement is not taken.
- [x] 5.7 Trust backend zone shape while retaining missing/empty settings and delivery-time handling; keep valid-order/alias/required-zone tests, not malformed-producer fixtures.
- [x] 5.8 Implement the same-year October 25–December 25 window; test earliest inclusive start, latest exclusive cutoff, mixed/all-zone New Year, shared label/payload year and stale-tab rejection without rescheduling. Verify outside-window immediate/default plus Pick a date, explicit December 25, missing settings and no timer/fixed campaign year.
- [x] 5.9 Exclude browser-unsupported zones without blocking rates/session initialization; test mixed/all-unsupported lists, safe rendering and preserved supported order/labels.
- [x] 5.10 Match message examples to gift kind; test drawing/plush for Budsie/commission, photo/doll for Selfie and neutral amount text across quantities/transitions, retaining buyer text and the 240-character limit.
- [x] 5.11 Clear stale date feedback after date/zone edits; test disappearance before resubmit while still-invalid input remains blocked and payloads stay unchanged.

## 6. Shared actions and cart payloads
- [x] 6.1 Submit one virtual card through the open-amount/scheduling contract; test selected/calculated values, active email, exact schedules, commission's empty upgrades and amount omission of choices.
- [x] 6.2 Match regular/mobile validation and in-flight locking; test first-error navigation, transitions, no duplicate adds, preserved inputs and rejection without navigation.
- [x] 6.3 Provide the mobile preview jump without losing state; verify both regular actions remain reachable and the bar obscures no final controls.
- [x] 6.4 Preserve checksum/quantity-update semantics; test missing/commission choices, returned representations, accepted date/zone merging and stored options after quantity changes.
- [x] 6.5 Centralize builder-choice serialization at the gift-card contract owner; test exact fields/order, commission's empty upgrades and amount omission without identity/quantity changes.

## 7. Localization, integration and implementation inspection
- [x] 7.1 Localize functional labels/errors/placeholders and review translation extraction; test localized errors/amount summaries without transferring marketing copy or visual design.
- [x] 7.2 Run focused/maintained and affected core suites, type checks, changed-source lint/builds; verify CI pairing and report exact failures without disabling checks.
- [x] 7.3 Inspect desktop/mobile against real local Magento/API: gift kinds, valuation, previews, kit/back paths, emails, delivery and regular/mobile action parity; check console/hydration and control visibility.
- [x] 7.4 Verify local product 740's indexed $5/$2,100 bounds and largest five-commission fixture; confirm fixed quick picks need no Magento preset change and transport is unchanged.
- [x] 7.5 Document app PR #609, theme PR #804 and API PR #156 against the epic base, including eight #37356 commits, route/shared-cart effects and #37352/#37441 dependencies. Read back scope, API query/uncached contract and actual validation; do not merge or update the theme pointer here.
- [x] 7.6 Rerun integration checks after revisions, preserving discovered tests and reporting checksum failures accurately; inspect preview, seasonal/date/zone feedback, message and kit-navigation cases.
- [ ] 7.7 Before release, publish both renamed CMS blocks and verify content/readiness at `/giftcards/`. Use the approved CMS process, with current intended content and no old-slug fallback; leave open until published.

## 8. Focused ownership and unused-code cleanup
- [x] 8.1 Remove the unrouted legacy Budsies page, unused “Updates as you choose.” and duplicate “Specialty Commissions” translations; omit obsolete coverage elements and coverage-specific country naming. Verify references, active templates/country wording, focused tests/lint/build and other brands' routed forms.
- [x] 8.2 Separate tests by selection/amounts, valuation/currency, delivery, cart payload and SSR, and isolate summary calculation; verify unchanged test discovery, assertions, behavior, type checks and lint.
- [x] 8.3 Apply Decision 1's target identities across app/theme/API, tests, i18n and PR wording; verify naming searches, route/CMS/readiness, suites/type checks/lint/build and unchanged payloads, with no aliases.

## Workflow follow-up
- Coordinate product 740's maximum/reindex with #37352; leave Magento presets unchanged.
- Publish both renamed Storyblok blocks before storefront release; template assignment stays Admin data and unrelated visual/copy work stays #37353.
- Use the approved coordinated release process. Archive only when the operator chooses it; deployment and independent end-to-end verification are outside this checklist.
