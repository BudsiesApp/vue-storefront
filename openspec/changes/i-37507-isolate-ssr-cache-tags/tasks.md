# Tasks

## 1. Bind cache tags to the render

- [ ] 1.1 Add a bundled core cache-tag writer, document its per-render lifetime and bind the existing output set at the start of `createApp`. Remove server and client prototype initialization and keep browser writes inert.
- [ ] 1.2 Migrate product and category resolvers plus backend settings, Budsies, gift card, URL rewrite and Storyblok writers. Preserve all tag names, conditions and timing, including writes before and after awaits and preview `no-cache`.
- [ ] 1.3 Replace the temporary `$cacheTags` inventory in `test/upgrade/prohibited-vue-instance-access.js` with a prohibition. Preserve the existing scoped component exceptions.

## 2. Verify isolation

- [ ] 2.1 Add deterministic regression coverage exercising the writer through separate render bundles sharing Vue. Control product loading with deferred promises, cover both start orders and the split product load, and compare complete product, rush and story tag sets against sequential results for each render.
- [ ] 2.2 Exercise the output cache with base and query Pillows keys plus Pajamas. Check response and stored tags, invalidate the Pillows Top tag, and assert fresh Pillows content on each next lookup and a Pajamas hit.
- [ ] 2.3 Run `yarn test:upgrade:vue-instance-access`, the affected unit tests including core output-cache coverage, lint and the client/server build in the UI app container.
