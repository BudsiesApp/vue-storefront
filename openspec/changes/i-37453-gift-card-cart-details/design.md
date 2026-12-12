# Design

## Context

See [proposal.md](proposal.md) for motivation and [the presentation contract](specs/gift-card-cart-presentation/spec.md) for behavior.

The [approved cart and checkout mockup](mockups/gift-card-cart-checkout.html) illustrates the existing brand layout, field ordering and responsive label treatment, including the long-message preview and disclosure controls. Its mockup navigation, outlines and sample data are not application requirements.

- Gift-card data already lives under `product_option.extension_attributes`: `am_giftcard_options` carries personalization/delivery and its sibling `budsies_gift_card_builder_choices` carries product SKU, quantity per card, upgrade codes and shipping country.
- `src/modules/shared/helpers/get-product-options.function.ts` preserves both attributes. Cart `mergeActions.ts` copies them from server items; `productActions.ts` preserves product options when rebuilding a catalog-backed line. No new transport is needed.
- `theme/helpers/get-cart-item-options.function.ts` deliberately handles only ordinary custom/configurable options. Gift cards have neither metadata set, so that fallback currently returns no display rows.
- Detailed cart lines use `pages/DetailedCart/cart-line-item.vue`. Checkout sidebar and desktop review both use `o-cart-items-table.vue` → `o-order-content.vue`; mobile review has a separate configuration slot in `o-confirm-order.vue`.
- The constructor sends a calendar day (`YYYY-MM-DD`) plus time zone. Magento Amasty `GiftCard\Product\Type\GiftCard` stores `DeliveryDate::toUtc()` as a zone-less **UTC** `YYYY-MM-DD HH:mm:ss` and returns it through `CartItemProcessor::processOptions()`. The scheduling flag can be absent on return. A returned UTC day is not necessarily the recipient's day.
- The theme already names Budsie/Selfie/Specialty Commission, has gift-oriented upgrade labels in `use-constructor.ts`, and uses the shared countries resource. Those bounded choices do not require new catalog requests.

## Goals / Non-Goals

**Goals:** Derive read-only details once at the gift-card display boundary; share one renderer with explicit cart/checkout modes; reuse saved options and existing wording without introducing I/O.

**Non-Goals:** Changing the gift-card payload, scheduler, cart identity, quantity updates, generic option parser, shared customization renderer or purchase flow. Do not fetch catalog products, rates or settings merely to display a saved card.

## Decisions

### 1. Small gift-card display adapter, not generic option conversion

Add a pure typed adapter under `src/modules/gift-card/helpers/` that reads the existing Amasty options and optional builder choices into a display model. Presence of Amasty options identifies this path; no Budsies store-code or constructor-route gate is permitted. Preserve missing optional fields as absent rather than introducing placeholder personal data.

The adapter exposes saved personalization, normalized delivery and optional coverage. It does not change the source item or persist formatted strings. The theme formats/translates the model, with services obtained from `core/application-services` when Composition API is used.

**Cost:** rung 2 for existing types/transport, rung 4 for the small pure adapter. Injecting fabricated custom options into `getCartItemOptions()` would break its metadata guard and mix cart-only fields into compact consumers. Rebuilding Magento totals options, changing the API or adding a store/cache would cost more and add no required outcome.

### 2. Normalize the two real delivery representations at one display boundary

Treat a date-only value as the selected recipient calendar day, without browser-zone conversion. Interpret the returned Magento timestamp explicitly as UTC, then derive year/month/day in `am_giftcard_date_delivery_timezone` using existing Intl capabilities. Format that calendar day consistently with a short month, day and year in cart and checkout: English examples are `Dec 25, 2026` and `Jan 2, 2027`. Do not feed this display normalization back into cart submission or identity.

Nonempty dates determine scheduled delivery even without `is_date_delivery`. December 25 maps to `Christmas morning ({date})`; another date maps to `Scheduled for {date}`. No date maps to `Right after checkout`, matching the constructor and approved mockup. Use the normalized recipient day for the Christmas decision, not a string prefix from the UTC timestamp, the browser clock, a current-season year or a remembered constructor mode.

**Cost:** rung 4, a bounded conversion around maintained platform APIs. Returning UTC data is an observed external boundary and losing the correct date violates restoration parity; this conversion is necessary. A new date library, arbitrary-format parser, additional validation/retry layer or backend migration is not.

### 3. Reuse bounded product and upgrade wording

Map the constructor's three bundle SKUs to Budsie, Selfie and Specialty Commission and its existing upgrade codes to the gift-oriented names already used on the constructor. Extract the small relevant label metadata from the constructor into a shared pure helper rather than maintaining a second independent copy. Reuse its quantity phrases, including `1 Selfie`, `2 Budsies` and `1 Specialty Commission`; always include the number. Retain all existing constructor wording and behavior. Reuse its `countryPhrases` and existing countries resource for saved-country wording, such as `shipping to the United States`.

Coverage always uses saved quantity per card, not the cart line's `qty` and not reconstructed current prices. Render product and country in one Covers summary; cart adds the named selected upgrades, while checkout leaves upgrades out. Retain the Covers label even for line quantity above 1; a separate Each card covers label is out of scope. No builder choices means no coverage. Commission naturally has no upgrades.

