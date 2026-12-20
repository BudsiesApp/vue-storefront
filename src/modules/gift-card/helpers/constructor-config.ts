export type ConstructorTranslate = (key: string, values?: Record<string, string | number>) => string;

/** What one gift choice prices, ships and saves. Names and labels are translatable English keys. */
export interface ConstructorProductDefinition {
  id: string,
  name: string,
  /** Variant named on the card and in the cart; absent where the name already carries it. */
  variant?: string,
  /** Bundle that carries the photo and the upgrade options. */
  bundleSku: string,
  /** Priced item; also the saved builder choice identity. The bundle itself where it has no variants. */
  variantSku: string,
  /** Physical item whose weight Magento rates. */
  shippingSku: string,
  upgradeSkus: string[],
  /** Ordered keepsakes added to the upgrade list after a Yes, where the catalog offers them for this product. */
  memorialSkus?: string[],
  /** Translation key of a highlight shown on the product card. */
  badge?: string,
  /** Translation key of the line under the product name. */
  caption: string,
  /** Artwork shown instead of the catalog photo; it has a transparent background. */
  imagePath?: string,
  /** Translation key of the summary line's note, in place of the price of each. */
  summaryDetail?: string,
  /** Translation keys of the covered quantity: one unit, several units. */
  quantityPhrases?: { one: string, many: string }
}

export interface ConstructorUpgradeCopy {
  name: string,
  description: string
}

export interface ConstructorCopy {
  stepOneTitle: string,
  productsHelp: string,
  otherProductsTitle: string,
  quantityTitle: string,
  quantityHelp: string,
  summaryTitle: string,
  summaryCardTitle: string,
  /** Fixed label of the upgrades summary row; the names of the active upgrades where absent. */
  summaryUpgradesLabel?: string,
  shippingLabel: string,
  /** Label of the estimated taxes row; absent where shipping and taxes share one row. */
  taxesLabel?: string,
  balance: { anonymous: string, named: string },
  upgradeCopy: (productId: string, sku: string) => ConstructorUpgradeCopy,
  recapLabel: (amountChosen: boolean) => string,
  upgradeRecap: (
    translate: ConstructorTranslate,
    phrase: { key: string, values: Record<string, string | number> },
    enabled: boolean,
    upgradeName: string
  ) => string,
  valueExplanation: (productChosen: boolean) => string,
  messagePlaceholder: (amountChosen: boolean, productId: string) => string,
  arrivalNote: (scheduling: boolean) => string
}

/** Everything that differs between the storefronts; the flow itself is shared. */
export interface ConstructorConfig {
  id: 'petsies' | 'budsies',
  /** Turns the optional memorial question, design priority, eligible keepsakes and the cart answer on or off. */
  memorialEnabled: boolean,
  products: readonly ConstructorProductDefinition[],
  /** How many products are shown before the other products' heading. */
  primaryProductCount: number,
  /** Upgrades are chosen one by one, or all at once with a single switch. */
  upgradeMode: 'individual' | 'group',
  /** The saved preference an upgrade stands for. */
  preferenceFor: (sku: string) => string,
  /** The upgrade whose presence changes the shipping rate request, such as Weighted Plush. */
  ratesUpgradeSku?: string,
  /** Shipping and estimated taxes in two rows, or in one with the rounding row. */
  shippingDisplay: 'separate' | 'combined',
  /** Whether Christmas delivery also needs the recipient's own December 25 to be ahead. */
  recipientCalendarCheck: boolean,
  /** Whether the custom amount accepts only what a native number field keeps, with a numeric keyboard. */
  nativeNumberAmount?: boolean,
  /** Fixed height of the design thumbnails for their 256 px width; proportional where absent. */
  thumbnailHeight?: number,
  /** Catalog item of the seasonal promotion. */
  kitSku?: string,
  copy: ConstructorCopy
}
