# Tasks

## 1. Ship the matched set

- [x] 1.1 Copy the #37483 `16.0.0-1` index and licence into `src/modules/gift-card/emoji/` and both sheets and the licence into `src/themes/petsies-capybara/assets/fonts/gift-card/`. Compare each copy byte for byte with the Magento sources in `design.md`.
- [x] 1.2 Add a theme test beside `components/gift-card-constructor/card-text-fit.spec.ts` that reads the app index version and requires both `emoji-<version>.avif` and `emoji-<version>.webp` to exist. Run it against the companion checkout.

## 2. Match Magento's substituted text and fit

- [x] 2.1 Bundle the index with the constructor and implement the shared personal-text helper. Test longest matches, equivalent flag/keycap/heart spellings, partial matches, stray controls, private-use input, supplementary letters and the Montserrat and Petsies bare-symbol cases against the spec examples.
- [x] 2.2 Trim names only before substitution, never again in `cardFieldStyle` or `cardFieldText`, and update `fitCardText` as in `design.md`. Test the 11/12/13-character recipient starts on both formats (including a space exposed by selector removal), the 13-tree/profession wrap and the 32-box break at size 26 against #37484.
- [x] 2.3 Exercise the same preparation in the theme's `card-text-fit.spec.ts`. Replace obsolete space expectations for `🎄`, U+FE0F and `❤`; retain plain-text and missing-glyph checks. Obtain sizes and complete lines for the one-, four- and six-repeat tree greetings from a scratch PHP script outside the checkout in `magento2-app-1`. Load `/home/budsies/website/vendor/autoload.php` and temporary `git show c643244:<path>` copies of `CardEmoji`, `CardTextFitter` and `CardFonts`. Use the module index and fonts with a temporary font cache as in `CardEmojiTest` and `CardEmojiRenderTest`. Run `substitute` then `fit` with `MontserratMediumItalic`, 26, 26, 38, 205, 56, `PHP_INT_MAX`; compare the theme results with that output.

## 3. Draw both previews and update the advisory

- [x] 3.1 Share the post-load scheduler with `useDesignImagePreload`, add the sheet composable to `ConstructorPage.vue` and share the ready image with every preview. Run the existing design preload tests and cover late designs, legacy-only offers, one low-priority AVIF or WebP request after load without typing, readiness after decode and failure leaving device rendering active.
- [x] 3.2 Extend `card-glyphs.ts` and `ConstructorPreview.vue` to render fitted runs, baseline-aligned cells, fully qualified device spellings from the reverse map with normal ligatures and kerning, and generated outlines. Update `constructor-preview.spec.ts` to check both formats, equivalent device spellings, literal buyer text, one box per missing code point, and switching only eligible images on decode without changing lines.
- [x] 3.3 Use the shared per-face result in `ConstructorPersonal.vue` and update the English translation via `yarn update-i18n-files`. Extend `unprintable-note.spec.ts` for both storefronts: exact copy and association only for remaining boxes, independent correction, printable emoji and bare symbols, legacy designs, non-blocking purchase and original cart text.

## 4. Check the integrated constructor

- [x] 4.1 Run `yarn test:unit:maintained --runInBand src/modules/gift-card/test/unit src/themes/petsies-capybara/components/gift-card-constructor` and confirm the app and companion theme suites pass together.
- [x] 4.2 Inspect `/giftcards/` in a browser with both formats. Check `🎄 😊 👍🏽 🇺🇸` in all three fields, a device-only family, an emoji-only line and adjacent boxes with their note. Confirm the artwork, alignment and wrapping survive sheet readiness and step changes, with one post-load sheet request and no Magento requests from typing.
