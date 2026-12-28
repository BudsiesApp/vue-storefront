# Gift cards page Storyblok blocks: export and transfer

> **Status: not used by the #37353 release.** The `/giftcards/` page now renders the hero, How it works, the
> reviews section and the FAQ as theme components (`components/gift-card-constructor/GiftCards*.vue`), with copy in
> the theme's translations and this artwork in `assets/giftcards/christmas/`. The page does not read these stories, and
> the release has no Storyblok step: do not perform the transfer below for #37353. This export, the staging stories and
> their staging assets stay as the starting point for Epic #37452, which adds reusable section-styling capabilities to
> Storyblok and moves these sections back there. The page stylesheet mentioned below (`_stories.scss`) was removed;
> #37452 replaces its `css_classes` contract with block fields.

This folder holds the final Christmas content of the `/giftcards/` page's two Storyblok blocks, as built and
published in the staging space 240095 "Budsies - Staging" for #37353. The live site reads another space. Every step
below that touches the live space, including uploading an asset, creating a draft or publishing, is a production step
that the operator performs or explicitly approves.

## Contents

| File | What it is |
| --- | --- |
| `gift_cards_page_top.json` | Story `blocks/gift_cards_page_top` (content type `block`): the hero. |
| `gift_cards_page_bottom.json` | Story `blocks/gift_cards_page_bottom` (content type `block`): How it works, reviews, FAQ. |

Staging story ids: top `250981597372210`, bottom `250981620535091`, both in the `blocks` folder (id `336677077`).
The staging assets are in the asset folder "Gift cards page - Christmas 2026". The eight images are 2× PNG exports from
Figma V5 (file `CELJ4HMDBuyOpstG330W60`); the PNG files are attached to #37452 and are not stored in the repository.

| Artwork | Figma node | Used by |
| --- | --- | --- |
| `…-hero-deco-desktop.png` (2880×573) | `3624:2827` (hero BG: lights, gift, tree, snow) | hero `_art` image |
| `…-hero-deco-mobile.png` (750×98) | `3624:6420` (mobile hero lights) | hero `_art` mobile image |
| `…-hero-photo.png` (500×500) | `3624:3354` (real Budsies example) | hero `_photo` image |
| `…-how-deco-desktop.png` (2749×936) | `3624:3436` (ornaments, snowman, tree, snow) | How it works `_art` image |
| `…-how-deco-mobile.png` (750×872) | `3624:7157` | How it works `_art` mobile image |
| `…-icon-envelope.png`, `…-icon-drawing.png`, `…-icon-plush.png` (260×260) | `3636:1802`, `3631:3329`, `3631:3368` | step icons |

## Composition

Only existing components are used; no component schema changes are needed. Check in the live space that these
components and fields exist with the same names before copying: `block`, `page_section`, `grid`, `column`, `image`
(`image`, `mobile_image`, `alt_tag`), `heading`, `textarea`, `collapsible_block`, `reviews` (`widget`).

- Top: one green (`#10743C`) full-width `page_section` with CSS class `gift-cards-hero`: the decoration image
  (`_art`), then a 12-column grid (`_layout`) with the text column (`_copy`: H1, desktop and mobile sublines, the
  desktop delivery note, desktop and mobile rating lines) and the photo column (`_photo`).
- Bottom:
  - `gift-cards-how`: green section with the decoration image, the "How it works" heading and a 3-column cards grid
    (`_steps`), each card an icon, a title and desktop/mobile texts.
  - `gift-cards-reviews`: header grid with "Families love their Budsies", the rating line and "Read all reviews →"
    (`/reviews/`), then the existing `reviews` block with widget `testimonial_carousel`, unchanged. The carousel's
    reviews and look come from the Fera account, as on the other pages.
  - `gift-cards-faq`: "Gift card questions" and six `collapsible_block`s with the approved answers; the last links to
    Contact Us (`https://support.budsies.com/support/home`, new tab).

The CSS classes (`gift-cards-hero`, `_art`, `_copy`, …) are styled by the page itself
(`pages/gift-card-constructor/_stories.scss` in the theme). Editors can change texts, images and order freely; a new
section without these classes gets the site's default Storyblok look. Desktop/mobile variants use each block's
Display field ("mobile-hidden" / "mobile-only").

## Transfer to the live space (operator)

1. Confirm the component schemas listed above in the live space.
2. Upload the eight images (from the staging asset folder, the #37452 attachments or a Figma export) to the live space's asset library (for example a folder
   "Gift cards page - Christmas 2026").
3. In the live space, create the stories `blocks/gift_cards_page_top` and `blocks/gift_cards_page_bottom` (content
   type `block`) in the `blocks` folder, or open them if they exist. Paste the `content` of each JSON file, for example
   through the Management API (`POST /v1/spaces/{space}/stories` with `{"story": {"name", "slug", "parent_id",
   "content"}}`) or by copying the stories from the staging space with Storyblok's copy feature.
4. Relink every image field to the live asset: the JSON files hold staging asset URLs
   (`https://a.storyblok.com/f/240095/…`). Replace `240095/<size>/<hash>/<name>` with the live upload of the same file.
5. Save as draft, check the page in the Storyblok preview at 1440 and 375 px, then publish both stories when the
   release goes live. The old content of these blocks is replaced without a code release.
6. The facts in the FAQ ("No fees, and the card doesn't expire.", leftover balance, prices) were drafted by the PM;
   Frankie confirms them before publishing (requirements R8). Locally there is no fee and no expiry.

## Release check

Locally the Fera key is empty, so the testimonial carousel renders only its container. On an environment where Fera is
enabled, check after publishing that the carousel shows reviews under "Families love their Budsies" and that its look
is the same as on the other pages that use it.
