# Design

## Context

`GiftCardConstructor.vue` already reports the product view. Both Next controls call `next()`. Buyer edits pass through the `selection` and `personalization` setters or the design picker's input event, while `use-constructor.ts` sets defaults, prefills and estimates directly. On submission it puts the chosen options and any product coverage on `productToAdd`. The cart's `afterAddToCart` hook receives this product as `cartItem` alongside the synchronization result.

## Goals / Non-Goals

**Goals:** Use the buyer's action for page events and the accepted add's own card for ecommerce. Keep the data layer contract in the application, alongside the existing constructor and ecommerce specs.

**Non-Goals:** Changing selection, validation, cart identity, pricing or the saved card format; persisting analytics state across visits; tracking errors, physical cards or other brands' preset policies.

## Decisions

### Use the creation wizard's EventBus pattern

Define typed builder event names and payloads in the application's `gift-card` module. A theme composable instantiated once in page setup emits them through the EventBus facade, like `use-creation-wizard-gtm-events.ts`. Keep one local `started` boolean. Call the same start-once function before a changed choice, on entering Other amount and at the start of `next()` before the existing readiness check. Emit personalize only when advancing to step 2. A new page instance starts fresh; going back within the page keeps the flag.

Add the three data layer names to `GoogleTagManagerEvents.ts`. Only `EventBusListener.ts` translates these events into `trackEvent` calls, using the cart upgrade pattern for literal dotted keys. Start needs only the event name before standard metadata. Always write the dotted personalize upgrades key, including `undefined` for amount gifts: these page events do not clear `ecommerce` or prior page variables. Do not copy the wizard's customer identification fields.

### Compare buyer inputs before applying them

Pass the old and incoming choices to the composable from the page setters. Watching constructor state instead would also observe automatic updates. Compare only the relevant controls:

- Treat `amountChoice` and `plush` as one selection. An empty `amountChoice` activates the product even when `plush` was remembered. Compare preset strings, state IDs and design IDs before mapping them, so distinct choices with the same reported value still count.
- Keep quantity and upgrades numeric and boolean respectively. Report country codes and reduce the state to `unknown` or `selected`. From personalization use only `emailToMe` and `delivery` (`now`, `christmas`, `date`). Handle design input explicitly before writing `designId`; use the incoming design's title or ID. The automatic first design bypasses that handler.
- Have `ConstructorSelection.vue` forward a payload-free event from its existing amount blur handler while retaining `amountTouched`. Ignore `customAmount` edits and leave blur independent of validation and Next.
- On advancement, derive type from the active product, preset or `other` mode, never the number entered. Use the plush upgrade preference only for Budsie and Selfie; a commission has no upgrades. Preserve the preference for a return to a plush.

Construct small, explicit payloads at the source. Never forward the form objects or a generic field diff to EventBus: both can contain private values.

### Extend the existing accepted-add handler

In `EventBusListener.ts`, after the existing server-import and rejection checks, add `custom_fields` for a gift card alongside the existing currency, value and items, as `begin_checkout` does for `express_checkout`. Keep the same `trackEcommerceEvent` call and its `ecommerce: null` reset. A focused mapping helper can build the fields without modifying the item builder used by other events.

Use the hook's `cartItem`, not the live page, a cart scan or the line matched for pricing. It carries the options for this addition even when synchronization merges lines. Reuse `getCartItemGiftCardDetails()` for coverage and recipient-day delivery. Project only the covered product, whether it has upgrades and the virtual delivery kind. Never spread the details or options into tracking.

Without coverage, read the USD amount as `am_giftcard_amount || am_giftcard_amount_custom`, following `core/helpers/price.ts`. This covers both listed amounts and the builder's custom amount field. Compare the numeric value with the presets and omit the upgrades key. Move `[50, 100, 150]` from `use-constructor.ts` into the shared `gift-card` module so the page and classifier use one list.

Match `am_giftcard_image` against `cartItem.gift_card_images_data` only. The added product already carries the picker's design list. Use the matching `title` or, if unavailable, the design ID immediately.

## Risks / Trade-offs

- **Intent differs from the submitted card** → Keep the distinction explicit. A typed 50 and Pick a date for December 25 produce `amount_custom` and `scheduled` in the builder, but `amount_preset` and `christmas` on add. No additional persistence is needed.
- **Repeated blurs count more than once** → Count each blur, including an empty field. Deduplication would require extra state and would hide repeat interactions.
- **Application and theme build together** → Pair the `37468-` application change based on `petsies-theme` with the Budsies `vsf-capybara` change based on `budsies-theme`. The shared application provides the event contracts and presets; other themes need no builder code. The payment submodule is unaffected.
