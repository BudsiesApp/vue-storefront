# Customization URL query

## Purpose

Carry selected product designs in a stable storefront URL format so shared links pre-select the same values and published legacy links remain usable.

## ADDED Requirements

### Requirement: Customization selections use repeated pairs

The storefront SHALL represent each selected value for a URL-enabled option as `customization=<option_sku>.<value_sku>`. A multi-select option SHALL use a separate pair for each selected value. The first dot SHALL separate the option SKU from the value SKU. The form SHALL pre-select matching available values during SSR and in-app navigation, matching the option SKU exactly and the value SKU without regard to letter case. Malformed pairs and unavailable selections SHALL be ignored.

#### Scenario: Open a shared link to a configured product
- **WHEN** a product page is opened with `?customization=front_design.paw&customization=back_design.heart`, both values are available, and one supplied value SKU differs from its stored SKU in letter case only
- **THEN** the matching front and back designs are already selected in the server-rendered page

#### Scenario: Open a link with multiple selections for one option
- **WHEN** an in-app navigation supplies `?customization=bad-pair&customization=style.first&customization=style.second` for a multi-select option with both values available
- **THEN** the malformed pair has no effect and the form selects both values for `style`

### Requirement: Form updates write only current customization selections

When writing selections to the URL, the form SHALL rebuild `customization` from currently selected values for URL-enabled options on that product, in customization order and using the catalog's SKUs. It SHALL remove stale pairs, including those for options the page does not have, and remove all recognized old customization parameters while preserving unrelated query parameters.

#### Scenario: Change a selection on a mixed URL
- **WHEN** the current URL contains a stale customization pair for an absent option, a recognized old customization parameter and an unrelated campaign parameter, and the customer changes a selection
- **THEN** the updated URL contains only the product's current customization pairs, one per selected value, and retains the unrelated campaign parameter

### Requirement: Known old customization links remain usable

The recognized legacy query parameter names SHALL be `product_design`, `background_design`, `background_style`, `back_design`, `front_design`, and `keychain_style`. A full page request with any recognized name SHALL receive an HTTP 301 to the same storefront path in the new format, adding the trailing slash where needed, before using shared output caching. Repeated legacy values SHALL convert to repeated new pairs and unrelated request pairs SHALL be retained. In-app navigation SHALL still read recognized legacy values for options with no well-formed new pair. Both paths SHALL give a well-formed new pair precedence for its option and apply the same value-SKU matching rules.

#### Scenario: Full page load converts a legacy URL before cache lookup
- **WHEN** the browser requests `/photo-pillows/create?front_design=PAW&utm_source=example` and `paw` is an available front design
- **THEN** the server sends a 301 with Location path `/photo-pillows/create/` and query pairs `customization=front_design.PAW` and `utm_source=example`; the order of those two pairs in the Location is not significant
- **AND** opening that Location pre-selects the front design in the server-rendered page

#### Scenario: Mixed links give precedence to new pairs per option
- **WHEN** a full page request or in-app navigation contains `customization=front_design.paw`, `front_design=star` and `back_design=heart`
- **THEN** the page pre-selects `paw` in front and `heart` in back
- **AND** the 301 for a full page load includes both selections as new pairs and removes the recognized legacy keys

### Requirement: Storefront-generated links use the fixed customization parameter

Storefront category links for customizable blankets and phrase pillows SHALL use `customization` for the design selection. The `/p/phrasePetsies…/` alias and, once the Petsies theme changes are merged into the Budsies theme, the `/p/phraseBudsies…/` alias SHALL carry incoming selections for other options forward and write the SKU encoded in the alias path as the front-design pair, retaining the alias's current front-design precedence. These producers SHALL NOT emit old customization keys after their respective updates.

#### Scenario: Follow a phrase-pillow alias with a back design
- **WHEN** a shopper follows an updated branded alias with a back-design pair or a recognized old back-design parameter
- **THEN** the target URL contains the alias SKU as the front-design pair and the incoming back design as a separate pair

### Requirement: Magento rewrite targets preserve their query

When following a Magento URL rewrite through a server redirect or in-app navigation, the storefront SHALL normalize the slash on the target pathname, retain the target's query and merge in request pairs for keys absent from the target query. Target pairs SHALL retain their values and repetitions. The customization form SHALL apply design selections in the destination URL using the same new and legacy rules as for direct links.

#### Scenario: Follow an existing Magento rewrite to a design
- **WHEN** the request opens a rewrite such as `/pet-paw-custom-pillow/` with an unrelated query parameter and the indexed target is a customization page with a lowercase legacy value SKU
- **THEN** the target pathname ends with a slash before the query, the target design and unrelated request parameter survive navigation, and the matching design is pre-selected
