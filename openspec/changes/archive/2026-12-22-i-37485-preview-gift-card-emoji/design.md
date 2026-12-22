# Design

## Context

`ConstructorPage.vue` owns the offered designs; its card panel, shown on all three steps, and the enlarged card dialog each mount a preview. The app already fits lines by code point in `card-text-fit.ts`, measures the exported faces in `card-glyphs.ts` and gives `ConstructorPersonal.vue` the selected card's fonts. Today a missing glyph advances by a space, the preview counts its boxes in UTF-16 units and the note checks the raw input.

The print reference is Magento #37484 at `c643244` (`Budsies/GiftCard/Service/{CardEmoji,CardTextFitter,CardFormat}.php`). That revision predates the Petsies format integration. Apply its substitution, advances and baseline-relative geometry to both formats, preserving the existing #37481 format differences. The face-dependent bare-symbol rule below is an explicit addition to that revision, whose `substitute` has no font argument.

## Goals / Non-Goals

**Goals:** Use one interpretation of the buyer's text for fit, drawing and the note. Make layout independent of sheet readiness and device font metrics.

**Non-Goals:** Changing Magento, adding font coverage or a full sheet, regenerating assets, changing legacy templates, other brands, balance, sample code, placeholder rules, input limits, validation or cart serialization.

## Decisions

### Prepare a local copy before fitting

Import the unchanged `emoji-16.0.0-1.json` from `src/modules/gift-card/emoji/` in a pure helper used by the constructor. Copy it and `LICENSE-16.0.0-1.txt` from Magento's `app/code/Budsies/GiftCard/emoji/`. Browser segmentation and system font support cannot reproduce this index's aliases or partial matches. A bounded lookup against `sequences` avoids a second Unicode database, a new parser dependency and requests while typing.

1. Use the existing personal-field presence and placeholder decisions. For actual input, trim names once, keep the message as entered and replace buyer-supplied U+E000–U+F8FF with U+F0000 before matching. Only the index can then introduce image markers.
2. Scan by code point, taking the longest key at each position (at most ten code points in this set), consuming it once and emitting its single image character. Do not rescan replacements or combine fragments after stripping controls.
3. For an unmatched character `c` whose `c + U+FE0F` is indexed, use that emoji if `hasCardGlyph(c, family)` is false. Otherwise leave the bare symbol as text. This derives the eleven exceptions from the index and the active face instead of maintaining another table.
4. Drop remaining U+200D and U+FE0F. Map every remaining supplementary code point to U+F0000, one generated fallback per code point. Keep other text and control handling intact.

Pass the once-trimmed, substituted name to both `cardFieldStyle` and `cardFieldText`. Neither trims again: removing a selector can expose a space that still counts and prints. Count recipient code points before adding punctuation and preserve the unreduced Petsies start. In `fitCardText` sum `1.2 × F` per image and `0.5 × F` per fallback directly, where `F` is the candidate size in canvas px. Routing these through per-mille font metrics can change floating-point rounding at a wrap boundary. Keep ordinary glyph measurement, upward rounding to 0.001 px, break restoration and size search.

### Draw fitted lines and judge printability from the same characters

Extend `cardTextParts` to distinguish ordinary text, ordinary missing runs, images and generated boxes. `ConstructorPersonal.vue` uses the same substitution and classification with `cardFonts` before checking for either kind of missing output. No sheet or loaded font is needed for that decision. Keep the existing field associations and translated note in `resource/i18n/en-US.csv`. Neither substitution nor generated punctuation leaves the preview and note path.

In `ConstructorPreview.vue` keep the existing line spans, field transform and font readiness gate. Group ordinary runs as today, counting missing boxes by code point. Give each image or generated outline a zero-height, baseline-aligned inline block of its measured width with absolutely positioned contents. The browser supplies the face's baseline, including on an emoji-only line. Avoid markup whitespace between runs. Use Vue text interpolation for buyer content; URLs and cell coordinates come only from the shipped set.

