# Tasks

## 1. Campaign title link

- [x] 1.1 In `Banner.vue`, render the title link as `router-link` when `title_url` starts with `/` and keep the native `a` for a full address. Keep the `_title-link` class on both and the plain title without a destination. Verify with the tests in 1.2.
- [x] 1.2 Update the title link tests in `Banner.spec.ts`. Assert that a path goes to the router with the exact destination and that a full address stays a native link with the exact `href`, both without a new-tab target. Keep the assertions for the title text, the timer and the switch between linked and unlinked campaigns. Verify that all banner tests pass.

## 2. Checks

- [x] 2.1 Run the TypeScript check, lint for the changed files and the maintained unit tests. Verify that they pass.
- [x] 2.2 In a local browser, click a title linked to `/giftcards/` and one linked to `https://www.budsies.com/giftcards/`, each from the homepage and from a nested page. The campaign used to check the image banner links can supply both titles. Verify that the path opens without a page reload, that the full address opens exactly, that both use the same tab, and that the title looks the same at desktop and mobile widths.
