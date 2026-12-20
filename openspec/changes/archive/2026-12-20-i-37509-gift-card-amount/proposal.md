# Proposal

## Why

The Budsies gift card page selects a Budsie automatically. Once its price, shipping and tax are available, a mobile buyer can tap the fixed Next button and reach personalization without ever seeing the amount choices.

## What Changes

- Start a new Budsies gift card with no amount or product selected. Keep the card preview and show an unknown value until the buyer makes a valid choice.
- Keep the regular and fixed mobile Next buttons enabled even when the buyer cannot advance. If the current choice has no valid value, stay on step 1 and scroll to the amount choices, or to the custom field for invalid Other amount entries.
- Open personalization with the current preset, valid custom amount or calculated product value. Keep the buyer's choices when they return to step 1.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: Replace the default Budsie with an empty initial selection and define where Next takes the buyer on Budsies.

## Impact

The storefront app owns the constructor specification. The Budsies `vsf-capybara` theme owns the page, selection controls, calculations that consume rates, and page tests. Available gifts, amount limits, pricing, shipping, taxes, upgrades, API contracts and other storefronts stay unchanged.
