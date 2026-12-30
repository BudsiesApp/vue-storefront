# Customization URL query

## Purpose

Carry selected product designs in a stable storefront URL format so shared links pre-select the same values and published legacy links remain usable.

## ADDED Requirements

### Requirement: Customization selections use one comma-separated list

The storefront SHALL use one `customization` parameter containing comma-separated `option_sku.value_sku` pairs, repeating the option SKU for multiple values. The first dot separates the SKUs. Option SKUs must contain neither dots nor commas; value SKUs must contain no commas. Generated URLs and redirects SHALL use literal commas and accept `%2C` on input.

#### Scenario: An encoded comma separates selections
- **WHEN** a shopper opens `?customization=style.first%2Cstyle.second.v2`
- **THEN** the storefront reads the same values `first` and `second.v2` for `style` as in `?customization=style.first,style.second.v2`

### Requirement: Available selections apply in URL order

During SSR and in-app navigation the form SHALL pre-select available values of URL-enabled options, matching option SKUs exactly and value SKUs case-insensitively. It SHALL ignore malformed pairs, unavailable values and duplicate matches, retaining the first distinct matches in URL order up to each option's limit. A single-select option SHALL receive only the first match as a single selection.

#### Scenario: Open a shared link to a configured product
- **WHEN** a product page is opened with `?customization=front_design.paw,back_design.heart`, both values are available, and one supplied value SKU differs from its stored SKU in letter case only
- **THEN** the matching front and back designs are already selected in the server-rendered page

#### Scenario: Open a link with multiple selections for one option
- **WHEN** an in-app navigation supplies `?customization=bad-pair,style.missing,style.first,style.FIRST,style.second,style.third` for a multi-select option with a limit of two and only `first`, `second` and `third` available
- **THEN** the malformed and duplicate pairs have no effect, and the form selects `first` and `second` for `style`

#### Scenario: Repeated front-design values leave the single-select preview intact
- **WHEN** a single-select front-design option receives available values `paw`, `PAW` and `star` in that order
- **THEN** the form selects only `paw` and displays its design preview

### Requirement: An open form follows the destination address

On a link, Back or Forward to a different URL of the same open form, every URL-enabled option SHALL take the resolved destination's available values. Omitted options and those with no available match SHALL revert to their default or be empty if none applies. This applies to legacy links, aliases and rewrites. An exact repeat SHALL change nothing. The form's own URL updates SHALL NOT reset selections.

#### Scenario: Back removes the second link's back design and Forward restores it
- **GIVEN** a shopper adds a photo and name on `?customization=front_design.paw`, both `paw` and `star` offer these fields, and the back has no default
- **WHEN** a Magento rewrite opens `?customization=front_design.star,back_design.heart` in that form and the shopper goes Back
- **THEN** the form and preview show `paw` with no back design and the URL contains only `front_design.paw` in `customization`
- **AND** Forward restores `star` and `heart` in the form, preview and URL, with the photo and name preserved throughout

#### Scenario: A second alias omits the back while keeping the same front
- **GIVEN** the form opened through `/p/phrasePetsiesFoundPaw/?back_design=phrasePetsiesBackPr3` and the default back is `phrasePetsiesBackFoundPaw`
- **WHEN** the shopper follows `/p/phrasePetsiesFoundPaw/` in the app
- **THEN** the preview shows the default back and the URL contains `customization=front_design.phrasePetsiesFoundPaw,back_design.phrasePetsiesBackFoundPaw`
- **AND** reloading shows the same front and default back

#### Scenario: No usable design for an option
- **GIVEN** the shopper has chosen nondefault front and back designs and uploaded a photo, and all designs in this scenario accept photos
- **WHEN** a link supplies `?customization=front_design.star,back_design.missing` with only `star` available
- **THEN** the form selects `star` and the default back, and the URL reflects both selections
- **AND** following a footer link to the same form without any design restores all URL-enabled defaults and updates the URL, keeping the photo through both visits

### Requirement: The open form keeps entries the resulting design offers

