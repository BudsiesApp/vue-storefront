import { adaptConstructorProduct, adaptPetsiesConstructorProduct, constructorValuation, getCatalogPrice } from '../../helpers/constructor-catalog';
import { petsiesConstructorSkus, petsiesProductById, petsiesUpgradeNames } from '../../helpers/petsies-constructor-products';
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
    expect(constructorValuation(item, 2, true, 2290, 0, 0)).toMatchObject({ goodsCents: 44600, subtotalCents: 46890, roundingCents: 110, valueCents: 47000 });
    expect(adaptConstructorProduct(
      'budsie', budsie, { ...products, sneak_peek: undefined } as any, prices
    )).toBeUndefined();
    expect(adaptConstructorProduct('budsie', budsie, products, { 3: prices[3] })).toBeUndefined();
  });

  it('preserves cents and uses updated catalog values', () => {
    const item = adaptConstructorProduct('selfie', selfie, products, prices);
    if (!item) throw new Error('Missing fixture');
    expect(item.upgrades.map(upgrade => [
      upgrade.option.name, upgrade.option.description, upgrade.option.thumbnailUrl, upgrade.price.regular
    ])).toEqual([
      ['Sneak Peek + Design Guarantee', 'Preview', '/peek', 69],
      ['Voice Recorder + Sewn-in Pouch', 'Record a voice', '/voice', 17]
    ]);
    expect(constructorValuation(item, 1, false, 1595, 0, 0)).toMatchObject({ subtotalCents: 14590, valueCents: 15000 });
    expect(constructorValuation(item, 1, true, 695, 0, 0).valueCents).toBe(22500);
    expect(constructorValuation(item, 1, false, 695, 11.75, 11.75)).toMatchObject({ goodsCents: 12995, shippingCents: 695, taxCents: 1609, valueCents: 15500 });
    expect(constructorValuation(item, 1, false, 695, 10, 0).valueCents).toBe(15000);
    const updated = adaptConstructorProduct(
      'selfie', { ...selfie, price_incl_tax: 150, special_price: 150 }, products, prices
    );
    if (!updated) throw new Error('Missing fixture');
    expect(constructorValuation(updated, 1, false, 1595, 0, 0).valueCents).toBe(17000);
  });

  it('retains a zero catalog special', () => {
    expect(getCatalogPrice(product(3, 'free', 15, 0))).toEqual({ regular: 15, special: 0 });
    expect(getCatalogPrice({ ...products.sneak_peek, price_incl_tax: null } as any)).toBeUndefined();
    const item = adaptConstructorProduct('selfie', { ...selfie, price_incl_tax: 0, special_price: 0 }, products, prices);
    if (!item) throw new Error('Missing fixture');
    expect(constructorValuation(item, 1, false, 695, 0, 0).valueCents).toBe(1000);
  });

  it('uses the catalog price', () => {
    expect(getCatalogPrice(products.sneak_peek)).toEqual({ regular: 69, special: null });
  });

  it('requires no upgrades for a specialty commission', () => {
    const commission = { ...product(6, 'specialtyCommission_bundle', 315, 299), campaign_price: 1 };
    const item = adaptConstructorProduct('commission', commission, {}, {});
    expect(item?.price).toEqual({ regular: 315, special: 299 });
    expect(item?.upgrades).toEqual([]);
    expect(adaptConstructorProduct('commission', undefined, {}, {})).toBeUndefined();
    const regular = adaptConstructorProduct('commission', product(6, 'specialtyCommission_bundle', 315), {}, {});
    if (!regular) throw new Error('Missing fixture');
    expect(constructorValuation(regular, 5, true, 10825, 20, 20).valueCents).toBe(202000);
  });

  it('uses exact decimal arithmetic at tax boundaries', () => {
    expect(constructorTax(99300, 700, 1.1, 1.1)).toBe(1100);
    expect(constructorTax(100, 0, 1.2345, 0)).toBe(2);
    expect(constructorTax(13900, 1595, 10, 0)).toBe(1390);
    expect(constructorTax(13900, 1595, 0, 10)).toBe(160);
  });

  it('rounds only the final balance to five dollars', () => {
    const item = adaptConstructorProduct('budsie', budsie, products, prices);
    if (!item) throw new Error('Missing fixture');
    expect(constructorValuation(item, 1, false, 1595, 10, 0)).toMatchObject({
      taxCents: 1390, subtotalCents: 16885, roundingCents: 115, valueCents: 17000
    });
    expect(constructorValuation(item, 1, false, 3100, 0, 0)).toMatchObject({
      subtotalCents: 17000, roundingCents: 0, valueCents: 17000
    });
  });

  it('multiplies cents before applying tax and final rounding', () => {
    const item = adaptConstructorProduct('selfie', selfie, products, prices);
    if (!item) throw new Error('Missing fixture');
    const result = constructorValuation(item, 5, true, 695, 7.1234, 3.9876);
    expect(result.productCents).toBe(12995);
    expect(result.upgradeCents).toEqual([6900, 1700]);
    expect(result.goodsCents).toBe(107975);
    expect(result.valueCents).toBe(result.subtotalCents + result.roundingCents);
  });
});

