# route-lookup-failure-propagation Specification

## Purpose

Keep unsuccessful backend route lookups distinct from successful missing-record responses so customers see the existing error page rather than a false page-not-found result.

## Requirements

### Requirement: Route lookup failures remain failures

Failed URL-mapping, Storyblok story/existence and url-rewrite requests SHALL reject route resolution in both SSR and browser navigation. A lookup failure MUST NOT become a successful missing record, continue the missing-route fallback chain or register a page-not-found mapping. The existing error route SHALL handle failed resolution without new page design or copy.

#### Scenario: URL-mapping request fails
- **WHEN** URL mapping receives a non-success HTTP response, a transport failure or an unreadable JSON response
- **THEN** route resolution rejects and the storefront uses the existing error page instead of page-not-found

#### Scenario: Storyblok returns an error envelope
- **WHEN** a story or existence lookup returns an API error code or its request fails
- **THEN** route resolution rejects rather than treating the route as missing, even when the request transport resolves with an error envelope

#### Scenario: URL-rewrite lookup fails
- **WHEN** a url-rewrite lookup returns an API code other than 200 or 404, or fails in transport
- **THEN** route resolution rejects and the existing error page is shown

### Requirement: Successful route misses keep existing fallback behavior

A successful null URL mapping, a successful absent-story response, a successful false story-existence response and a url-rewrite 404 SHALL retain their existing no-match meaning. A route absent from every successful lookup SHALL still reach page-not-found. Successful mappings and redirects SHALL remain unchanged.

#### Scenario: Route is genuinely missing
- **WHEN** all enabled lookups complete successfully with their existing no-match responses
- **THEN** the storefront shows page-not-found rather than the error page

#### Scenario: Failed route can resolve on a later request
- **WHEN** a failed lookup is retried after the backend recovers
- **THEN** no missing-route or failed-story entry from the failure prevents successful resolution

### Requirement: Required product data failures complete browser navigation

When required product data fails during active in-site navigation, the storefront SHALL display the existing error page and finish the progress bar. A superseded request MUST NOT redirect the customer. Successful product misses and parent redirects SHALL retain their current behavior.

#### Scenario: Standard product or Waggables gift card request fails
- **WHEN** a customer opens a product or Waggables gift card page from another page and the required load rejects
- **THEN** the error page appears and navigation finishes with the progress bar stopped

#### Scenario: Another destination has taken over
- **WHEN** the original request fails after a later navigation has started or finished
- **THEN** the later navigation continues or remains displayed without an error redirect from the first request

#### Scenario: The second address is still resolving
- **WHEN** a customer clicks an unvisited address and the earlier product load rejects while the new address is being mapped
- **THEN** the second address completes its own resolution without an intervening error redirect

#### Scenario: Customer clicks the current page again
- **WHEN** the customer selects the current page while another product is pending and that product load subsequently fails
- **THEN** the customer stays on the current page without a redirect from the abandoned attempt

#### Scenario: Successful resolution has an alternate destination
- **WHEN** a successful lookup establishes a missing product, a parent redirect or the need for the legacy Waggables gift card lookup
- **THEN** the existing missing-product, parent or legacy product flow runs
