# Spec Delta

## ADDED Requirements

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
