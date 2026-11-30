# Design

## Context

See [proposal.md](proposal.md) for motivation and [the capability delta](specs/production-time-option-presentation/spec.md) for behavior.

The app and its `src/themes/petsies-capybara` submodule both contain the earlier Holiday presentation and destination-aware alteration work. Local history includes app `063a78425` (destination filtering), and the current helper accepts `isDomestic`; both theme alteration loaders already supply the owning order's classification. No missing prerequisite source change or additional repository is needed.

Current implementation boundaries:

- `src/modules/budsies/store/actions.ts` loads existing Rush responses through TaskQueue, parses them with the add-on guard/factory and stores complete per-product arrays. The getter does not collapse rows. `RushAddon` preserves destination metadata but has no per-row Holiday flag.
- `src/modules/customization-system/helpers/update-product-production-time-customization-data.ts` prepares one real upgrade value per SKU plus the existing Standard bookkeeping value. Holiday mode currently removes every zero-slot row before retaining the union of SKUs. The non-Holiday path, used by alteration bundles, picks the last row per SKU and changes the option name while retaining its description.
- Theme `components/customization-system/widgets/production-time-timeline-widget.vue` currently collapses matching rows into card data by option-value ID. It cannot render two different cards sharing a value. Its readiness-aware selection watcher checks visibility, not sold-out availability.
- Theme `production-time-option-card.vue` already supports both presentations and sold-out styling, but Holiday count wording currently wins over “Sold out”. Its `ProductionTimeOptionCardData` already supports a per-card `isHolidayPeriod`.
- Alteration forms use `cards-list-widget.vue`, not the timeline. It renders option name, price and description, with no dynamic Rush slot count. Existing slot counts do not affect alteration eligibility. Keep this rendering unchanged.

The canonical spec's blanket Holiday wording, zero-slot removal and hiding rules need explicit post-cutoff exceptions. Its alteration slot-count-display wording is inaccurate for the current rendering; the delta corrects it without adding UI.

## Goals / Non-Goals

**Goals:** Keep option identity and purchasing data separate from display-card identity; reuse existing location readiness, pricing and card presentation; prefer regular rows at the preparation boundary where one row per SKU is required.

**Non-Goals:** No synthetic Holiday option values, new persistent state, separate cutoff engine, timers, API requests, dependencies, endpoint changes or new cart/restoration formats. No alteration widget switch, count rendering/enforcement, destination-toggle changes or eligibility redesign. No new badge or diagonal strike-through design; retain the existing responsive timeline, location line and refund footnote.

## Decisions

### 1. Preserve the optional flag at the API boundary

Add `is_holiday_offer?: boolean | null` to `rush-addon-api-response.interface.ts` and allow `slots_left?: number | null` at that external boundary. Append `isHolidayOffer?: boolean` to the `RushAddon` constructor so existing positional calls remain compatible. Normalize null in either optional API field to undefined in the factory; preserve false and numeric zero exactly, and keep absence undefined. The internal model remains non-nullable, so existing helper and rendering consumers can rely on one missing-value representation. Holiday presentation uses `isHolidayPeriod && addon.isHolidayOffer !== false`; no truthiness conversion or date inference is needed.

Correct `is-rush-addon-api-response.typeguard.ts` to validate the actual `slots_left` field and optional `is_holiday_offer`. Treat absent, undefined or null values in either optional field as missing, accepting the row; reject only supplied, non-null values with the wrong type (number for slots, boolean for the flag). The existing array parser throws on the first rejected row, so serializer nulls must not become a new catalog-wide loading failure. Verify guard-to-factory cases as well as individual guard checks, so null capacity becomes undefined before Holiday preparation rather than being accidentally removed by its numeric eligibility check. This is validation and normalization at the existing external intake boundary, not a new downstream guard system. Keep unrelated validation behavior unchanged.

