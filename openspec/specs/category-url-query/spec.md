# category-url-query Specification

## Purpose

Keep the products and their order consistent when shoppers share a category link, navigate within the storefront or load more products.

## Requirements

### Requirement: Category links carry one list of filters

The storefront SHALL use one `filters` parameter containing comma-separated `name.value` pairs. Repeating a filter name selects multiple values except for `price`, which selects at most one range. The first dot separates the name from the existing option ID or price range. Filter names must contain neither dots nor commas; values must contain no commas. Generated URLs and redirects SHALL use literal commas and accept `%2C` on input. `sort` and `page` SHALL remain separate parameters.

#### Scenario: Several values for the same filter
- **WHEN** a category link specifies `?filters=color.12%2Ccolor.15%2Csize.34` and those options are available
- **THEN** it selects the same two colors and size as `?filters=color.12,color.15,size.34`

#### Scenario: Ignore only unusable pairs
- **WHEN** a category receives an available price range and color together with a malformed pair, an unknown filter and an unavailable size
- **THEN** the price range and color still apply and the other pairs have no effect

### Requirement: Only the first available price range applies

After applying new-over-legacy precedence, the storefront SHALL use only the first requested `price` range in link order that exists in the unfiltered destination category. It SHALL ignore later ranges and omit the price filter if none match. Every product search, including SSR, in-app navigation, numbered pages and infinite scrolling, SHALL use the same choice. No URL rewrite is required to remove ignored ranges.

#### Scenario: Two available ranges in either order
- **GIVEN** both price ranges are available
- **WHEN** a shopper opens `?filters=price.0.0-50.0,price.50.0-100.0`
- **THEN** the products and total match `?filters=price.0.0-50.0` alone
- **AND** reversing the pairs gives the results of `?filters=price.50.0-100.0` alone on every page

#### Scenario: Skip an unavailable range before an open-ended range
- **WHEN** a link specifies `?filters=price.missing,price.150.0-*,price.0.0-50.0,color.12,color.15` and only `missing` is unavailable
- **THEN** the search applies the lower bound of 150 with no upper bound and both colors, including on scroll

#### Scenario: New price pairs take precedence before availability is checked
- **WHEN** the link contains `?filters=price.missing,color.12&price=0.0-50.0` and only the old range and color exist
- **THEN** the search applies color `12` without a price restriction on a full load and in the app

### Requirement: Every product load uses the category link's filters and order

The storefront SHALL match requested values against the unfiltered destination category, independently of previous searches. It SHALL apply the requested available filters and sort order on the server, after hydration and during in-app navigation, including changes within the same category. For sequential loads, the displayed products, total and subsequent pages or infinite-scroll results SHALL correspond to the same selection and order.

#### Scenario: Open a sorted, filtered page
- **WHEN** a shopper opens `/c/photo-pillows-designs/?filters=color.12,size.34&sort=final_price:desc&page=2` with both options and a second page available
- **THEN** SSR and in-app navigation show the second page of matching products in descending price order
- **AND** hydration retains the filtered results and total

#### Scenario: Change the selection without leaving the category
- **WHEN** the current category has finished loading and a shopper follows a link to the same category with a different filter or sort order and no `page`
- **THEN** the first page and total reflect the new query
- **AND** pagination or infinite scrolling continues that result set without mixing in products from the earlier query

#### Scenario: Open a later page on mobile
- **WHEN** a shopper on a mobile screen opens a category link with `page=2`, on a full load or in-app, and a second page is available
- **THEN** the list starts with the second page's products
- **AND** infinite scrolling continues with the third page

#### Scenario: The requested page of a new selection fails to load
- **WHEN** a shopper follows a link to another selection and `page=2` in the same category and any of its product searches fails
- **THEN** the URL, products, total and paging position stay those of the previous selection
- **AND** following the link again can load the requested page

#### Scenario: Scroll after an empty selection
- **WHEN** a selection without matches is replaced in the same category by one with more than one page
- **THEN** infinite scrolling loads the later products of the new selection

#### Scenario: An earlier color selection hid an available size
- **GIVEN** size `99` exists in the category but no product in color `12` has that size
- **WHEN** a shopper opens `?filters=color.12` and then follows `?filters=size.99` in the same category, directly or after visiting another page
- **THEN** only products of size `99` appear, just as on a fresh visit to that link
- **AND** this also holds when the color results came from the server and were hydrated in the browser

#### Scenario: An earlier scroll request finishes late
- **WHEN** infinite scrolling starts a request and a different filter or sort order replaces the displayed results before that request finishes
- **THEN** the late response changes neither the new products nor their total or pagination position

### Requirement: Old filter names work only as category filters on category routes

Categories SHALL support `color`, `erin_recommends`, `price` and `size` indefinitely. Full GETs SHALL redirect (301) before cache lookup, keeping repeated values in order in `filters` and retaining other parameters. Both redirected and in-app links SHALL preserve legacy results except that only the first available price range applies. A well-formed `filters` pair overrides all old values for its name. Elsewhere these keys SHALL retain their meaning.

#### Scenario: Repeated legacy prices survive conversion in order
- **WHEN** a shopper requests `?price=missing&price=0.0-50.0&price=50.0-100.0&sort=final_price:desc` on a category offering both numeric ranges
- **THEN** the 301 carries `filters=price.missing,price.0.0-50.0,price.50.0-100.0` and retains `sort`
- **AND** the destination and an in-app visit to the original link both show only the first available range `0.0-50.0` in descending price order

#### Scenario: Convert a category link without losing other parameters
- **WHEN** a browser requests `/c/photo-pillows-designs/?color=12&color=15&size=34&sort=final_price:desc&page=2&utm_source=example`
- **THEN** the 301 Location includes `filters=color.12,color.15,size.34`, preserves `sort`, `page` and `utm_source`, and omits the old filter keys
- **AND** opening the destination or following the original link in the app shows the same results

#### Scenario: Uppercase category prefix
- **WHEN** a browser requests `/C/photo-pillows-designs/?price=150.0-*`
- **THEN** it is redirected to the `filters` format like the same link under `/c/`

#### Scenario: Prefer the new form per filter
- **WHEN** a full load or in-app visit supplies `filters=color.12,color.15&color=17&size=34` with all options available on a category
- **THEN** colors `12` and `15` and size `34` apply, and color `17` does not

#### Scenario: Preserve the creation wizard's size
- **WHEN** a shopper opens a Petsies creation wizard link such as `/forevers/create/?product=dog&size=medium`
- **THEN** the browser receives `size` unchanged, without a filter conversion or redirect

### Requirement: Category controls preserve unrelated parameters

Filter and sort controls SHALL remain disabled for customers. When enabled locally, they SHALL write one `filters` list when nonempty, keep `sort` separate, remove legacy filter keys and retain unrelated parameters. Changing filters or sorting and clearing filters SHALL remove `page` and show page one. Clearing filters SHALL preserve `sort` and omit `filters`.

#### Scenario: Edit and clear a selection
- **GIVEN** the controls are enabled locally and the category link has `?filters=color.12&sort=final_price:desc&page=3&utm_source=example`
- **WHEN** the shopper adds a second color, changes the sort order or clears the filters, each starting from that link
- **THEN** each action shows page one, removes `page` and keeps `utm_source=example`
- **AND** adding color `15` writes `filters=color.12,color.15` and keeps `sort=final_price:desc`
- **AND** changing the order keeps `filters=color.12` and writes the new `sort`
- **AND** clearing removes `filters` and keeps `sort=final_price:desc`
