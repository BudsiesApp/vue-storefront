# Proposal

## Why

Magento #37484 will print emoji on 3:2 gift cards, but `/giftcards/` still shows boxes, fits them as spaces and warns buyers that emoji cannot print. The preview needs to show buyers how their greeting will look and where it will wrap.

## What Changes

- Match and fit emoji locally in the recipient name, message and sender name in every card preview on Budsies and Petsies, using the exported `budsies-3x2-v1` or `petsies-3x2-v1` format.
- Draw popular emoji from the shared Noto sheet. Use device emoji in the same space while the sheet is unavailable and for indexed emoji without a cell.
- Show one box per unsupported character and warn only under affected fields. Preserve the buyer's text, message counter, purchase flow and legacy previews.
- Bundle the #37483 index with the constructor and load one matching, cacheable sheet after page load. Check the theme's sheet versions against the app's index in CI.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-preview-rendering`: Extend the existing format, fitting and font rules to cover emoji, generated boxes and sheet loading.
- `gift-card-page-presentation`: Base the non-blocking note on what remains unprintable after emoji substitution and update its copy.

## Impact

The shared `src/modules/gift-card` constructor owns the behavior. Its companion `vsf-capybara` change supplies the sheets and licence alongside the fonts, English translation and font-metric and version tests. Release both with Magento #37484 using the same set. No API or stored-data changes are needed.
