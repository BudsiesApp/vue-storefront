# Traffic attribution capture

## ADDED Requirements

### Requirement: Customization selections are sensitive in default attribution capture

The shipped and fallback sensitive-query lists SHALL exclude `customization` from freshly captured route `query_params`, using the same filtering policy as `product_design`. Allowed attribution context and the browser URL SHALL be retained.

#### Scenario: A customization link also carries campaign tracking
- **WHEN** the browser lands on a page with repeated `customization` pairs and an allowed UTM parameter under shipped or fallback settings
- **THEN** the captured route query contains the UTM and excludes the customization selections
- **AND** the browser URL still carries the customization pairs for the form