describe('Petsies constructor catalog', () => {
  const forevers = { ...product(10, 'ForeversDog_bundle', 199), customizations: [{ optionData: { values: [
    { sku: 'sneak_peek', name: 'Sneak Peek + Design Guarantee', description: 'Preview', thumbnailUrl: '/peek', price: 89 },
    { sku: 'weighted_plushies' }, { sku: 'toe_beans' }
  ] } }] };
  const petsiesProducts = {
    ForeversDog_bundle: forevers,
    simpleForeversDog_small: product(11, 'simpleForeversDog_small', 199),
    simpleForeversDog_large: product(12, 'simpleForeversDog_large', 499, 449),
    pajamas_short_set: product(13, 'pajamas_short_set', 74, 59),
    customPajamas_bundle: product(14, 'customPajamas_bundle', 20),
    sneak_peek: { ...products.sneak_peek, id: 15 },
    toe_beans: product(16, 'toe_beans', 10),
    weighted_plushies: product(17, 'weighted_plushies', 25)
  } as any;
  const petsiesPrices = { 15: { regular: 89, special: null }, 16: { regular: 10, special: null }, 17: { regular: 25, special: null } };
  const definition = (id: string) => petsiesProductById(id) as any;

  it('prices the variant of one bundle and keeps its upgrade', () => {
    const small = adaptPetsiesConstructorProduct(definition('forevers_10'), petsiesProducts, petsiesPrices);
    const large = adaptPetsiesConstructorProduct(definition('forevers_24'), petsiesProducts, petsiesPrices);
    expect(small?.price).toEqual({ regular: 199, special: null });
    expect(large?.price).toEqual({ regular: 499, special: 449 });
    expect(large?.product.sku).toBe('ForeversDog_bundle');
    expect(small?.upgrades.map(upgrade => upgrade.price.regular)).toEqual([89, 25]);
    expect(large?.upgrades.map(upgrade => upgrade.price.regular)).toEqual([89, 10, 25]);
    const missing = { ...petsiesProducts, toe_beans: undefined };
    expect(adaptPetsiesConstructorProduct(definition('forevers_24'), missing, petsiesPrices)).toBeUndefined();
    expect(adaptPetsiesConstructorProduct(definition('forevers_10'), missing, petsiesPrices)).toEqual(small);
  });

  it('uses a variant special even when the bundle price differs and has no upgrade for fixed variants', () => {
    const item = adaptPetsiesConstructorProduct(definition('pajamas'), petsiesProducts, {});
    expect(item?.price).toEqual({ regular: 74, special: 59 });
    expect(item?.upgrades).toEqual([]);
  });

  it('is incomplete without the variant price, the bundle or the upgrade price', () => {
    expect(adaptPetsiesConstructorProduct(definition('forevers_16'), petsiesProducts, petsiesPrices)).toBeUndefined();
    expect(adaptPetsiesConstructorProduct(definition('forevers_10'), { ...petsiesProducts, ForeversDog_bundle: undefined }, petsiesPrices)).toBeUndefined();
    expect(adaptPetsiesConstructorProduct(definition('forevers_10'), petsiesProducts, {})).toBeUndefined();
  });

  describe('memorial keepsakes', () => {
    const values = (...skus: string[]) => ({ customizations: [{ isEnabled: true, optionData: { values: skus.map(sku => ({ sku, name: sku, thumbnailUrl: `/${sku}`, isEnabled: true })) } }] });
    const memorialProducts = {
      ...petsiesProducts,
      ForeversDog_bundle: { ...forevers, ...values('sneak_peek', 'toe_beans', 'weighted_plushies', 'memory_pocket', 'heartbeat_insert') },
      petsiesHuggables_bundle: { ...product(20, 'petsiesHuggables_bundle', 99), ...values('sneak_peek_huggables', 'weighted_plushies', 'heartbeat_insert') },
      simpleForeversDog_medium: product(25, 'simpleForeversDog_medium', 299),
      simplePetsiesHuggables: product(21, 'simplePetsiesHuggables', 99),
      sneak_peek_huggables: product(22, 'sneak_peek_huggables', 20),
      memory_pocket: product(23, 'memory_pocket', 20, 15),
      heartbeat_insert: product(24, 'heartbeat_insert', 30, 0)
    } as any;
    const memorialPrices = {
      ...petsiesPrices, 22: { regular: 20, special: null }, 23: { regular: 20, special: 15 }, 24: { regular: 30, special: 0 }
    };
    const skus = (id: string, memorial: boolean, catalog = memorialProducts) =>
      adaptPetsiesConstructorProduct(definition(id), catalog, memorialPrices, memorial)?.upgrades.map(upgrade => upgrade.option.sku);

    it('appends Memory Pocket then Heartbeat Sound Insert after the regular list for every Forevers size', () => {
      expect(skus('forevers_10', true)).toEqual(['sneak_peek', 'weighted_plushies', 'memory_pocket', 'heartbeat_insert']);
      expect(skus('forevers_16', true)).toEqual(['sneak_peek', 'toe_beans', 'weighted_plushies', 'memory_pocket', 'heartbeat_insert']);
      expect(skus('forevers_24', true)).toEqual(['sneak_peek', 'toe_beans', 'weighted_plushies', 'memory_pocket', 'heartbeat_insert']);
    });

    it('offers only Heartbeat Sound Insert on Huggables and nothing on the other products', () => {
      expect(skus('huggables', true)).toEqual(['sneak_peek_huggables', 'weighted_plushies', 'heartbeat_insert']);
      for (const id of ['golf_head_covers', 'pajamas', 'pet_pillows', 'pet_photo_blankets']) {
        expect(petsiesProductById(id)?.memorialSkus).toBeUndefined();
      }
      expect(skus('pajamas', true)).toEqual([]);
    });

    it('leaves the regular list alone without a Yes', () => {
      expect(skus('forevers_16', false)).toEqual(['sneak_peek', 'toe_beans', 'weighted_plushies']);
      expect(skus('huggables', false)).toEqual(['sneak_peek_huggables', 'weighted_plushies']);
    });

    it('prices keepsakes from their SKUs including a zero special and keeps the bundle thumbnail', () => {
      const item = adaptPetsiesConstructorProduct(definition('forevers_24'), memorialProducts, memorialPrices, true);
      const [pocket, heartbeat] = item?.upgrades.slice(-2) || [];
      expect(pocket.price).toEqual({ regular: 20, special: 15 });
      expect(pocket.option.thumbnailUrl).toBe('/memory_pocket');
      expect(heartbeat.price).toEqual({ regular: 30, special: 0 });
      const upgrades = item?.upgrades.filter(upgrade => ['memory_pocket', 'heartbeat_insert'].includes(upgrade.option.sku as string)) || [];
      expect(constructorValuation({ ...(item as any), upgrades }, 1, true, 0, 0, 0).upgradeCents).toEqual([1500, 0]);
    });

    it('skips a keepsake the bundle does not offer or the catalog cannot price, but still requires regular upgrades', () => {
      const withoutPocket = { ...memorialProducts, ForeversDog_bundle: { ...forevers, ...values('sneak_peek', 'toe_beans', 'weighted_plushies', 'heartbeat_insert') } };
      expect(skus('forevers_24', true, withoutPocket)).toEqual(['sneak_peek', 'toe_beans', 'weighted_plushies', 'heartbeat_insert']);
      expect(skus('forevers_24', true, { ...memorialProducts, heartbeat_insert: undefined })).toEqual(['sneak_peek', 'toe_beans', 'weighted_plushies', 'memory_pocket']);
      expect(skus('forevers_24', true, { ...memorialProducts, toe_beans: undefined })).toBeUndefined();
    });

    it('skips a keepsake whose bundle value or customization is disabled although its SKU still has a price', () => {
      const disabledValue = { ...values('sneak_peek_huggables', 'weighted_plushies', 'heartbeat_insert') };
      disabledValue.customizations[0].optionData.values[2].isEnabled = false;
      const huggables = { ...memorialProducts.petsiesHuggables_bundle, ...disabledValue };
      expect(skus('huggables', true, { ...memorialProducts, petsiesHuggables_bundle: huggables })).toEqual(['sneak_peek_huggables', 'weighted_plushies']);
      const disabledCustomization = values('sneak_peek', 'toe_beans', 'weighted_plushies', 'memory_pocket', 'heartbeat_insert');
      disabledCustomization.customizations[0].isEnabled = false;
      const forevers24 = { ...forevers, ...disabledCustomization };
      expect(skus('forevers_24', true, { ...memorialProducts, ForeversDog_bundle: forevers24 })).toEqual(['sneak_peek', 'toe_beans', 'weighted_plushies']);
    });

    it('loads both keepsake SKUs once and names them for saved cart codes', () => {
      const requested = petsiesConstructorSkus();
      expect(requested.filter(sku => sku === 'memory_pocket')).toHaveLength(1);
      expect(requested.filter(sku => sku === 'heartbeat_insert')).toHaveLength(1);
      expect(petsiesUpgradeNames.memory_pocket).toBe('Memory Pocket');
      expect(petsiesUpgradeNames.heartbeat_insert).toBe('Heartbeat Sound Insert');
    });
  });
});
