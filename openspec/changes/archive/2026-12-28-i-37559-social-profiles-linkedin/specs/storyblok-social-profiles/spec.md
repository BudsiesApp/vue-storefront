# Spec Delta

## MODIFIED Requirements

### Requirement: Presentation is configurable per block

Each block SHALL offer the footer's **Circled** and **Plain** icon sets, both including LinkedIn. **Icon set** SHALL be required and start with **Circled** selected on a new block; a block without a stored value SHALL use Circled. Circled icons SHALL show their full ring at every size. The optional **Color** SHALL apply one color to the network icons, count text and person icons, defaulting to the theme text color when unset. It SHALL NOT affect the focus outline.

#### Scenario: Size and alignment options apply to each block
- **WHEN** an editor configures size and alignment
- **THEN** **Desktop size** SHALL be required and start with **Medium** selected on a new block. **Mobile size** SHALL be optional. Both SHALL offer **Small** (16px), **Medium** (32px) and **Large** (42px).
- **AND** when no Mobile size is selected, the mobile network icons SHALL use the selected Desktop size. Size options SHALL NOT resize the count text or the person icon.
- **AND** the standard alignment SHALL place the list left, center or right on desktop and mobile, defaulting to left

#### Scenario: Blocks share footer artwork and styling controls
- **WHEN** a block renders either icon set
- **THEN** the existing icon files SHALL remain unchanged and SHALL NOT be duplicated for recoloring; their Font Awesome attribution SHALL be preserved
- **AND** the only extension to the shared `social-profiles.vue` for block styling SHALL be color support. It SHALL use the same inline SVG path for block and footer network icons and accept color through `--social-profiles-color`, defaulting to white for network icons when that property is unset.
- **AND** the block SHALL use the existing `iconSet` prop and the `--social-profiles-icon-size`, `--social-profiles-justify-items` and `--social-profiles-margin` properties for icon set, size, alignment and margin

#### Scenario: The block follows the footer's wrapping threshold
- **WHEN** a block renders the active Store View's profiles
- **THEN** profiles SHALL stay evenly spaced and wrap as in the footer: below 390px, six or more profiles use three columns; otherwise the list stays in one row
- **AND** additional wrapping is not required; the list may overflow in narrow Storyblok grid columns or when five profiles all show long counts in a padded full-width section at 320px

#### Scenario: An existing block gains LinkedIn
- **WHEN** an enabled LinkedIn profile becomes available to a page with existing Circled and Plain blocks
- **THEN** each block shows the same LinkedIn link in the same order as the footer, using its own icon set, color and size without editing the story

#### Scenario: A block uses its default appearance settings
- **WHEN** an editor adds a block without changing its appearance settings
- **THEN** Icon set is already set to Circled and Desktop size to Medium, with Mobile size empty, and circled icons use the theme text color and are 32px on desktop and mobile
- **AND** the list is left-aligned

#### Scenario: An editor styles profiles for light and dark sections
- **WHEN** an editor chooses Plain icons, a dark color on a light section or a light color on a dark section, and a different size for each breakpoint
- **THEN** the plain icons, count text and person icons use the selected color and are visible against that background
- **AND** only the network icons use the applicable Desktop or Mobile size

#### Scenario: Circled icons show the full ring
- **WHEN** a block shows circled icons at Small, Medium or Large on desktop or mobile
- **THEN** the ring of every network icon is fully visible

#### Scenario: Six counted profiles fit in a full-width mobile placement
- **WHEN** a full-width block has six visible counts on a 320px viewport and the editor selects any size up to Large on mobile, explicitly or by inheritance
- **THEN** all six links and counts wrap as in the footer and are visible without horizontal scrolling
- **AND** the icons stay evenly spaced and the rows follow the selected left, center or right alignment
