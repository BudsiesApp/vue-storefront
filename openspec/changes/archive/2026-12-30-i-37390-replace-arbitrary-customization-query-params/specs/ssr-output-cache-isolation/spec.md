# SSR output cache isolation

## ADDED Requirements

### Requirement: Storyblok previews bypass the shared output cache

A request with at least one query name starting with the configured Storyblok preview prefix (default `_storyblok`) SHALL bypass both output-cache lookup and storage. SSR SHALL receive the preview query, including the parameters used to resolve drafts and unpublished stories, outside the shared page query allowlist. Existing credential isolation SHALL still apply.

#### Scenario: Render an unpublished story without reading or populating shared cache
- **WHEN** a Storyblok preview URL is requested, including a request distinguished only by a prefixed query name, and a public cache entry already exists for the path
- **THEN** the renderer receives the Storyblok parameters and can resolve and render the unpublished story
- **AND** the request performs no page-cache read or write, so an ordinary request cannot reuse the preview response

### Requirement: Preview redirects remain request-local

Redirects during preview rendering SHALL be resolved from the preview URL with protected credential pairs excluded and SHALL never be cached. When sending the Location, the server SHALL append only the request's excluded credential pairs under the existing rules for original encoding, destination-key precedence and fragment placement.

#### Scenario: An SSR preview redirect uses the preview query
- **WHEN** a preview request carries an encoded protected credential pair and its SSR redirect inherits the preview query
- **THEN** the Location includes the inherited preview query and the current request's encoded credential pair, subject to destination-key precedence
- **AND** the request does not read or store any cache entry

## MODIFIED Requirements

### Requirement: Redirects forward the current request's stripped parameters

Except for previews, SSR SHALL resolve router and application redirects from the cache key's clean URL even with caching disabled. Only that clean Location SHALL be cached. Fresh and cached redirects SHALL append the current request's stripped pairs in original encoding after destination pairs and before fragments, skipping destination keys. Redirects SHALL emit literal commas in `customization` and `filters`. Error redirects SHALL keep their existing behavior.

#### Scenario: Each visitor receives their own stripped values on redirects
- **WHEN** two visitors with different stripped values request a redirect, in both orders, for each of forwarding, inherited and explicit query policies, with cold and prewarmed cache states
- **THEN** each Location contains the route's query resolved from the clean URL followed only by that request's stripped values, with the existing redirect status
- **AND** one cached entry serves every request and contains neither visitor's values

#### Scenario: Sign-in uses the shared redirect policy
- **WHEN** a protected route redirects to sign-in with output caching enabled or disabled
- **THEN** the same forwarding rules apply without a sign-in exception, retaining repeated visitor pairs except where the destination already supplies their key

#### Scenario: Query-free and parameterized requests share one redirect entry
- **WHEN** a query-free request and a parameterized request follow the same redirect in each order and are repeated
- **THEN** the query-free request receives the cached Location unchanged and the parameterized request receives it with its own stripped values appended
- **AND** the redirect is rendered once

#### Scenario: Query-free redirects remain cacheable
- **WHEN** a redirect receives repeated requests without stripped parameters
- **THEN** the first request populates the cache and the next request uses the cached status and Location

#### Scenario: Router redirects resolve once from the clean URL
- **WHEN** a route whose redirect omits an explicit query receives a URL containing significant and stripped query parameters
- **THEN** a single navigation of the clean URL detects the redirect without loading page data
- **AND** the Location contains the inherited significant query followed by the current request's stripped values

#### Scenario: Trailing-slash redirect preserves unrelated encoding
- **WHEN** a request without a trailing slash carries `?filters=color.12%2Csize.34&ref=a%2Cb&ref=c%2Bd`
- **THEN** the ordinary pre-render 301 adds a slash and otherwise preserves the raw query except for list separators, emitting `?filters=color.12,size.34&ref=a%2Cb&ref=c%2Bd`
- **AND** the same comma rule applies to `customization` on a product link

### Requirement: Cache dimensions and key normalization remain compatible

After legacy redirects, ordinary SSR and its cache key SHALL use the same clean URL, keeping only the exact decoded names `page`, `customization`, `sort` and `filters` in order. This list SHALL be fixed in code independently of Magento data. Store code and encoded A/B group SHALL separate entries; country cookies SHALL NOT. Cache lifetime and page-tag invalidation SHALL remain unchanged.

