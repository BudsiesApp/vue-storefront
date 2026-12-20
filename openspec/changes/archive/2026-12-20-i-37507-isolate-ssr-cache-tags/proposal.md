# Proposal

## Why

Concurrent storefront renders can write cache tags to another page through the shared Vue prototype. A Storyblok publish can then leave a stale Pillows variant cached and evict Pajamas instead.

## What Changes

- Keep each render's dependency tags with its own response across asynchronous data loading and rendering.
- Preserve selective invalidation for every cached variant that uses a published story, including distinct query variants.

## Capabilities

### New Capabilities

### Modified Capabilities

- `ssr-output-cache-isolation`: Require complete, isolated tag sets on overlapping cache misses and selective invalidation after publication.
- `vue-instance-extension-cleanup`: Reject `$cacheTags` in the Vue extension inventory while retaining the existing scoped `$ssrContext` exceptions.

## Impact

Vue Storefront UI owns the tag binding, data resolvers, module writers and Vue access check. Existing theme writes to the render context, cache keys, tag names, storage and publication handling stay unchanged. No API, submodule or dependency changes are needed.
