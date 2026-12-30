# Proposal

## Why

Product options and category filters currently become query parameter names, so the page cache cannot distinguish them from arbitrary visitor parameters without knowing the catalog. A fixed list lets visitors share server-rendered pages across tracking links while preserving the designs, products and order that each link requests.

## What Changes

- Vary shared server-side rendering (SSR) and its page cache by only four query names: `page`, `customization`, `sort` and `filters`. Keep other parameters available to the browser and forward each visitor's own values on redirects. Keep Storyblok draft previews outside shared caching.
- Put all design selections into one `customization` parameter, e.g. `?customization=front_design.paw,back_design.heart`. Use the same format in forms, product links, Storyblok cards and grids, Petsies phrase-pillow aliases and Magento rewrite destinations. Ignore self-rewrites.
- When a link, Back or Forward changes the address of an open form, apply the destination's designs and restore defaults for omitted or unavailable options. Keep the photo, name and other entries the resulting design offers. Remove the rest as for a manual design change. Write the resulting catalog SKUs to the address even if the design stayed the same. An exact repeat leaves the form untouched.
- Load each pillow design once for both preview sizes. Show “Try again” on each failed side. Keep Add to Cart unavailable until both designs load and the photo fits. The artwork matches each side's large preview.
- Lock edits during submission while keeping navigation and Flip available. If the shopper leaves during upload, add nothing. Otherwise, when upload ends, compare the designs, crop, name and accent color with the form once. If they differ, discard the files and ask the shopper to check the preview.
- Put category selections into one `filters` parameter, e.g. `?filters=color.12,size.34&sort=final_price:desc&page=2`. Filters can take multiple values except `price`: use only the first available range in link order, including for repeated legacy `price` parameters. Apply the same filters and order to initial and later results.
- Changing filters or sorting through the controls starts at page one. Clearing filters also starts at page one and keeps the sort order. Keep the controls disabled for customers.
- Emit literal commas and accept encoded commas. Redirect known legacy links with HTTP 301 on full loads and continue reading them in the app. Convert old filter names only on category routes so wizard links retain `size`.
- Exclude `customization` from default traffic attribution capture alongside `product_design`.

## Capabilities

### New Capabilities

- `customization-url-query`: Encodes customization selections, pre-selects them from new and old links, and keeps the open form, pillow preview and cart artwork consistent through navigation.
- `category-url-query`: Carries category filters, sort order and pagination across shared links, navigation and subsequent product loads.

### Modified Capabilities

- `ssr-output-cache-isolation`: Replaces the ignored-key list with a fixed allowlist, retains current-request redirect behavior, and bypasses cache reads and writes for Storyblok previews.
- `traffic-attribution-capture`: Treats the new customization parameter as sensitive under existing route-query capture defaults.

## Impact

The storefront app and the Petsies theme in `src/themes/petsies-capybara` (`vsf-capybara`) ship together. Published links using the six known design names or four category filter names remain supported indefinitely, including existing Magento feed links. No content or rewrite inventory, data migration, API change or new dependency is required. Magento feed generation follows the storefront release in [#37567](https://redmine.gorbunov.studio/issues/37567). Other brands roll out separately with their matching theme changes (see [Migration Plan](design.md#migration-plan)).
