import Product from '@vue-storefront/core/modules/catalog/types/Product';
import { getProductDefaultPrice, ProductPrice } from '@vue-storefront/core/helpers/price';
import { OptionValue } from 'src/modules/customization-system/types/option-value.interface';
import { ConstructorPlush } from './constructor-shipping';
import { constructorTax, wholeUnit } from './constructor-money';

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

export function constructorValuation (
  item: ConstructorCatalogItem,
  quantity: number,
  upgrades: boolean,
  shippingCents: number,
  goodsTaxRate: number,
  shippingTaxRate: number
) {
  const plushUnit = wholeUnit(item.price.special ?? item.price.regular);
  const upgradeUnits = upgrades ? item.upgrades.map(upgrade => wholeUnit(upgrade.price.special ?? upgrade.price.regular)) : [];
  const items = quantity * (plushUnit + upgradeUnits.reduce((sum, unit) => sum + unit, 0));
  const shipping = Math.ceil(shippingCents / 100);
  const tax = constructorTax(items, shipping, goodsTaxRate, shippingTaxRate);
  return { plushUnit, upgradeUnits, items, shipping, tax, value: items + shipping + tax };
}