#### Scenario: Store and A/B dimensions compose with country
- **WHEN** synthetic requests vary store code, A/B group and country cookie in both orders and repeat to reach hits
- **THEN** normal responses and redirects remain separated by store and A/B group while country-only differences reuse the same safe response

#### Scenario: A crafted A/B value cannot address a country variant
- **WHEN** a visitor sends an A/B value containing separators or resembling a former country suffix after another group warmed a response
- **THEN** that request neither reads nor overwrites the other group's entry

#### Scenario: Page-key behavior is preserved
- **WHEN** requests for the same otherwise cacheable page vary only tracking, unknown or mixed-case parameters outside the allowlist and trigger neither legacy conversion nor preview
- **THEN** they share a page key and clean URL, and stripped pairs remain available in their original encoding
- **AND** differing `page`, `customization`, `sort` or `filters` values distinguish entries and reach SSR in their original order

#### Scenario: A filtered category is shared only with the same query
- **WHEN** two visitors request `?filters=color.12,size.34&sort=final_price:desc&page=2` on the same category with different tracking parameters
- **THEN** they share one cached page with the requested results and neither tracking value in its HTML or serialized state
- **AND** changing only the sort or only the filters selects a different entry
- **AND** with output caching off the renderer still receives the same four-name query policy

#### Scenario: Safe shared Holiday responses respect invalidation and lifetime
- **WHEN** a shared Holiday response expires or an authorized request invalidates its page tag or wildcard tags with tagging enabled
- **THEN** the next request renders a fresh neutral response and subsequent requests reuse it without country variants

### Requirement: Holiday location and client query behavior remain compatible

After browser readiness, Holiday location SHALL use persisted shipping country, then detected cookie, then US, with manual changes retained. If saved data is unreadable, it SHALL resolve via detected cookie/US rather than stay loading, preserving valid selections. SSR SHALL NOT choose a visitor location or use country cache selection. Coupon, artwork, attribution and customization query flows SHALL remain intact, with the browser's current URL available after hydration.

#### Scenario: Shared country rule agrees with Holiday location
- **WHEN** browser shipping-data loading completes with US, lowercase or padded US, FR, empty or missing country values
- **THEN** nonblank persisted shipping country takes precedence over the cookie, US variants select domestic, other nonblank countries select international, and blank or missing sources ultimately select US
- **AND** manual overrides remain intact

#### Scenario: Current browser query remains usable after neutral hydration
- **WHEN** a visitor opens a cached page with synthetic artwork, coupon, attribution and `customization` query values
- **THEN** browser query consumers receive that visitor's supported values after hydration, and only allowed query values can affect shared HTML or cached redirects

#### Scenario: Storage failure resolves only in this browser
- **WHEN** a browser hydrates shared neutral HTML but cannot read saved customer data
- **THEN** it resolves Holiday content from its detected country or US fallback, preserves valid current selections and allows manual location change
- **AND** that browser-only fallback does not alter shared HTML, cached redirects or cache dimensions

### Requirement: AppLovin tracking keys participate in existing output-cache isolation

The storefront SHALL treat the documented lowercase `aleid` and `alart` query names as attribution-only under the shared SSR query allowlist, retaining their request-specific browser and redirect behavior.

#### Scenario: Different AppLovin clicks share visitor-independent HTML
- **WHEN** two requests differ only in lowercase `aleid`/`alart` values for the same otherwise cacheable page, including a query-free request, cold access and repeated cache hits
- **THEN** they MUST share the same clean page key/render URL, and shared HTML and serialized initial route/state MUST contain neither request's stripped click values
- **AND** allowlisted query parameters, store code, and existing configured cache dimensions MUST continue distinguishing output

#### Scenario: Redirects carry only the current request's click values
- **WHEN** an SSR redirect covered by the existing output-cache pipeline is rendered or served from cache for a request containing lowercase AppLovin query pairs
- **THEN** the Location MUST append only that request's stripped AppLovin pairs in their existing original encoding, after the redirect's own query and before any fragment, without replacing keys already supplied by the destination
- **AND** the cached redirect MUST remain clean and contain neither visitor's click values, including when query-free and parameterized requests arrive in either order