**Cost:** rungs 2/4. The supported choices are already a bounded project contract; a catalog loader and readiness/error state would add runtime complexity and make restored details depend on unrelated requests.

### 4. One theme renderer with two explicit modes

Create a focused reusable gift-card details component accepting the display model and `cart` or `checkout` mode. Put new labels and sentence patterns through i18n and update the theme's existing translation resources using the repository extraction command.

- `cart-line-item.vue`: render cart-mode details in the existing line layout, visible rather than inside the collapsed Customizations section. Non-gift items retain their exact existing configuration path. Gift details have no editing controls.
- `o-cart-items-table.vue`: map the adapter result into an optional typed gift-card-details field on `OrderContentItem`.
- `o-order-content.vue`: use checkout-mode gift-card details when that optional field is present; otherwise keep `cart-item-configuration` unchanged. The table is shared beyond checkout, so do not infer gift details from names or modify non-cart callers.
- `o-confirm-order.vue`: use the same checkout-mode renderer in the mobile review configuration slot.

Sender/message/upgrades are a mode decision in this component, not separate sidebar/review data pipelines. The compact mode contains exactly the same fields in all three checkout locations. Do not extend the globally shared customization component, mini cart or order-history mapping.

**Cost:** rung 4 for small owning-layer UI additions using existing layouts. Three separately assembled summaries would be initially easy but drift. A generic detail-rendering framework or a new cart layout is unnecessary.

### 5. Plain text, wrapping and an optional zone suffix

Render names, address and message with Vue text interpolation, not HTML or the ordinary totals-option decoder: these fields are the raw structured gift-card contract. Wrap long personal values and preserve line breaks in complete messages. Never permanently truncate the message or email to make a row fit. Existing brand typography, spacing and cart-column layout remain authoritative.

Follow the [approved message treatment](mockups/gift-card-cart-checkout.html): fold whitespace, including line breaks, into single spaces for the length decision and preview only. Over 100 characters starts collapsed to a single-paragraph preview of about 90 characters cut at a word boundary with an ellipsis. Retain the complete original message for expansion. At 100 characters or fewer, show the original message whole with line breaks and no control. Reuse the theme's existing translated Show more / Show less labels and underlined text-button style, with keyboard operation and `aria-expanded`. Expanded Show less sits on its own line. Keep one local expansion boolean per rendered card, initially false; no Vuex state, persistence, API writes or generic accordion subsystem is needed. Checkout mode omits the message and control entirely.

Use CSS container queries for the approved available-width layout, as the theme already does in `order-item-photo-upload-form.vue`. Wide components get a separate label column; narrow components, including the roughly 171 px sidebar and phones, get inline labels with colons. Follow the existing custom-property pattern for container rules because the scoped-style plugin does not rewrite `@container` selectors; do not copy mockup selectors blindly or use viewport width alone for sidebar layout.

For the good-to-have scheduled-zone suffix, use built-in Intl formatting of the saved zone with a generic long time-zone name, such as Eastern Time, rather than a raw IANA ID, hardcoded name table or settings request. Render ` · {zone}` in muted text only where it fits on the same line in tablet/desktop cart and desktop review table. Omit it in the sidebar, phone review list and phone cart. Apply that treatment equally to Christmas and another picked date, using CSS container widths rather than text measurement or resize state.

**Cost:** rungs 2/4. A component-local boolean and derived preview satisfy the approved disclosure without changing stored data or the existing collapsed Customizations section. Inert rendering is necessary for user-entered content; a sanitizer, HTML renderer or extra input validation would duplicate the wrong boundary.

## Risks / Trade-offs

- [Original delivery mode is not stored] → Classify by recipient-zone calendar day. A Pick a date card for December 25 also says Christmas morning; this accepted wording trade-off avoids new persistence.
- [Local and returned date shapes differ] → Test date-only and real UTC timestamp forms, including a recipient-day boundary and missing returned scheduling flag. Do not generalize to speculative legacy string formats.
- [Catalog-independent wording] → Reuse the constructor's supported product/upgrade labels. No new unknown-SKU compatibility layer is added; adding constructor choices must update their shared metadata.
- [Scheduled-card identity excludes exact date/zone] → Keep the existing accepted merging behavior. Display the saved card actually present on the line; this feature does not redesign identity.
- [Space for a time zone varies] → Required delivery details take priority. The optional suffix can be omitted where a simple same-line treatment does not fit.
- [Brand-specific composition] → Keep the renderer free of store gates and cover a real Petsies amount-only card, as well as constructor cards, in integration tests.
- [Long messages crowd the cart] → Start them collapsed and expose the complete saved text on demand. Expansion is transient presentation state and resets on remount; do not persist it with gift-card options.

## Migration Plan

No schema, data or settings migration is needed. Release the app's display adapter and the companion theme integration together; their existing CI also includes the unchanged payment submodule. Use the repository's normal coordinated code release and rollback procedures. Rolling back the presentation leaves saved options and scheduling untouched.
