# Gift card preview (card format `budsies-3x2-v1`)

The gift card constructor (`/giftcards/`) previews the designs Magento exports with `card_format: "budsies-3x2-v1"`
(the file keeps its name because the archived #37353 change links to it), the way Magento's email image draws them: same
faces, sizes, line breaks, punctuation and missing-glyph boxes. Magento's module `Budsies_GiftCard` owns that rendering
contract (`Service/CardTextFitter.php`, `Service/CardFormat.php`, `Service/CardStyleResolver.php`,
`view/base/web/fonts/`). Magento sends each drawn element's final `font_family`, `font_size`, `line_height` and `color`,
so the storefront keeps no table of default styles; padding, rotation and the full-canvas background are fixed by the
format. The storefront side is the app helper `src/modules/gift-card/helpers/card-text-fit.ts` and the theme's
`ConstructorPreview.vue`. A new design is created entirely in Magento Admin: it needs no storefront change as long as it
uses the bundled faces.

## Fonts

The preview measures and draws text with lossless WOFF2 conversions of Magento's Montserrat files. They are in the theme
at `assets/fonts/gift-card/`, next to their licence (`OFL.txt`, SIL Open Font License), which must stay with them.

| WOFF2 | Magento source TTF | Source SHA-256 |
| --- | --- | --- |
| `Montserrat-ExtraBold.woff2` | `Montserrat-ExtraBold.ttf` | `d3ac6a843d3ba6d5cafd44cf39e437055c8aed7e261010f595f57d3c7b3e2c1b` |
| `Montserrat-MediumItalic.woff2` | `Montserrat-MediumItalic.ttf` | `b544641c1fde7c5228a26ddade08870a9c1dc7426446828fc8aa8acab2521a45` |
| `Montserrat-SemiBold.woff2` | `Montserrat-SemiBold.ttf` | `b4e1563393d73fdff491a869441245aef31add2ec03d9c97a6dae4de07c52fd0` |
| `Montserrat-Bold.woff2` | `Montserrat-Bold.ttf` | `bc6e854971cea46b463be6f9eef4d9cd52f51cfc1fc0dd90c9d3e6483dc0ec61` |

### Replacing a font

Replace the storefront fonts only together with Magento's, so both sides keep the same metrics:

1. Check the new TTF's SHA-256 against the file Magento ships, and update the table above.
2. Convert it without subsetting:

   ```sh
   uvx --with brotli --from fonttools fonttools ttLib.woff2 compress -o Montserrat-Bold.woff2 Montserrat-Bold.ttf
   ```

3. Check that the conversion is lossless: every table except the reconstructed `glyf`, `loca` and `head` is
   byte-identical to the source, and the glyph set, outlines and `hmtx` advances are unchanged.
4. Update the supported code-point list, the `ranges` array in the theme's
   `components/gift-card-constructor/card-charset.ts`. It drives the preview's missing-glyph boxes and the
   unprintable-character note, and must match the code points the faces map. That is the faces' `cmap`, which is also
   what Dompdf's font metrics (the `.ufm` files in Magento's `var/giftcard/fonts/`) list, plus U+0000, which Dompdf
   lists as `.notdef`. From the theme's root, this prints the new array contents:

   ```sh
   uvx --with brotli --from fonttools python -c '
   import glob
   from fontTools.ttLib import TTFont
   sets = [set(TTFont(f).getBestCmap()) for f in sorted(glob.glob("assets/fonts/gift-card/*.woff2"))]
   assert all(s == sets[0] for s in sets), "the faces map different code points"
   codes = sorted({0} | {c for c in sets[0] if c < 0x10000})
   runs = []
   for c in codes:
       if runs and c == runs[-1][1] + 1: runs[-1][1] = c
       else: runs.append([c, c])
   print(", ".join(f"0x{a:X}" if a == b else f"[0x{a:X}, 0x{b:X}]" for a, b in runs))
   '
   ```

   If the output equals the current array, coverage did not change. The preview needs the faces to map the same code
   points; if the assertion fails, the faces have to be aligned first.
5. Run `components/gift-card-constructor/card-text-fit.spec.ts` in the theme. It checks the code-point list against
   every face's `cmap`, so it fails until step 4 matches the new faces, and fits Magento's golden fixtures with the
   advances read from the WOFF2 files.

## Comparing the preview with Magento's image

The unit tests check the fitter against Magento's golden fixtures. This manual check compares the rendered preview
with images Magento generates, for every design of the format. Run it after a change to the fitter, the preview, the fonts
or a design's field layout, in a development environment only: it creates gift card accounts.

### Inputs

| Design | Recipient | Sender | Value | Message |
| --- | --- | --- | --- | --- |
| Layout A OG | `Sofia` | `Grandma` | 175 | `Merry Christmas, sweetie! Can't wait to see what you draw. Love you!` |
| Snow Day light blue | `Alexandria-Rosie` | `Grandma & Grandpa Jo` | 1000 | 240 characters of prose, e.g. `Merry Christmas to our favorite little artist! We can't wait to see what you dream up this year. Draw anything you like - a dragon, a cat, a robot or a brand new friend - and Budsies will sew it just for you. Lots of love and hugs!` |
| Snow Day navy | `SOFIA MARTINEZ` | `GRANDMA` | 50 | `Hi!` on ten lines |
| Holly Jolly | `Emma` | `Mom` | 155 | `Merry Christmas!`, a blank line, `Love,`, `Mom` |
| Candy Cane | `Max` | `Santa` | 2100 | 128 × `W` |
| Holly Jolly | `Emma 🎅` | `Mom` | 155 | `Merry Christmas! 🎄 We love you! ` |
| Layout A OG | `Sofia` | `Grandma` | 175 | 4 × `Merry Christmas! 🎄 We love you! `, then `❤️ ✨ 你好` |

Keep messages within the storefront's 240-character limit, or the two sides get different text. Cover every design
Magento currently assigns to the gift card product.

### Steps

1. In Magento (Budsies store view), create a gift card account per row with that design's image, recipient name,
   sender name, message and initial value, and call `Amasty\GiftCard\Model\Image\EmailImageProvider::get($image, $code)`
   for it. The image is written to `pub/media/amasty/amgcard/image/generated_images_cache/<code>.jpg` (1813 × 1209).
2. On `/giftcards/`, choose "Other amount" with the same value, go to step 2, choose the design and enter the same
   recipient, sender and message. Screenshot `._preview .constructor-preview ._viewport` with a device scale factor of
   about 3.25 and scale it to 1813 × 1209.
3. Compare the two images: every field's position, font, size, colour, tilt, line breaks and punctuation must match.
   The code differs on purpose (`XXXX-XXXX-XXXX` in the preview), and Dompdf's baseline can sit about one pixel lower.
4. Delete the test accounts.

The last two rows use characters the Montserrat faces lack. Dompdf advances each such character by a space but
prints a run of them as .notdef boxes 500 units apart, one per UTF-16 unit, so the boxes overlap the next text; the
preview must show the same boxes and line breaks, not emoji from a fallback font.