Alternatives: derive cutoff state from dates, labels or missing Holiday Rush. These duplicate Magento policy or cannot distinguish the agreed mixed response. Defaulting missing flags to false would break storefront-first deployment.

Cost: rung 4, a small extension of existing rung-2 parsing/preparation/rendering. Configuration alone cannot distinguish rows or render two cards for one value. No higher-cost subsystem or dependency work is necessary.

### 2. Keep customization values as a SKU union; prefer regular rows when collapsing

In Holiday preparation, exclude only Holiday-kind rows (`isHolidayOffer !== false`) with zero slots. Keep regular rows even at zero slots, so the actual Rush value survives when both Rush cards are sold out. Retain current Standard bookkeeping and preserve every existing upgrade ID, SKU, price, description and bundle linkage. This filter determines the value union across locations, not which display cards survive; the widget still reads the complete getter rows.

In the non-Holiday helper path, retain existing destination filtering before SKU collapse. A regular row wins over a Holiday-kind row for the same SKU in either array order. Otherwise preserve the existing same-kind/untagged behavior. This fixes alteration labels without altering either loader, mutating shared getter rows, adding counts to descriptions, enforcing slots or changing purchased-option filtering. An otherwise-eligible regular Rush remains offered at zero slots. Ordinary untagged data stays unchanged.

Alternative: collapse first and repair labels in each alteration loader. That loses row identity too early and duplicates policy. Filtering the shared Vuex data would also damage the timeline's display-only card and other destinations.

### 3. Project row-based Holiday cards without changing option values

Extract the changed reusable projection/ordering/availability logic into a focused theme composable, such as `helpers/use-production-time-cards.ts`, with a narrow card-entry type under `components/customization-system/types/`. Keep the widget responsible for input bindings, existing location/restoration readiness and emitting existing values. Avoid growing its already large setup block or introducing a general-purpose card framework.

Each card entry holds a stable display key, matching real option value, existing `ProductionTimeOptionCardData`, and whether this is a selectable-kind card. For Holiday mode:

1. Select rows matching the ready location using the existing `isDomestic` classification.
2. Detect post-cutoff from those rows only: at least one has `isHolidayOffer === false`.
3. Hide zero-slot Holiday-kind rows unless that location is post-cutoff. Keep regular zero-slot rows visible.
4. Match empty SKU to the existing Standard value and other SKUs to their actual values. Reuse the price dictionary keyed by value ID; two Rush rows therefore use the same actual price without sharing display identity.
5. Give Holiday and regular rows sharing a SKU distinct stable keys, for example location + SKU/Standard + presentation kind. Do not key by option-value ID or collapse the rows through a last-wins add-on map.

Keep the non-Holiday timeline's existing one-card-per-value projection and presentation; absence of the new field must not change it. The new row-card path is scoped to Holiday mode. Do not introduce placeholder data into `values` or any store.

Sort cards by descending turnaround as today; when turnaround ties, Holiday-kind comes before regular-kind, then retain deterministic existing order fallbacks. This yields Standard, Holiday Rush sold out, Rush for the agreed response regardless of row order. Use card count rather than value count for existing single-card/timeline layout classes.

Alternative: add a synthetic option value to represent Holiday Rush. Rejected because fake identity would spread into pricing, defaults, cart and saved-state handling for a display-only need.

### 4. Choose presentation per card and reuse existing sold-out styling

Pass the existing card props unchanged, setting each card's `isHolidayPeriod` from the row flag and widget mode. For a regular row inside Holiday mode, use `addon.text` for its name, not the shared value's potentially Holiday-specific name. Existing duration rounding, ship-date calculation, price formatting, icon choice and regular availability strings supply the rest. Holiday-kind cards retain the API name and Christmas promise.

In `slotsLeftTitle`, test zero slots before Holiday-spots wording. Missing capacity continues to map to Infinity and “Always Available”. The post-cutoff Holiday placeholder uses the existing disabled card, muted icon and `-sold-out` availability styling, with no new badge style or copy. Preserve the widget's disabled opacity even if the display-only branch has no adjacent input; the current opacity selector depends on `input:disabled + ._card` and must also cover the display-only rendering.

