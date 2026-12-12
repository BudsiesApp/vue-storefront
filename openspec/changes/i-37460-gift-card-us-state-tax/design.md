# Design

## Context

The `gift-card` Vuex action fetches quantities 1–5 after mount for each of three shipping SKUs and reuses pending or loaded entries by `sku:countryId`. The Budsies theme's `useConstructor` feeds the selected entry's shipping price and two tax rates to `constructorValuation`. This one result drives the summary, preview, fixed bar and submitted amount. The companion Magento change adds regional estimates to these same responses.

## Goals / Non-Goals

**Goals:** Make the existing destination lists searchable using checkout's control, with immediate state changes, consistent values and editable in-page choices on desktop and mobile.

**Non-goals:** A second tax calculator, changes to shipping prices, state persistence, changes to the cart payload structure, other countries' regions or another brand's page.

## Decisions

### Reuse checkout identities and page controls

Use `@vue-storefront/i18n/resource/states.json` → `US`, the same options as `o-base-address-form.vue`. Use each entry's `id` for selection and `name` for display. Four of the 65 entries share the code `AE`; neither code nor the list of taxed states can identify the choices.

Keep `useConstructor`'s Table Rates `countryOptions` and the existing state options: “I don't know” (`unknown`) first and selected by default, then the checkout regions with stringified IDs as `value`. Carry each region's `code` alongside `name` and `value` for search only. Keep the selection alongside `country` in `useConstructor`, so returning from step 2 retains it. Derive the active region only for US product gifts; a remembered choice has no effect while hidden.

Append the selected name and country to the product `giftRecap` in `use-constructor-copy.ts`, including commission. Leave the existing recap alone when no region applies. Keep this text out of shared cart labels and builder choices.

### Search within the existing destination lists

In `ConstructorSelection.vue`, replace both destination `SfSelect` controls with the theme's `MMultiselect`, as used by `o-base-address-form.vue`. Bind the existing models with `id-field="code"` for countries, `id-field="value"` for states and `label-field="name"` for both. Use `labelled-by` with the existing external labels. Keep free text off. Only a selected value reaches the constructor, never the transient search text.

The wrapper uses `required` for both `aria-required` and whether the selection can be cleared. Keep country required. For state, pass `:required="false"` and opt into preventing deselection. A wrapper prop such as `preventDeselect` defaulting to false lets `allow-empty` use `!required && !preventDeselect` while `required` alone controls the accessibility attributes. A buyer can always choose “I don't know” without leaving a blank field.

Preserve the supplied state order so “I don't know” stays first when the search is empty. For the gift card state field only, turn off the fork's `internal-search` and use `search-change` in the wrapper to filter the displayed options by a trimmed, case-insensitive substring of the name or code. Keep `selectedOption` bound to the full `allOptions` list even when the query hides the current selection. Clearing the query or closing the list restores all options. The unknown option matches by name only.

Keep the code out of the label: the fork uses that label for the closed combobox input value as well as visible text, so replacing just the visible text would still expose “New York NY” to assistive technology. The normal name label works for both. The country field keeps built-in name search. Checkout retains default sorting, search, required behavior and autofill; `stateCodeAutocompleteOptionSearch` is for autofill only.

This reuses checkout's search, focus, keyboard navigation and mobile body scroll lock (rung 2). The opt-in wrapper changes (rungs 3–4) avoid implementing filtering and focus management in `SfSelect` or changing the dependency. Search requires no Magento or VSF API changes.

Keep the state field after country and before the hint. Scope the underline, chevron, spacing, focus and long-label styles to the constructor. Render the selected labels directly during SSR and hydration, retiring the `SfSelect`-specific initial overlay and reveal handlers for these two fields. Keep the time-zone selector's existing `SfSelect` behavior. Verify that opening either destination list reveals it without excessive page movement and leaves the search input focused, including when a mobile keyboard opens.

### Select a pair, not a new request

The existing VSF API route forwards the response without projecting fields. Extend `adaptShippingAndTaxRates` with `region_tax_rates`: a list of `{ region_id, goods_tax_rate, shipping_tax_rate }` for US and `[]` elsewhere. Adapt the regional pairs by ID and reuse the current finite, nonnegative rate validation at this boundary. A malformed response uses the existing failed-rates behavior; missing data is not a tax exemption.

Read the selected region's pair from the current product entry, otherwise the top-level pair for “I don't know” or other countries. Pass it to `constructorValuation` with the same shipping cents. Magento already returns `0/0` outside collection regions, the nationwide pair for collecting states without rates, and independent maxima otherwise. Use those values directly, including zero shipping tax. The existing nationwide pair is the country maximum in **both** fields, not separate US rule maxima.

This reuses the control, checkout data, Vuex request and arithmetic (rung 2) with small adapter and selection changes (rung 4). A per-state request would require a new key and repeat shipping collection. Hard-coded rates or collection rules would require storefront releases for tax changes.

## Risks / Trade-offs

- All three US SKU responses include the regional list. In return, changing the state requires no request or new loading state. Rates refresh through the existing page lifecycle.
- App CI selects theme PRs targeting default themes. A companion PR targeting `37350-gift-cards-page-redesign` does not match that filter, so local checks need the paired `vsf-capybara` branch. The payment submodule is unrelated.

## Migration Plan

Release Magento's additive field first, then the app and Budsies theme together. No VSF API change or frontend tax data step is needed. Roll back the app and theme together before reverting Magento.
