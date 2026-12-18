# Spec Delta

## Purpose

Measure where buyers stop in the Gift a Budsie builder and which options they choose before adding a card, without collecting personal input.

## ADDED Requirements

### Requirement: First interaction per builder visit

On `/giftcards/` the storefront SHALL send `gift_card_builder_start` once per interacting page visit, on the first actual option change (including opening Other amount) or first Next click, whichever comes first. It SHALL precede any other builder event for that action and have no event-specific fields. Defaults and automatic updates SHALL NOT emit builder events.

#### Scenario: Passive visit
- **WHEN** the buyer opens the page and lets the first design, sender prefill, detected time zone, estimates and preview load
- **THEN** the existing `view_item` is reported as usual and there are no builder events

#### Scenario: First change and a new visit
- **WHEN** the buyer reselects the default product, changes quantity twice and later returns to step 1 from step 2
- **THEN** the reselection is silent and one start precedes the first quantity choice, with no second start on that visit
- **AND** the first interaction on a fresh page visit sends a new start

#### Scenario: Blocked first Next
- **WHEN** the buyer first clicks Next while estimates are still unavailable and cannot advance
- **THEN** only start is reported, without a blocked-action or error event
- **AND** another blocked click emits nothing

### Requirement: Buyer choices

The storefront SHALL send one `gift_card_builder_choice` for each changed option below, with the literal top-level keys `gift_card_builder_choice.field` and `gift_card_builder_choice.value`. It SHALL compare actual selections before reducing them to the reported values. Reselecting the active option SHALL send nothing. Other amount follows the blur rule below.

| `field` | `value` |
| --- | --- |
| `product` | `budsie`, `selfie` or `commission` |
| `quantity` | Integer 1 through 5 |
| `upgrades` | Boolean `true` or `false` |
| `amount` | `preset` for a preset selection or `custom` on Other amount blur |
| `country` | Selected country code, e.g. `CA` |
| `state` | `selected` for any US state or `unknown` for “I don't know” |
| `design` | Selected design title, or its ID if the title is unavailable |
| `delivery` | `immediate` for Right after checkout, `christmas` for Christmas morning or `scheduled` for Pick a date |
| `email_to` | `buyer` when “Email it to me instead” is on, `recipient` when off |

#### Scenario: Presets and remembered product
- **WHEN** the buyer starts with Budsie, selects $50, selects $100 twice and selects Budsie again
- **THEN** the choices in order are `amount: preset`, `amount: preset` and `product: budsie`
- **AND** restoring the remembered product settings generates no additional choices

#### Scenario: Refining the estimate
- **WHEN** the buyer selects one US state, another state, “I don't know” and then Canada
- **THEN** the choices are `state: selected`, `state: selected`, `state: unknown` and `country: CA`
- **AND** search text and recalculated estimates generate no choices

#### Scenario: Personalization controls
- **WHEN** the buyer chooses a different design, toggles email to the buyer on and off, selects Pick a date and picks December 25
- **THEN** the choices report the new design, `email_to: buyer`, `email_to: recipient` and `delivery: scheduled` in order
- **AND** the date itself emits no choice

### Requirement: Custom amount on blur

The storefront SHALL send `gift_card_builder_choice` with `amount: custom` on blur of the Other amount input, including empty or invalid input. Opening it, typing and the Next handler itself SHALL NOT report an amount choice.

#### Scenario: First interaction opens Other amount
- **WHEN** the buyer opens Other amount first, types several digits and clicks Next, causing the input to lose focus
- **THEN** opening sends only start, typing is silent and blur sends one custom choice without the number
- **AND** Next does not duplicate that choice

#### Scenario: Repeated blur with invalid input
- **WHEN** the buyer leaves the input empty, then refocuses it and leaves an invalid value
- **THEN** each blur reports `amount: custom` without reporting a validation error

### Requirement: Entry to personalization

The storefront SHALL send one `gift_card_builder_personalize` on every actual transition to step 2 from either Next control, never on a blocked attempt. The literal top-level key `gift_card_builder_personalize.type` SHALL report `budsie`, `selfie`, `commission`, `amount_preset` or `amount_custom` according to the active selection. `gift_card_builder_personalize.upgrades` SHALL be the current boolean for a plush, `false` for a commission and explicitly `undefined` for either amount type to clear earlier values.

#### Scenario: Proceed with defaults
- **WHEN** the first action is a successful Next with the default Budsie
- **THEN** start is followed by personalize with `type: budsie` and `upgrades: false`, without a choice

#### Scenario: Revise the gift between advances
- **WHEN** the buyer advances with an upgraded Selfie, then goes back and advances again for each of a commission, a $50 preset and a typed 50
- **THEN** the four personalize events report `selfie` with `true`, `commission` with `false`, `amount_preset` with `undefined` and `amount_custom` with `undefined`
- **AND** both amount events contain the upgrades key even though its value is `undefined`

### Requirement: Builder tracking excludes personal input and errors

Builder events SHALL include only the specified event-specific fields alongside standard tracking metadata. They SHALL NOT contain recipient or sender names, email addresses, messages, typed amounts, actual state identifiers or names, delivery dates or time zones. The storefront SHALL NOT report validation, availability, rates, expired delivery or cart errors through builder tracking.

#### Scenario: Editing personal information and submitting
- **WHEN** the buyer edits names, email addresses, message, date or time zone and submission fails
- **THEN** neither those edits, the resulting preview updates nor the failure produce a builder event
- **AND** subsequent builder events contain none of those inputs