When a link, Back or Forward changes the design on the open form, the form SHALL keep the photo, name and other entries that the resulting design still offers. It SHALL remove entries the design no longer offers, just as when the shopper selects that design in the form. Returning to an earlier design does not require restoring removed entries.

#### Scenario: Name and Accent Color depend on the front design
- **GIVEN** the shopper enters `Rex` for Name and selects an Accent Color on `phrasePetsiesILoveMommy`
- **WHEN** a link selects `phrasePetsiesILoveDaddy` on the same form, which also offers both options
- **THEN** the form retains `Rex` and the selected Accent Color
- **AND** following a rewrite to `phrasePetsiesOwnDesign` with a back design that does not offer Accent Color either removes both values from the form state

### Requirement: Pillow artwork matches the finished preview

The phrase-pillow form SHALL disable Add to Cart and prevent artwork export while any displayed or export template is loading or a photo fit is pending. A superseded template response SHALL NOT change the current preview or its readiness. Only the latest photo fitted to the current design SHALL be available for export. Each side's artwork SHALL match its large preview, including the photo crop and name size, regardless of which side is focused.

#### Scenario: An earlier design finishes loading after the shopper goes Back
- **GIVEN** a link selects another back design and its template is still loading
- **WHEN** the shopper goes Back and the previous request finishes last
- **THEN** the preview and exported artwork keep the restored design

#### Scenario: The front template arrives before the photo is ready
- **WHEN** the shopper switches from `phrasePetsiesFoundPaw` to `phrasePetsiesILoveDaddy` and the editor is still fitting the photo to the new area
- **THEN** Add to Cart and export remain unavailable even though both templates have loaded
- **AND** a submission after fitting uses the crop shown in the new preview

#### Scenario: The shopper replaces a photo while it is being fitted
- **WHEN** the shopper chooses a second photo before the first fit finishes
- **THEN** success or failure of the first fit cannot enable submission or export while the second fit is pending
- **AND** the finished preview and exported crop use the second photo in the current design's photo area

### Requirement: Retrying a failed pillow template requires a fresh confirmation

If a selected template fails to load, the preview SHALL clear the previous design and allow another selection. Add to Cart SHALL retry every failed template in the mounted main and small previews and leave successful loads intact. That click SHALL end without uploading artwork or adding a pillow, even on success. Pillow preparation messages SHALL contain neither an `Error:` prefix nor internal error details.

#### Scenario: The retry restores the visible back without a flip
- **GIVEN** the front is focused and the back template failed in both the hidden main preview and the visible small preview
- **WHEN** the shopper clicks Add to Cart and the main back loads first
- **THEN** the form waits for the small back to show the selected design before showing the non-error message “Please check your design in the preview, then click Add to Cart again.”
- **AND** only a new click after the preview is ready can upload artwork and add the pillow

#### Scenario: Flip replaces the small preview during a retry
- **WHEN** the shopper flips the preview while a retry is loading
- **THEN** the retry ends once every preview then on the page has loaded or failed, without waiting for replaced ones, and the message reflects that result

#### Scenario: A selected design cannot be loaded on retry
- **WHEN** the retry fails again
- **THEN** the form unlocks and shows “We could not load the pillow design. Please try again or choose another design.”

#### Scenario: Artwork preparation fails unexpectedly
- **WHEN** preparing or uploading the artwork fails unexpectedly
- **THEN** the form unlocks without adding the pillow and shows “We could not prepare your pillow design. Please try again.”

### Requirement: The cart receives artwork for the approved pillow

From the Add to Cart click until the attempt ends, the form SHALL lock edits, including position and zoom, but allow links, Back and Forward. After validation and after upload, submission SHALL require a ready preview and matching designs, photo, crop, name and accent color. If either check fails on the open form, it SHALL stop immediately, discard any results, keep the original photo, unlock and show the preview reminder. Once started, the cart request SHALL keep the approved values.

#### Scenario: The back is focused when the front design or name changes
- **WHEN** the shopper focuses the back, changes the front design or the name, and adds the pillow without focusing the front again
- **THEN** the name in the front artwork has the same size as in the large front preview
- **AND** the small front preview shows the same design, photo, name and accent color, but the name size may be approximate