Render the display-only Holiday card with no selection input and no focusable selection wrapper. It is always unselected and has no handler that emits its shared option value. Ordinary cards retain their existing input/radio group semantics. This prevents v-model from checking both Rush cards when regular Rush is selected. Do not give the placeholder a real radio value, even on a disabled radio.

Alternative: use another disabled radio with the real Rush ID. Rejected because native/v-model checked state would still alias the purchasable card. No-input display is simpler than introducing a synthetic disabled input value.

### 5. Derive availability, fastest badge and reconciliation from the card list

Derive per-card purchasability once from display-only status and slots. Use it for input disabling, fastest-card candidates and Holiday selection validity. The badge uses the display key, not value ID, so two cards sharing a value cannot both receive it. Global widget disablement still disables all selection controls and suppresses the badge; temporary global disablement must not invalidate an otherwise-valid stored choice.

In Holiday mode, after existing location/restoration readiness and only with a nonempty resolved card list, retain a selected value if any non-placeholder, non-sold-out card matches it. Otherwise emit the existing Standard value. Preserve the current loading guards and valid saved-selection protection; do not modify draft storage or persistence. A saved Holiday Rush and a saved regular Rush are intentionally indistinguishable: both restore to the available regular card after cutoff, or Standard when regular Rush is sold out.

Keep this reconciliation scoped to Holiday mode. Outside Holiday mode, retain existing valid-and-visible restored values, including a restored sold-out Rush that remains selected with a disabled card; no new slot-based fallback to Standard is introduced there.

Alternative: keep visibility-only reconciliation. It preserves a zero-slot Rush selection after a destination switch or draft restore, contrary to the required fallback. No new watcher or persistent reconciliation state is needed.

## Risks / Trade-offs

- [Frontend may precede Magento #37330] → Optional metadata and missing-as-Holiday semantics retain the existing contract until regular rows arrive. Backend mode-off responses remain old presentation, apart from the explicit sold-out hiding/reconciliation fixes.
- [Location rows and shared option values are not one-to-one] → Keep display identity local to the card projection and validate selection against selectable cards, not arbitrary matching rows. The API contract supplies at most one Holiday and one regular Rush row per location/SKU; no duplicate-repair subsystem is added.
- [A real API response can omit regular capacity] → Reuse existing infinite-capacity semantics, as the agreed API contract requires. Zero remains distinct from missing.
- [An API serializer emits null instead of omitting optional metadata] → Accept it in the guard and normalize it to undefined once in the factory. Preserve explicit false and zero; do not add a downstream null-handling subsystem or a load-wide fallback.
- [Open pages outlive a cutoff] → Accepted existing refresh behavior; no polling, live cutoff computation or new server rejection is added.
- [The client sketch differs from existing regular copy and sold-out style] → Use current “{weeks} Week {optionName}”, “Ships {date}”, regular slots text and “Sold out”. No “Estimated N Weeks”, new “Delivery” suffix, struck-through artwork or “Sold out!” badge.
- [Old spec text claims alteration counts are displayed] → Correct the affected requirement and scenarios in this delta; keep `cards-list-widget.vue` unchanged, with no new slot display or enforcement.

## Migration Plan

No database, saved-state or catalog migration is required. The coordinated app/theme changes consume the existing endpoints; no Vue Storefront API deployment is needed. The app and theme must be released as a compatible pair through the normal release process. Frontend may ship before #37330 because absent flags retain Holiday interpretation; the new post-cutoff behavior activates only when Magento exports the agreed rows. Local fixtures can exercise that contract before the backend release.

Rollback is the ordinary coordinated app/theme rollback. It restores the old display and loses the post-cutoff regular-Rush experience; it does not require rewriting saved values because no new IDs were introduced. No deployment or production data changes are part of implementation.
