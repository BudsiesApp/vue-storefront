# Proposal

## Why

The gift card page automatically selects Forevers 10″ on Petsies and a Budsie on Budsies. Once shipping and tax are available, a mobile buyer can tap the fixed Next button and reach personalization without ever seeing the amount choices.

## What Changes

- Start a new Petsies or Budsies gift card with no amount or product selected. Keep the card preview and show an unknown value until the buyer makes a valid choice.
- Keep the regular and fixed mobile Next buttons enabled even when the buyer cannot advance. If the current choice has no valid value, stay on step 1 and scroll to the amount choices, or to the custom field for invalid Other amount entries.
- Open personalization with the current preset, valid custom amount or calculated product value. Keep the buyer's choices when they return to step 1.
- Keep the Petsies memorial question optional. Answering it alone leaves the value unknown. Back and Edit preserve the answer.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-constructor`: Require an explicit gift choice on Petsies and Budsies and define where Next takes the buyer when the value is missing.

## Impact

The storefront app owns the constructor specification. In `vsf-capybara`, implement the page, selection controls and page tests on the primary `petsies-theme` and retain the Budsies adaptation on `budsies-theme`. Verify both storefronts before releasing them together. Available gifts, amount limits, pricing, shipping, taxes, upgrades, API contracts and other storefronts stay unchanged.
