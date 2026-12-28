# Proposal

## Why

The Budsies gift card constructor has the required purchase behavior but not the approved Christmas presentation. Before the December 22–25 peak, buyers need the final V5 page and a preview that accurately represents the card image the recipient receives.

## What Changes

- Apply V5's desktop/mobile layout, page-local colors and final copy to both constructor steps, including the commission link, short recap, delivery radios and mobile action bar.
- Render the Christmas hero, illustrated How it works, reviews section using the unchanged existing testimonial carousel, and FAQ as theme components of the page, with copy in the theme's translations and artwork in its assets. The page stops reading the Storyblok blocks `gift_cards_page_top` and `gift_cards_page_bottom`. Changing these sections needs a code release until the follow-up Epic #37452 adds reusable section-styling capabilities to Storyblok and moves them back there.
- Show the Creativity Kit promotion only from October 25 through December 15 in US Eastern time.
- Reproduce Magento's Christmas rendering profile in both live previews, including its fonts, punctuation and fitted text, while retaining Magento's five design titles and order.
- Show a non-blocking note beneath recipient name, message or sender name when its text contains characters the card cannot print. Keep Magento-matching boxes in the preview and preserve the entered text unchanged.
- Keep amount chips at their normal height during errors, defer a newly shown Your email field's required feedback until blur or Add to Cart, keep wrapped mobile time-zone detection labels readable, and correct closed-FAQ/mobile section spacing locally.
- Preserve the constructor's calculations, validation rules, scheduling, cart payload and route. Keep the approved conditional buyer-email field and 240-character message limit, and retain each empty-field card placeholder in both steps without submitting it.

## Capabilities

### New Capabilities

- `gift-card-page-presentation`: Page-rendered marketing sections, page-local styling, unsupported-character guidance and mobile content clearance.
- `gift-card-preview-rendering`: Storefront reproduction of the existing Magento Christmas card rendering contract.

### Modified Capabilities

- `gift-card-constructor`: Remove the earlier visual-design exclusion and the Storyblok content blocks, report the page rendered once it mounts, show current-only prices and gift-oriented upgrade information, describe the commission link and general-use amount explanation, retain all assigned designs and full Admin titles, defer newly shown buyer-email required feedback, and specify recipient-aware guidance, hint-only message examples, configured delivery presentation, preview placement and annual Creativity Kit availability.

## Impact

- App repository `BudsiesApp/vue-storefront`: gift-card image types/adapter, preview-fitting helpers and their tests; this OpenSpec change owns the cross-app/theme contract.
- Theme repository `BudsiesApp/vsf-capybara`: `GiftCardConstructor.vue`, existing constructor components/composables, the page's section components and artwork, page-local styling, card fonts and translations.
- Both branches build on `37350-gift-cards-page-redesign`, which contains constructor PRs [app #609](https://github.com/BudsiesApp/vue-storefront/pull/609) and [theme #804](https://github.com/BudsiesApp/vsf-capybara/pull/804). App CI must select the companion theme branch; `vsf-payment-braintree` remains an unchanged CI companion.
- Storyblok: no content step for this release; staging and live content is not changed. The staging stories built earlier and their export in `storyblok/` stay as the starting point for #37452.
- Fera widgets, branding, review filters and review-card styling remain unchanged. The hero rating line is translated text that changes with a release; automatic synchronization is deferred.
- Keep the site accordion chevron and the flat green section backgrounds, which the operator reviewed and tuned as built, and Magento's full time-zone labels. Decorative artwork is hidden from screen readers. No shared Storyblok/control redesign or data-label mapping is introduced.
- Magento's #37352 template/profile/fonts remain the preview source of truth. No Magento, VSF API, payment, dependency, design-assignment or recipient-email-template change is planned here.
