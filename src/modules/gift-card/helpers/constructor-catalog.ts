import Product from '@vue-storefront/core/modules/catalog/types/Product';
import { getProductDefaultPrice, ProductPrice } from '@vue-storefront/core/helpers/price';
import { OptionValue } from 'src/modules/customization-system/types/option-value.interface';
import { ConstructorProduct } from './constructor-shipping';
import { constructorTax } from './constructor-money';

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

export function adaptConstructorProduct (
  plush: ConstructorProduct,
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
  const productCents = Math.round((item.price.special ?? item.price.regular) * 100);
  const upgradeCents = upgrades ? item.upgrades.map(upgrade => Math.round((upgrade.price.special ?? upgrade.price.regular) * 100)) : [];
  const goodsCents = quantity * (productCents + upgradeCents.reduce((sum, unit) => sum + unit, 0));
  const taxCents = constructorTax(goodsCents, shippingCents, goodsTaxRate, shippingTaxRate);
  const subtotalCents = goodsCents + shippingCents + taxCents;
  const valueCents = Math.ceil(subtotalCents / 500) * 500;
  return { productCents, upgradeCents, goodsCents, shippingCents, taxCents, subtotalCents, valueCents, roundingCents: valueCents - subtotalCents };
}
