/** What one Petsies gift card choice prices, ships and saves. Names and labels are translatable English keys. */
export interface PetsiesConstructorProduct {
  id: string,
  name: string,
  /** Variant named on the card and in the cart; absent where the name already carries it. */
  variant?: string,
  /** Bundle that carries the photo and the upgrade options. */
  bundleSku: string,
  /** Priced variant; also the saved builder choice identity. */
  variantSku: string,
  /** Physical item whose weight Magento rates. */
  shippingSku: string,
  upgradeSkus: (keyof typeof petsiesUpgradePreferences)[],
  /** Ordered keepsakes added to the upgrade list after a Yes, where the catalog offers them for this product. */
  memorialSkus?: (keyof typeof petsiesUpgradePreferences)[],
  /** Translation key of a highlight shown on the product card. */
  badge?: string,
  /** Translation keys of the covered quantity: one unit, several units. */
  quantityPhrases: { one: string, many: string }
}

function forevers (size: 'small' | 'medium' | 'large', inches: number, badge?: string): PetsiesConstructorProduct {
  const name = `Forevers ${inches}"`;
  return {
    id: `forevers_${inches}`,
    name,
    bundleSku: 'ForeversDog_bundle',
    variantSku: `simpleForeversDog_${size}`,
    shippingSku: `simpleForeversDog_${size}`,
    upgradeSkus: size === 'small' ? ['sneak_peek', 'weighted_plushies'] : ['sneak_peek', 'toe_beans', 'weighted_plushies'],
    memorialSkus: ['memory_pocket', 'heartbeat_insert'],
    badge,
    quantityPhrases: { one: `{quantity} ${name}`, many: `{quantity} ${name}` }
  };
}

export const petsiesConstructorProducts: readonly PetsiesConstructorProduct[] = [
  forevers('small', 10),
  forevers('medium', 16, 'Most Popular'),
  forevers('large', 24),
  {
    id: 'huggables',
    name: 'Huggables',
    bundleSku: 'petsiesHuggables_bundle',
    variantSku: 'simplePetsiesHuggables',
    shippingSku: 'simplePetsiesHuggables',
    upgradeSkus: ['sneak_peek_huggables', 'weighted_plushies'],
    memorialSkus: ['heartbeat_insert'],
    quantityPhrases: { one: '{quantity} Huggable', many: '{quantity} Huggables' }
  },
  {
    id: 'golf_head_covers',
    name: 'Golf Head Covers',
    bundleSku: 'golfHeadCoversDog_bundle',
    variantSku: 'simpleGolfHeadCoversDog',
    shippingSku: 'simpleGolfHeadCoversDog',
    upgradeSkus: ['golf_cover_sneak_peek'],
    quantityPhrases: { one: '{quantity} Golf Head Cover', many: '{quantity} Golf Head Covers' }
  },
  {
    id: 'pajamas',
    name: 'Pajamas',
    variant: 'Short Shirt & Shorts set',
    bundleSku: 'customPajamas_bundle',
    variantSku: 'pajamas_short_set',
    shippingSku: 'pajamas_plaid',
    upgradeSkus: [],
    quantityPhrases: {
      one: '{quantity} Pajamas · Short Shirt & Shorts set',
      many: '{quantity} Pajamas · Short Shirt & Shorts set'
    }
  },
  {
    id: 'pet_pillows',
    name: 'Pet Pillows',
    variant: '18"',
    bundleSku: 'customPillow_bundle',
    variantSku: 'simplePillow_large',
    shippingSku: 'simplePillow_large',
    upgradeSkus: [],
    quantityPhrases: { one: '{quantity} Pet Pillow · 18"', many: '{quantity} Pet Pillows · 18"' }
  },
  {
    id: 'pet_photo_blankets',
    name: 'Pet Photo Blankets',
    variant: 'Woven 50" × 60"',
    bundleSku: 'petsiesCustomCutOutBlankets_bundle',
    variantSku: 'petsies_blankets_woven_size_50x60',
    shippingSku: 'cutOutBlankets_no_background',
    upgradeSkus: [],
    quantityPhrases: {
      one: '{quantity} Pet Photo Blanket · woven 50" × 60"',
      many: '{quantity} Pet Photo Blankets · woven 50" × 60"'
    }
  }
];

export const petsiesUpgradePreferences = {
  sneak_peek: 'sneakPeek',
  golf_cover_sneak_peek: 'sneakPeek',
  sneak_peek_huggables: 'sneakPeek',
  toe_beans: 'toeBeans',
  weighted_plushies: 'weightedPlush',
  memory_pocket: 'memoryPocket',
  heartbeat_insert: 'heartbeatInsert'
} as const;

export type UpgradePreference = typeof petsiesUpgradePreferences[keyof typeof petsiesUpgradePreferences];

export const memorialUpgradePreferences: readonly UpgradePreference[] = [
  petsiesUpgradePreferences.memory_pocket,
  petsiesUpgradePreferences.heartbeat_insert
];

export const petsiesUpgradeNames: Record<string, string> = {
  toe_beans: 'Toe Beans',
  weighted_plushies: 'Weighted Plush',
  memory_pocket: 'Memory Pocket',
  heartbeat_insert: 'Heartbeat Sound Insert',
  sneak_peek: 'Sneak Peek + Design Guarantee',
  golf_cover_sneak_peek: 'Sneak Peek',
  sneak_peek_huggables: 'Sneak Peek'
};

export function petsiesProductById (id: string): PetsiesConstructorProduct | undefined {
  return petsiesConstructorProducts.find(product => product.id === id);
}

export function petsiesProductByVariantSku (sku: string): PetsiesConstructorProduct | undefined {
  return petsiesConstructorProducts.find(product => product.variantSku === sku);
}

/** Unique SKUs to load: the gift card's catalog inputs for every product. */
export function petsiesConstructorSkus (): string[] {
  return [...new Set(petsiesConstructorProducts.flatMap(product =>
    [product.bundleSku, product.variantSku, ...product.upgradeSkus, ...(product.memorialSkus || [])]
  ))];
}
