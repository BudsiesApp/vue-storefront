import Product from '@vue-storefront/core/modules/catalog/types/Product';
import { getProductDefaultPrice, ProductPrice } from '@vue-storefront/core/helpers/price';
import { OptionValue } from 'src/modules/customization-system/types/option-value.interface';
import { ConstructorProduct } from './constructor-shipping';
import { constructorTax } from './constructor-money';
import { ConstructorProductDefinition } from './constructor-config';

export const constructorUpgradeSkus: Record<ConstructorProduct, string[]> = {
  budsie: ['faux_furs', 'sneak_peek'],
  selfie: ['sneak_peek', 'recordable_voice'],
  commission: []
};

export interface ConstructorUpgrade {
  option: OptionValue,
  price: ProductPrice
}

export interface ConstructorCatalogItem {
  product: Product,
  price: ProductPrice,
  upgrades: ConstructorUpgrade[]
}

export function getCatalogPrice (product?: Product): ProductPrice | undefined {
  if (!product || product.price_incl_tax == null || !Number.isFinite(Number(product.price_incl_tax))) return undefined;
  return getProductDefaultPrice(product, {});
}

function adaptCatalogItem (
  product: Product | undefined,
  price: ProductPrice | undefined,
  upgradeSkus: string[],
  products: Record<string, Product>,
  prices: Record<string, ProductPrice>,
  optionalSkus: string[] = []
): ConstructorCatalogItem | undefined {
  if (!product || !price) return undefined;
  const values = (product.customizations || []).flatMap(item => item.optionData?.values || []);
  const enabledValues = (product.customizations || [])
    .filter(item => item.isEnabled)
    .flatMap(item => item.optionData?.values || [])
    .filter(value => value.isEnabled);
  const upgrades: ConstructorUpgrade[] = [];
  const upgradeFor = (sku: string, candidates = values): ConstructorUpgrade | undefined => {
    const option = candidates.find(value => value.sku === sku);
    const upgrade = products[sku];
    const productPrice = upgrade?.id != null ? prices[upgrade.id] : undefined;
    return option && upgrade && productPrice ? { option, price: productPrice } : undefined;
  };
  for (const sku of upgradeSkus) {
    const upgrade = upgradeFor(sku);
    if (!upgrade) return undefined;
    upgrades.push(upgrade);
  }
  for (const sku of optionalSkus) {
    const upgrade = upgradeFor(sku, enabledValues);
    if (upgrade) upgrades.push(upgrade);
  }
  return { product, price, upgrades };
}

export function adaptConstructorProduct (
  plush: ConstructorProduct,
  product: Product | undefined,
  products: Record<string, Product>,
  prices: Record<string, ProductPrice>
): ConstructorCatalogItem | undefined {
  return adaptCatalogItem(product, getCatalogPrice(product), constructorUpgradeSkus[plush], products, prices);
}

/**
 * The bundle supplies photos and upgrade options; the variant supplies the price.
 * With `memorial`, the keepsakes the catalog offers for the product follow the regular upgrades.
 */
export function adaptConstructorProductDefinition (
  definition: ConstructorProductDefinition,
  products: Record<string, Product>,
  prices: Record<string, ProductPrice>,
  memorial = false
): ConstructorCatalogItem | undefined {
  return adaptCatalogItem(
    products[definition.bundleSku],
    getCatalogPrice(products[definition.variantSku]),
    definition.upgradeSkus,
    products,
    prices,
    memorial ? definition.memorialSkus : []
  );
}

/** Former name, kept for pages written before the shared constructor. */
export const adaptPetsiesConstructorProduct = adaptConstructorProductDefinition;

export function constructorValuation (
  item: ConstructorCatalogItem,
  quantity: number,
  upgrades: boolean,
  shippingCents: number,
  goodsTaxRate: number,
  shippingTaxRate: number
) {
  const productCents = Math.round((item.price.special ?? item.price.regular) * 100);
  const upgradeCents = upgrades ? item.upgrades.map(upgrade => Math.round((upgrade.price.special ?? upgrade.price.regular) * 100)) : [];
  const goodsCents = quantity * (productCents + upgradeCents.reduce((sum, unit) => sum + unit, 0));
  const taxCents = constructorTax(goodsCents, shippingCents, goodsTaxRate, shippingTaxRate);
  const subtotalCents = goodsCents + shippingCents + taxCents;
  const valueCents = Math.ceil(subtotalCents / 500) * 500;
  return { productCents, upgradeCents, goodsCents, shippingCents, taxCents, subtotalCents, valueCents, roundingCents: valueCents - subtotalCents };
}
