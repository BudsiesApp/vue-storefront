import Product from '@vue-storefront/core/modules/catalog/types/Product';
import { getProductDefaultPrice, ProductPrice } from '@vue-storefront/core/helpers/price';
import { OptionValue } from 'src/modules/customization-system/types/option-value.interface';
import { ConstructorPlush } from './constructor-shipping';

export const constructorUpgradeSkus: Record<ConstructorPlush, string[]> = {
  budsie: ['faux_furs', 'sneak_peek'],
  selfie: ['sneak_peek', 'recordable_voice']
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

export function adaptConstructorProduct (
  plush: ConstructorPlush,
  product: Product | undefined,
  products: Record<string, Product>,
  prices: Record<string, ProductPrice>
): ConstructorCatalogItem | undefined {
  const price = getCatalogPrice(product);
  if (!product || !price) return undefined;
  const values = (product.customizations || []).flatMap(item => item.optionData?.values || []);
  const upgrades: ConstructorUpgrade[] = [];
  for (const sku of constructorUpgradeSkus[plush]) {
    const option = values.find(value => value.sku === sku);
    const upgrade = products[sku];
    const productPrice = upgrade?.id != null ? prices[upgrade.id] : undefined;
    if (!option || !upgrade || !productPrice) return undefined;
    upgrades.push({ option, price: productPrice });
  }
  return { product, price, upgrades };
}

export function constructorAmountCents (
  item: ConstructorCatalogItem,
  quantity: number,
  upgrades: boolean,
  shippingCents: number
): number {
  const cents = (price: ProductPrice) => Math.round((price.special ?? price.regular) * 100);
  const upgradesCents = upgrades ? item.upgrades.reduce((sum, upgrade) => sum + cents(upgrade.price), 0) : 0;
  return quantity * (cents(item.price) + upgradesCents) + shippingCents;
}