- Image: 1.1 em square, left 0.05 em, bottom −0.13 em. For cell `[column, row]`, crop the sheet background at `(column × 66 + 1, row × 66 + 1)` source pixels. Scale both offsets and the 726 × 4092 sheet by `1.1 em / 64`, deriving dimensions from `size`, `padding`, `columns` and `rows`.
- Without a decoded sheet or for a `null` cell, centre the image's fully qualified spelling in system emoji fonts at about 1.1 em. Build one reverse map from each image character to its longest key in `sequences`, so aliases such as `1⃣` and `1️⃣` both draw `1️⃣` without tracking occurrences through wrapping. Set `font-variant-ligatures: normal` and `font-kerning: normal` on the device emoji alone so the field's disabled shaping does not split sequences. Switch only the artwork when a cell becomes available.
- Generated outline: left 0.05 em, bottom zero, 0.4 × 0.7 em including an inward 0.05 em field-colour border. Keep this separate from the face's existing missing-glyph shape and italic skew.

### Load once at page level

Copy the unchanged AVIF and lossless WebP outputs from Magento `dev/tools/gift-card-emoji/out/` and the set licence into `vsf-capybara/assets/fonts/gift-card/`. Use `/assets/fonts/gift-card/emoji-<version>.<extension>` with `version` from the index, reusing normal static asset caching. The theme test alongside `card-text-fit.spec.ts` reads the app index and requires both matching filenames. The app's maintained CI runs against the companion theme; the payment checkout needs no changes.

Extract the client-only, once-after-load scheduling from `useDesignImagePreload` for both preload composables. On mount, wait for the document to load (or `readyState === 'complete'`) and for the offered designs to satisfy the caller's predicate, in either order. Clean up pending listeners and watchers on unmount. Keep the existing design batch's non-empty-list predicate, idle scheduling, cancellation and memorial priority. The sheet starts immediately once any offered design satisfies `usesCardFormat` and the page has loaded, independently of the idle batch.

Call the sheet composable once from `ConstructorPage.vue` with `state.designs` and share its reactive decoded image with every preview so step changes and enlarging never restart loading.

Decode a one-pixel AVIF data URI to choose AVIF or WebP. Set `Image.fetchPriority = 'low'` before assigning the selected URL, call `decode()` immediately and retain the decoded image for the page lifetime. Publish its URL only on success. A sheet load/decode failure leaves device rendering active; no second sheet request, blocking UI or retry loop is needed.

## Risks / Trade-offs

- **Device artwork differs from print** → Accept platform-specific flags, missing glyphs, split sequences and small vertical differences. The fixed advance preserves layout even on those devices.
- **Every eligible page loads a sheet** → Accept 669,481 bytes for AVIF or 1,577,252 for WebP on a cold visit. Defer until load, use low priority and versioned caching. Quality changes require a new set revision.
- **The print branch may change** → Pin expected sizes and complete lines to Magento results, including the theme's existing one-, four- and six-repeat tree greetings. Use the shipped WOFF2 metrics for fit comparisons, not expectations derived from the new TypeScript fitter.

## Migration Plan

Before release, compare `c643244` with the final Magento #37484. Update the preview and corresponding fixtures for changes to `CardEmoji::substitute` or emoji and fallback handling in `CardTextFitter`. Check the final renderer as follows:

1. **Check both formats.** Check `CardFormat` for indexed emoji printing in the recipient, message and sender fields of `budsies-3x2-v1` and `petsies-3x2-v1`. Follow up on any Petsies printing gap separately in Magento. Petsies preview support is unconditional; a printing gap does not change the preview.
2. **Bare symbols match print.** Confirm that Magento prints a bare symbol as its U+FE0F emoji when the field's face lacks it, including `↔` in La Belle Aurore and `▶` in Playfair Display, and as text when the face has it. If #37484 will not adopt that rule, remove only the preview's automatic promotion of unsupported bare symbols before release. Show the ordinary missing-glyph box and field note instead, update the affected specs and fixtures, and recheck parity. Explicit U+FE0F sequences remain indexed emoji.

Release the app, matching theme assets and Magento #37484 together with the same set version. Roll back the matched versions together; no data migration is needed.
