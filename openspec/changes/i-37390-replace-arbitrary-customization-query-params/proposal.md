# Proposal

## Why

Customization option SKUs become query parameter names today, so the storefront cannot know in advance which parameters affect server-rendered output. A fixed format lets requests with tracking or unknown parameters share one page-cache entry while keeping existing design links usable.

## What Changes

- Use `page` and repeated `customization=<option_sku>.<value_sku>` as the only query parameters that vary shared SSR output. Keep excluded query pairs available to the current browser and on storefront redirects.
- Bypass the page cache for Storyblok editor preview requests and retain their preview parameters during rendering.
- Convert known old customization parameters on full page loads with a 301 redirect, and continue reading them on in-app navigation. Match value SKUs case-insensitively.
- Emit the new format from customization forms, category product links and branded phrase-pillow aliases. Preserve queries through trailing-slash redirects and Magento URL rewrites.
- Exclude the new parameter from the same default traffic attribution capture that excludes `product_design`.

## Capabilities

### New Capabilities

- `customization-url-query`: Encodes customization selections, pre-selects them from new and old links, and preserves them through storefront link generation and URL rewrites.

### Modified Capabilities

- `ssr-output-cache-isolation`: Replaces the ignored-key list with a fixed allowlist, retains current-request redirect behavior, and bypasses cache reads and writes for Storyblok previews.
- `traffic-attribution-capture`: Treats the new customization parameter as sensitive under existing route-query capture defaults.

## Impact

This change edits the storefront app and the Petsies theme in `src/themes/petsies-capybara` (`vsf-capybara`). Budsies receives the theme changes through the regular `petsies-theme` → `budsies-theme` merge. Existing Magento and Storyblok links can continue using their current URLs. Update VSF before the separate Magento product feed change.
