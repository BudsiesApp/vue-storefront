# Design

## Context

`Banner.vue` renders the title as text inside a native `a` bound to `title_url`. Magento validates this field on save: it is either a path starting with a single `/` or a full http(s) address, and it is omitted when empty.

## Goals / Non-Goals

**Goals:** send site paths through the router and leave full addresses to the browser.

**Non-Goals:** changing links in the description. They are part of HTML rendered with `v-html`, and routing them would need a click handler. They keep reloading the page.

## Decisions

**Choose the element by the first character.** Render `router-link` when `title_url` starts with `/`, the existing native `a` otherwise, and plain text when it is absent. Magento guarantees the two formats, so no further URL parsing is needed.

**Do not use the Storyblok helpers.** `sb-router-link` and `isUrlExternal()` belong to the Storyblok module. This banner is a regular component, and one string check does not justify the dependency.

**Keep the title class on both elements.** `_title-link` carries the underline and the inherited color, so the title looks the same in both cases.

## Risks / Trade-offs

- [A path typed with capital letters, such as `/Pet-gifts/` for the page `/pet-gifts/`, now shows the storefront's 404 page. The redirect to lowercase works only when the page is requested from the server] → Accepted. Marketing types the path in lowercase.
- [A path to a page outside the storefront, such as `/blog/`, now shows the storefront's 404 page instead of being requested from the server] → Accepted. Marketing uses the full address for such pages.

The image banner already handles both kinds of paths this way.

## Migration Plan

Release through `petsies-theme` and propagate it to `bulkorders-theme` as usual. The change does not depend on a theme or Magento release. Reverting the component restores the page reload.
