# Design

## Context

`core/scripts/utils/ssr-renderer.ts` creates `context.output.cacheTags` for each render. The response handler uses that set for `X-VS-Cache-Tags` and the output cache. Direct context writes already reach the right set. However, `createApp` also assigns the set to `Vue.prototype.$cacheTags`. Webpack externalizes Vue, so a second render replaces that reference for both requests. Product resolution writes on both sides of an await, which can split even one product's tags across responses.

## Goals / Non-Goals

**Goals:** Keep all writers for a render on the same set from application startup through the last asynchronous contribution. Preserve tag values, deduplication, `no-cache` and existing invalidation semantics.

**Non-Goals:** Investigating `process.storeView` or unrelated shared state, deciding whether untagged responses are cacheable, changing query normalization or migrating already scoped theme writes.

## Decisions

### Use the existing per-render server bundle

Vue 2.7's `createBundleRenderer` evaluates the server bundle afresh for each render by default. `core/build/webpack.server.config.ts` bundles local core modules. Place a small cache-tag writer in a local core module, bind it to the existing output set at the start of `createApp` before any asynchronous work, and let bundled callers add tags through it. Keep the binding inside that bundle, separate from request services, process globals and external dependencies. Browser calls have no SSR output and can do nothing; remove the client prototype initialization.

This reuses the same lifetime as the application without threading a new parameter through Vuex getters and resolvers or introducing Node async context into shared browser code. A second set or a final merge cannot recover ownership once a write goes to the wrong render.

### Preserve the existing invalidation path

Replace every prototype writer, including the Storyblok preview `no-cache` path. Keep each contribution at its current point in data loading. Each distinct page key then receives its own story-specific tag through the existing output cache. Invalidating that tag reaches all dependent keys without a broader purge or a change to the publishing integration.

## Risks / Trade-offs

- Reusing a server bundle across requests or externalizing the writer would share the binding again → document the renderer assumption beside the binding and exercise overlapping renders with separate bundle evaluations and shared Vue. A test that only writes directly to two context sets would miss the defect.
- Previously mis-tagged entries cannot acquire missing dependencies retroactively → the fix applies as entries are populated under the new build. Use the normal release cache turnover; no per-publication purge is required.