#### Scenario: Navigation changes the design during upload
- **GIVEN** the shopper submits a pillow with the Dog Breeds back
- **WHEN** a front-only link restores the default back before the uploads finish
- **THEN** even if the default template has finished loading, the form discards both upload results, adds nothing and unlocks with the new design and the shopper's original photo
- **AND** it shows the non-error message “Please check your design in the preview, then click Add to Cart again.”

#### Scenario: The shopper returns to a ready preview during upload
- **WHEN** Back changes the design and Forward restores it with the preview ready and all artwork inputs matching by the end of the upload
- **THEN** the pillow is added once as approved, just as on an uninterrupted submission

#### Scenario: The approved design is back but its preview is still loading
- **WHEN** validation or upload finishes with a template still loading or the photo still being fitted, even if the approved inputs match again
- **THEN** the attempt ends immediately without waiting or adding the pillow, discards any upload results, keeps the original photo, unlocks and shows the same non-error preview reminder
- **AND** finishing the preview later does not resume submission

#### Scenario: The shopper leaves before the cart request starts
- **WHEN** the shopper leaves the form during validation, template retry, artwork preparation or upload
- **THEN** whether the operation succeeds or fails, the attempt discards any results, starts no cart request and shows no preview or artwork message on the next page

#### Scenario: Back after the cart request starts
- **WHEN** the shopper presses Back after the cart request has started
- **THEN** the request continues with the approved selections and their matching artwork

### Requirement: Form updates write only current customization selections

After a selection change or navigation to a different URL of the open form, even with unchanged selections, the browser SHALL rebuild `customization` from current URL-enabled selections in customization order using catalog SKUs. It SHALL omit an empty list, remove stale pairs and recognized old keys, emit no option-specific keys and preserve unrelated parameters and the fragment. Reloading after navigation SHALL show the same design.

#### Scenario: A different address selects the same design
- **GIVEN** `printedSocks_donut` is the only selected URL-enabled value
- **WHEN** the shopper follows `?product_design=printedSocks_donut&utm_source=example#details` in the open form
- **THEN** the URL contains `customization=product_design.printedSocks_donut` in place of the old key and retains `utm_source=example` and `#details`
- **AND** a rewrite to the same selection with a lowercase value likewise leaves the catalog spelling in the URL

#### Scenario: Change a selection on a mixed URL
- **WHEN** the current URL contains a stale customization pair for an absent option, a recognized old customization parameter and an unrelated campaign parameter, and the customer changes a selection
- **THEN** the updated URL contains only the product's current selections in one `customization` parameter and retains the campaign parameter

#### Scenario: Clear the last selection
- **WHEN** the last URL-enabled selection is cleared on a link carrying `utm_source=example#details`
- **THEN** the form removes `customization` and keeps `utm_source=example` and `#details`

### Requirement: Known old customization links remain usable

The storefront SHALL indefinitely support `product_design`, `background_design`, `background_style`, `back_design`, `front_design` and `keychain_style`. A full GET SHALL receive a 301 before cache lookup to the same path with a trailing slash, one `customization` list including repeated legacy values, and unrelated parameters retained. In-app navigation SHALL read the same selections. A well-formed new pair SHALL win for its option on both paths.

#### Scenario: Full page load converts a legacy URL before cache lookup
- **WHEN** the browser requests `/photo-pillows/create?front_design=PAW&utm_source=example` and `paw` is an available front design
- **THEN** the server sends a 301 with Location path `/photo-pillows/create/` and query pairs `customization=front_design.PAW` and `utm_source=example`; the order of those two pairs in the Location is not significant
- **AND** opening that Location pre-selects the front design in the server-rendered page

#### Scenario: Mixed links give precedence to new pairs per option
- **WHEN** a full page request or in-app navigation contains `customization=front_design.paw`, `front_design=star` and `back_design=heart`
- **THEN** the page pre-selects `paw` in front and `heart` in back
- **AND** the 301 for a full page load includes `customization=front_design.paw,back_design.heart` and removes the recognized legacy keys

