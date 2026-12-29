# Category URL query

## Purpose

Keep the products and their order consistent when shoppers share a category link, navigate within the storefront or load more products.

## ADDED Requirements

### Requirement: Category links carry one list of filters

The storefront SHALL use one `filters` parameter containing comma-separated `name.value` pairs, repeating the name for multiple values. The first dot separates the name from the existing option ID or price range. Filter names must contain neither dots nor commas; values must contain no commas. Generated URLs and redirects SHALL use literal commas and accept `%2C` on input. `sort` and `page` SHALL remain separate parameters.

#### Scenario: Several values for the same filter
- **WHEN** a category link specifies `?filters=color.12%2Ccolor.15%2Csize.34` and those options are available
- **THEN** it selects the same two colors and size as `?filters=color.12,color.15,size.34`

#### Scenario: Ignore only unusable pairs
- **WHEN** a category receives an available price range and color together with a malformed pair, an unknown filter and an unavailable size
- **THEN** the price range and color still apply and the other pairs have no effect

### Requirement: Every product load uses the category link's filters and order

The storefront SHALL apply the requested available filters and sort order on the server, after hydration and during in-app navigation, including changes within the same category. The displayed products, total and subsequent pages or infinite-scroll results SHALL correspond to the same selection and order.

#### Scenario: Open a sorted, filtered page
- **WHEN** a shopper opens `/c/photo-pillows-designs/?filters=color.12,size.34&sort=final_price:desc&page=2` with both options and a second page available
- **THEN** SSR and in-app navigation show the second page of matching products in descending price order
- **AND** hydration retains the filtered results and total

#### Scenario: Change the selection without leaving the category
- **WHEN** a shopper follows a link to the same category with a different filter or sort order and no `page`
- **THEN** the first page and total reflect the new query
- **AND** pagination or infinite scrolling continues that result set without mixing in products from the earlier query

### Requirement: Old filter names work only as category filters on category routes

On category routes the storefront SHALL support `color`, `erin_recommends`, `price` and `size` indefinitely. A full GET SHALL redirect with HTTP 301 before page-cache lookup, combining repeated legacy values into `filters` and retaining other parameters. In-app navigation SHALL read the same values. A well-formed `filters` pair takes precedence over all old values for that name. Elsewhere these four parameters SHALL retain their existing meaning.

#### Scenario: Convert a category link without losing other parameters
- **WHEN** a browser requests `/c/photo-pillows-designs/?color=12&color=15&size=34&sort=final_price:desc&page=2&utm_source=example`
- **THEN** the 301 Location includes `filters=color.12,color.15,size.34`, preserves `sort`, `page` and `utm_source`, and omits the old filter keys
- **AND** opening the destination or following the original link in the app shows the same results

#### Scenario: Prefer the new form per filter
- **WHEN** a full load or in-app visit supplies `filters=color.12,color.15&color=17&size=34` with all options available on a category
- **THEN** colors `12` and `15` and size `34` apply, and color `17` does not

#### Scenario: Preserve the creation wizard's size
- **WHEN** a shopper opens a Petsies creation wizard link with a supported `size`
- **THEN** the browser still receives `size` and pre-selects it without a filter conversion or a filter redirect

### Requirement: Category controls preserve unrelated parameters

Filter and sort controls SHALL remain disabled for customers. When enabled locally, they SHALL write only the current filters in one `filters` parameter, keep `sort` separate, remove obsolete legacy filter keys and retain unrelated parameters. With no filters selected they SHALL omit `filters`.

#### Scenario: Edit and clear a selection
- **WHEN** the controls are enabled locally and a shopper adds a second color, changes sorting and then clears filters on a category link with `utm_source=example`
- **THEN** the sorted link has one comma-separated `filters` value and a separate `sort`
- **AND** clearing removes the filters and every step keeps `utm_source=example`
