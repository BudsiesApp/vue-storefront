import { adaptConstructorProduct, constructorValuation, getCatalogPrice } from '../../helpers/constructor-catalog';
import { constructorTax } from '../../helpers/constructor-money';

jest.mock('@vue-storefront/core/modules/catalog/helpers', () => ({
  isBundleProduct: (product: any) => product.type_id === 'bundle'
}));
jest.mock('@vue-storefront/core/filters', () => ({ price: (value: number) => value.toString() }));
jest.mock('src/modules/shared', () => ({}));

const product = (id: number, sku: string, regular: number, special: number | null = null) => ({
  id, sku, type_id: id === 1 || id === 2 ? 'bundle' : 'simple', regular_price: regular,
  price_incl_tax: special ?? regular, original_price_incl_tax: regular, special_price: special
} as any);
const budsie = { ...product(1, 'bundle', 169, 139), customizations: [{ optionData: { values: [
  { sku: 'faux_furs', name: 'Faux Fur Fabrics', description: 'Fabric', thumbnailUrl: '/fur', price: 15 },
  { sku: 'sneak_peek', name: 'Sneak Peek + Design Guarantee', description: 'Preview', thumbnailUrl: '/peek', price: 89 }
] } }] };
const selfie = { ...product(2, 'bundle2', 159.95, 129.95), customizations: [{ optionData: { values: [
  {
    sku: 'sneak_peek', name: 'Sneak Peek + Design Guarantee',
    description: 'Preview', thumbnailUrl: '/peek', price: 89
  },
  {
    sku: 'recordable_voice', name: 'Voice Recorder + Sewn-in Pouch',
    description: 'Record a voice', thumbnailUrl: '/voice', price: 17
  }
] } }] };
const products = {
  faux_furs: product(3, 'faux_furs', 15), sneak_peek: product(4, 'sneak_peek', 69),
  recordable_voice: product(5, 'recordable_voice', 17)
};
const prices = {
  3: { regular: 15, special: null }, 4: { regular: 69, special: null }, 5: { regular: 17, special: null }
};

describe('constructor catalog valuation', () => {
  it('uses the bundle base and SKU-backed upgrades rather than embedded prices', () => {
    const item = adaptConstructorProduct('budsie', budsie, products, prices);
    if (!item) throw new Error('Missing fixture');
    expect(item.upgrades[1]).toMatchObject({
      option: { name: 'Sneak Peek + Design Guarantee', description: 'Preview', thumbnailUrl: '/peek' },
      price: { regular: 69 }
    });
    expect(constructorValuation(item, 2, true, 2290, 0, 0).value).toBe(469);
    expect(adaptConstructorProduct(
      'budsie', budsie, { ...products, sneak_peek: undefined } as any, prices
    )).toBeUndefined();
    expect(adaptConstructorProduct('budsie', budsie, products, { 3: prices[3] })).toBeUndefined();
  });

  it('rounds components and uses updated catalog values', () => {
    const item = adaptConstructorProduct('selfie', selfie, products, prices);
    if (!item) throw new Error('Missing fixture');
    expect(item.upgrades.map(upgrade => [
      upgrade.option.name, upgrade.option.description, upgrade.option.thumbnailUrl, upgrade.price.regular
    ])).toEqual([
      ['Sneak Peek + Design Guarantee', 'Preview', '/peek', 69],
      ['Voice Recorder + Sewn-in Pouch', 'Record a voice', '/voice', 17]
    ]);
    expect(constructorValuation(item, 1, false, 1595, 0, 0).value).toBe(146);
    expect(constructorValuation(item, 1, true, 695, 0, 0).value).toBe(223);
    expect(constructorValuation(item, 1, false, 695, 11.75, 11.75)).toMatchObject({ items: 130, shipping: 7, tax: 17, value: 154 });
    expect(constructorValuation(item, 1, false, 695, 10, 0).value).toBe(150);
    const updated = adaptConstructorProduct(
      'selfie', { ...selfie, price_incl_tax: 150, special_price: 150 }, products, prices
    );
    if (!updated) throw new Error('Missing fixture');
    expect(constructorValuation(updated, 1, false, 1595, 0, 0).value).toBe(166);
  });

  it('retains a zero catalog special', () => {
    expect(getCatalogPrice(product(3, 'free', 15, 0))).toEqual({ regular: 15, special: 0 });
    expect(getCatalogPrice({ ...products.sneak_peek, price_incl_tax: null } as any)).toBeUndefined();
    const item = adaptConstructorProduct('selfie', { ...selfie, price_incl_tax: 0, special_price: 0 }, products, prices);
    if (!item) throw new Error('Missing fixture');
    expect(constructorValuation(item, 1, false, 695, 0, 0).value).toBe(7);
  });

  it('uses the catalog price', () => {
    expect(getCatalogPrice(products.sneak_peek)).toEqual({ regular: 69, special: null });
  });

  it('uses exact decimal arithmetic at tax boundaries', () => {
    expect(constructorTax(993, 7, 1.1, 1.1)).toBe(11);
    expect(constructorTax(100, 0, 1.0001, 0)).toBe(2);
  });

  it('rounds each unit before quantity and sums the resulting rows', () => {
    const item = adaptConstructorProduct('selfie', selfie, products, prices);
    if (!item) throw new Error('Missing fixture');
    const result = constructorValuation(item, 5, true, 695, 7.1234, 3.9876);
    expect(result.plushUnit).toBe(130);
    expect(result.upgradeUnits).toEqual([69, 17]);
    expect(result.items).toBe(1080);
    expect(result.value).toBe(result.items + result.shipping + result.tax);
  });
});
