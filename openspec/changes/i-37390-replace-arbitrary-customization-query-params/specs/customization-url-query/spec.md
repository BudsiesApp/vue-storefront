# Customization URL query

## Purpose

Carry selected product designs in a stable storefront URL format so shared links pre-select the same values and published legacy links remain usable.

## ADDED Requirements

### Requirement: Customization selections use repeated pairs

The storefront SHALL represent each selected value for a URL-enabled option as `customization=<option_sku>.<value_sku>`. A multi-select option SHALL use a separate pair for each selected value. The first dot SHALL separate the option SKU from the value SKU. The form SHALL pre-select matching available values during SSR and in-app navigation, matching the option SKU exactly and the value SKU without regard to letter case. Malformed pairs and unavailable selections SHALL be ignored.

For each option, repeated matches for the same value SHALL count once, including case variants. The form SHALL keep the first distinct matching values in URL order up to the option's selection limit. A single-select option SHALL receive only the first match as a single selection.

#### Scenario: Open a shared link to a configured product
- **WHEN** a product page is opened with `?customization=front_design.paw&customization=back_design.heart`, both values are available, and one supplied value SKU differs from its stored SKU in letter case only
- **THEN** the matching front and back designs are already selected in the server-rendered page

#### Scenario: Open a link with multiple selections for one option
- **WHEN** an in-app navigation supplies `?customization=bad-pair&customization=style.first&customization=style.FIRST&customization=style.second&customization=style.third` for a multi-select option with a limit of two and all three values available
- **THEN** the malformed and duplicate pairs have no effect, and the form selects `first` and `second` for `style`

#### Scenario: Repeated front-design values leave the single-select preview intact
- **WHEN** a single-select front-design option receives available values `paw`, `PAW` and `star` in that order
- **THEN** the form selects only `paw` and displays its design preview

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

When following a Magento URL rewrite through a server redirect or in-app navigation, the storefront SHALL normalize the slash on the target pathname and merge the destination query with the query from the current visit. It SHALL merge customization selections by option SKU across the new and recognized legacy formats. If both queries select values for the same option, the destination's values SHALL win; selections for other options from the request SHALL be retained even if the destination already uses `customization`. For ordinary query parameters, the storefront SHALL merge by parameter name, retaining the destination's values and repetitions when names match. The customization form SHALL apply the merged selections using the same new and legacy rules as for direct links.

#### Scenario: Follow an existing Magento rewrite to a design
- **WHEN** the request opens a rewrite such as `/pet-paw-custom-pillow/` with an unrelated query parameter and the indexed target is a customization page with a lowercase legacy value SKU
- **THEN** the target pathname ends with a slash before the query, the target design and unrelated request parameter survive navigation, and the matching design is pre-selected

#### Scenario: An independent request selection survives a destination using customization
- **WHEN** a full page load or in-app navigation follows a rewrite whose destination contains `customization=front_design.paw`, and the request supplies `customization=back_design.heart` or legacy `back_design=heart`
- **THEN** the destination page pre-selects `paw` in front and `heart` in back

#### Scenario: Destination values win across formats
- **WHEN** a rewrite destination specifies legacy `front_design=paw` and `page=2`, and the request supplies `customization=front_design.star` and `page=3`
- **THEN** the destination page pre-selects `paw`, and the destination URL keeps `page=2`

#### Scenario: Two in-app visits to the same rewrite select different designs
- **WHEN** a shopper visits the same rewrite twice in the app, first with `customization=back_design.heart` and then with `customization=back_design.star`, and the destination specifies no back design
- **THEN** the first visit pre-selects `heart` and the second pre-selects `star`
