# Spec Delta

## MODIFIED Requirements

### Requirement: Displayed product prices keep a zero campaign price

A product's displayed price SHALL treat a campaign final price of zero as a valid special price, so a product, upgrade or bundle child made free by a campaign is shown as free next to its regular price. A non-zero campaign price SHALL be shown as the special price, also when the product has its own special price. A missing or non-numeric campaign price SHALL keep the catalog price resolution, including a catalog special price of zero. The Gift a Budsie constructor's coverage valuation and its displayed plush/upgrade prices SHALL be an explicit exception: they SHALL use catalog special prices when set, otherwise regular prices, and SHALL exclude campaign prices. This exception SHALL NOT change ordinary product pages or cart-line price resolution.

#### Scenario: Free upgrade in a campaign
- **WHEN** an upgrade with a regular price of 15 and no special price has a campaign final price of 0
- **THEN** its displayed price has a regular price of 15 and a special price of 0

#### Scenario: Free product with its own special price
- **WHEN** a product with a regular price of 359 and a special price of 259 has a campaign final price of 0
- **THEN** its displayed price has a regular price of 359 and a special price of 0

#### Scenario: Non-zero campaign price on top of a special price
- **WHEN** a product with a regular price of 25 and a special price of 20 has a campaign final price of 15
- **THEN** its displayed price has a regular price of 25 and a special price of 15

#### Scenario: Zero catalog special price without a campaign
- **WHEN** a product with a regular price of 36 has a special price of 0 and no campaign price
- **THEN** its displayed price has a regular price of 36 and a special price of 0

#### Scenario: Missing or non-numeric campaign price
- **WHEN** a product has no campaign price, or a non-numeric one
- **THEN** its displayed price is resolved from its catalog prices

#### Scenario: Constructor excludes campaigns without changing product pages
- **WHEN** a plush or upgrade has a campaign price different from its catalog price
- **THEN** the Gift a Budsie constructor shows and values it at the catalog special price when set, otherwise the regular price
- **AND** ordinary product pages and cart lines continue using their existing campaign-aware pricing rules
