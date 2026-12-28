# Spec Delta

## ADDED Requirements

### Requirement: Concurrent SSR renders retain exactly their own cache tags

Each SSR request SHALL collect only its own cache tags throughout rendering. With output tagging enabled, the response and its cache entry SHALL carry exactly the tag set that the same request would produce in isolation with the same data.

#### Scenario: Either page starts first
- **WHEN** cache misses for `/buddy-pillows/create/` and `/custom-pajamas/` overlap in one server process, with each page taking the first turn in separate runs
- **THEN** each response's `X-VS-Cache-Tags` and stored tags match its own sequential set, including all applicable product, rush and Storyblok tags

#### Scenario: Another render starts during product loading
- **WHEN** `/custom-pajamas/` starts rendering in the same process after `/buddy-pillows/create/` has recorded its first product tag and before its product data finishes loading, both on cache misses
- **THEN** Pillows retains its early tag and all subsequent tags, and both responses and cache entries match their respective complete sequential tag sets

### Requirement: Story publication invalidates every dependent page variant

After Storyblok publication invalidation completes, the next request for each cached variant using that story SHALL show the published content without a manual purge. Cached pages unrelated to that story SHALL remain cached.

#### Scenario: Pillows Top changes after concurrent renders
- **WHEN** the base Pillows page and distinct query variants using Pillows Top have been cached during overlapping renders with unrelated Pajamas, and publication of an updated Pillows Top triggers its story invalidation
- **THEN** every affected Pillows entry is evicted and the first subsequent request for each shows the updated block
- **AND** the next Pajamas request hits its existing cache entry