### Requirement: Storefront-generated links use the fixed customization parameter

Category product links and Storyblok product cards and grids without an explicit landing page URL SHALL open the product with the linked SKU selected via `customization`. The `/p/phrasePetsies…/` alias SHALL use the path SKU for the front design and carry other selections forward in the same list. These links SHALL NOT emit old customization keys.

#### Scenario: Follow a product card or grid link
- **WHEN** a product without a landing page URL appears on a category page or in a Storyblok card or grid
- **THEN** categories 114 and 115 link to their respective blanket forms with `customization=product_design.<sku>` and category 80 to the phrase-pillow form with `customization=front_design.<sku>`
- **AND** following the resolved link pre-selects that design

#### Scenario: Follow a phrase-pillow alias with a back design
- **WHEN** a shopper follows `/p/phrasePetsiesFoundPaw/` with a conflicting front design and a back design in either format
- **THEN** both full-page and in-app destinations contain one `customization` list with `front_design.phrasePetsiesFoundPaw` and the incoming back design

### Requirement: Magento rewrite targets preserve their query

For server redirects and in-app navigation, the storefront SHALL normalize the target pathname's slash and merge the Magento rewrite target with the current visit's query. It SHALL emit one `customization` list across both input formats, keeping all target values for each target option and adding the visitor's other options. For ordinary parameters, the target's values and repetitions SHALL win by name. The form SHALL apply the result as for a direct link.

#### Scenario: Follow an existing Magento rewrite to a design
- **WHEN** the request opens a rewrite such as `/pet-paw-custom-pillow/` with an unrelated query parameter and the indexed target is a customization page with a lowercase legacy value SKU
- **THEN** the target pathname ends with a slash before the query, the target design and unrelated request parameter survive navigation, and the matching design is pre-selected

#### Scenario: An independent request selection survives a destination using customization
- **WHEN** a full page load or in-app navigation follows a rewrite whose destination contains `customization=front_design.paw`, and the request supplies `customization=back_design.heart` or legacy `back_design=heart`
- **THEN** the destination URL contains `customization=front_design.paw,back_design.heart` and the page pre-selects both designs

#### Scenario: Destination values win across formats
- **WHEN** a rewrite destination specifies legacy `front_design=paw` and `page=2`, and the request supplies `customization=front_design.star` and `page=3`
- **THEN** the destination page pre-selects `paw`, and the destination URL keeps `page=2` and `customization=front_design.paw` without `front_design` as a separate key

#### Scenario: Two in-app visits to the same rewrite select different designs
- **WHEN** a shopper visits the same rewrite twice in the app, first with `customization=back_design.heart` and then with `customization=back_design.star`, and the destination specifies no back design
- **THEN** the first visit pre-selects `heart` and the second pre-selects `star`

### Requirement: Rewrites that return to the same location leave the page usable

The storefront SHALL ignore a Magento rewrite whose normalized target pathname equals its source pathname, even if the target adds a query. An in-app rewrite from another path to the exact open product URL SHALL leave the form visible with its selections intact.

#### Scenario: The target adds a query to its own path
- **WHEN** a full load or in-app visit reaches a Magento lookup for `/example/` and the target is `/example?customization=front_design.paw`
- **THEN** the storefront continues normal route resolution as if there were no rewrite, without redirecting to its own path or applying the target query

#### Scenario: Follow the same design link twice
- **WHEN** a shopper follows a rewrite again in the app and it resolves to the exact product URL already displayed
- **THEN** the form and its selected designs remain visible, with controls still editable unless a submission is in progress
- **AND** a subsequent query change still updates the visible form

#### Scenario: Return to another form for the same product
- **WHEN** a shopper uses Back to return from a product form to the order-item customization page for the same SKU
- **THEN** the order-item form loads and remains visible

#### Scenario: Start a new creation wizard
- **WHEN** a shopper leaves a product form to open the creation wizard without a saved draft or a product in the link
- **THEN** the wizard starts without the departed page's product selected