#### Scenario: Browser acquisition still sees the visitor's current identifiers
- **WHEN** the browser initializes after a clean cached response or follows a redirect carrying that request's AppLovin values
- **THEN** its initial raw-query capture MUST receive that visitor's supported values from the current browser URL rather than another visitor's values or a server-synthesized attribution object

#### Scenario: Other query policies remain unchanged
- **WHEN** an ordinary request carries AppLovin identifiers alongside allowed and other excluded keys
- **THEN** only `page`, `customization`, `sort` and `filters` can distinguish shared output by query, and redirect destination precedence and error redirect behavior are preserved

### Requirement: Documented Maestra click tracking uses existing shared-output isolation

The storefront SHALL exclude `m-message-click-id` from shared SSR under the query allowlist. Shared keys, HTML/state and cache entries SHALL exclude its visitor value while retaining allowlisted queries, store/A-B dimensions and the current browser's own acquisition context.

#### Scenario: Two visitors and query-free requests share clean output
- **WHEN** two synthetic visitors with different documented click values and a query-free request access an otherwise cacheable page in both arrival orders, cold and repeatedly to a hit
- **THEN** clean keys/render URLs and shared markup/full serialized state/cache entries MUST contain neither visitor's click value in encoded or decoded form
- **AND** requests differing only in this tracking value MUST reuse the clean entry, while allowed query/store/A-B dimensions continue separating output

#### Scenario: Disabled output caching still renders clean context
- **WHEN** an ordinary request containing the documented click key renders with output caching disabled
- **THEN** rendered HTML and current and previous route state MUST still use the clean URL without that tracking value

#### Scenario: Only the documented key extends exact-name SSR policy
- **WHEN** a request contains `m-message-click-id`, a case variant, `m-message-key-id` or an inferred alias
- **THEN** none varies the shared cache key or enters clean SSR rendering under the allowlist, and this policy adds no new attribution key or alias

### Requirement: Maestra redirects retain only the current request's encoded tracking pairs

Fresh and cached SSR redirects SHALL append only the current request's stripped Maestra click pairs in original encoding, after destination query and before fragments, without overriding destination keys. Cached redirects SHALL remain clean. Browser hydration/capture SHALL retain the current browser URL; the pre-render trailing-slash redirect SHALL retain the original click pairs, and error redirect behavior SHALL remain unchanged.

#### Scenario: Redirects preserve per-request ownership in both orders
- **WHEN** two visitors and a query-free request follow the same redirect query-free-first or parameterized-first, cold and on hits
- **THEN** each Location MUST contain only its own encoded click pairs, and the shared cached redirect/headers/body MUST contain neither visitor's stripped values

#### Scenario: Repeated values and destination precedence remain compatible
- **WHEN** the request has repeated or encoded click pairs and the destination has its own query key or fragment
- **THEN** existing destination-key precedence, original pair encoding/order, fragment placement and redirect status MUST remain unchanged

#### Scenario: Client acquisition receives its own marker after shared output
- **WHEN** a browser initializes after clean fresh/cached HTML or follows a redirect carrying that request's click marker
- **THEN** initial client capture MUST receive its own supported value from its current route, not a cached visitor value or server-generated attribution

### Requirement: Evidenced credential names are isolated from shared SSR representations

The storefront SHALL exclude `password` and `direct-crm-ticket` query pairs from SSR render URLs, page-cache keys and shared HTML/state/cache values, with output caching enabled or disabled, including when a preview bypasses the allowlist. Matching for credential handling SHALL decode URL names once and ignore ASCII case and hyphen/underscore separators for these protected names only.

#### Scenario: Two credential-bearing visitors share clean output
- **WHEN** two synthetic visitors and a credential-free request access the same otherwise cacheable page in both arrival orders, cold and repeatedly to a hit
- **THEN** clean rendering and shared cache keys/values MUST contain neither visitor's protected values in raw or encoded form
- **AND** allowed query, store and configured A/B dimensions MUST continue separating output

#### Scenario: Equivalent names and repetitions do not fragment or leak
- **WHEN** requests contain mixed-case, hyphen/underscore-equivalent, percent-encoded, repeated or empty protected query pairs
- **THEN** every protected pair MUST be isolated from SSR rendering and shared storage

#### Scenario: Output caching is disabled
- **WHEN** a request carrying protected fields renders without output caching
- **THEN** SSR markup and serialized current/previous route state MUST still exclude protected values
