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
  upgradeSku?: string,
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
    upgradeSku: 'sneak_peek',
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
    upgradeSku: 'sneak_peek_huggables',
    quantityPhrases: { one: '{quantity} Huggable', many: '{quantity} Huggables' }
  },
  {
    id: 'golf_head_covers',
    name: 'Golf Head Covers',
    bundleSku: 'golfHeadCoversDog_bundle',
    variantSku: 'simpleGolfHeadCoversDog',
    shippingSku: 'simpleGolfHeadCoversDog',
    upgradeSku: 'golf_cover_sneak_peek',
    quantityPhrases: { one: '{quantity} Golf Head Cover', many: '{quantity} Golf Head Covers' }
  },
  {
    id: 'pajamas',
    name: 'Pajamas',
    variant: 'Short Shirt & Shorts set',
    bundleSku: 'customPajamas_bundle',
    variantSku: 'pajamas_short_set',
    shippingSku: 'pajamas_plaid',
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
    quantityPhrases: { one: '{quantity} Pet Pillow · 18"', many: '{quantity} Pet Pillows · 18"' }
  },
  {
    id: 'pet_photo_blankets',
    name: 'Pet Photo Blankets',
    variant: 'Woven 50" × 60"',
    bundleSku: 'petsiesCustomCutOutBlankets_bundle',
    variantSku: 'petsies_blankets_woven_size_50x60',
    shippingSku: 'cutOutBlankets_no_background',
    quantityPhrases: {
      one: '{quantity} Pet Photo Blanket · woven 50" × 60"',
      many: '{quantity} Pet Photo Blankets · woven 50" × 60"'
    }
  }
];

export const petsiesUpgradeNames: Record<string, string> = {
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
    [product.bundleSku, product.variantSku, ...(product.upgradeSku ? [product.upgradeSku] : [])]
  ))];
}
