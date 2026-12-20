import './constructor/constructor-fixtures';
import { petsiesConstructorConfig } from '../../helpers/petsies-constructor-config';
import { budsiesConstructorConfig } from '../../helpers/budsies-constructor-config';
import { constructorSkus, giftCardSku, loadConstructorProducts } from '../../helpers/load-constructor-products';

describe('Gift card constructor configurations', () => {
  it('offers the eight Petsies variants, with the memorial question and no kit', () => {
    expect(petsiesConstructorConfig.products).toHaveLength(8);
    expect(petsiesConstructorConfig.memorialEnabled).toBe(true);
    expect(petsiesConstructorConfig.kitSku).toBeUndefined();
    expect(petsiesConstructorConfig.upgradeMode).toBe('individual');
    expect(petsiesConstructorConfig.shippingDisplay).toBe('separate');
  });

  it('offers the three Budsies products, grouped upgrades, combined shipping and the kit', () => {
    expect(budsiesConstructorConfig.products.map(product => product.id)).toHaveLength(3);
    expect(budsiesConstructorConfig.memorialEnabled).toBe(false);
    expect(budsiesConstructorConfig.kitSku).toBeTruthy();
    expect(budsiesConstructorConfig.upgradeMode).toBe('group');
    expect(budsiesConstructorConfig.shippingDisplay).toBe('combined');
  });

  it('lists each SKU once and loads the kit only for Budsies', () => {
    const petsiesSkus = constructorSkus(petsiesConstructorConfig);
    const budsiesSkus = constructorSkus(budsiesConstructorConfig);
    expect(new Set(petsiesSkus).size).toBe(petsiesSkus.length);
    expect(new Set(budsiesSkus).size).toBe(budsiesSkus.length);
    expect(petsiesSkus).toContain(giftCardSku);
    expect(budsiesSkus).toContain(giftCardSku);
    expect(budsiesSkus).toContain(budsiesConstructorConfig.kitSku);
    expect(petsiesSkus).not.toContain(budsiesConstructorConfig.kitSku);
    expect(budsiesSkus).not.toEqual(expect.arrayContaining(petsiesConstructorConfig.products.map(product => product.bundleSku)));
  });

  it.each([
    ['Petsies', petsiesConstructorConfig],
    ['Budsies', budsiesConstructorConfig]
  ])('requests every %s SKU in a single catalog query', async (_name, config) => {
    const dispatch = jest.fn().mockResolvedValue(undefined);
    await loadConstructorProducts({ dispatch }, config);
    expect(dispatch).toHaveBeenCalledTimes(1);
    const [action, payload] = dispatch.mock.calls[0];
    const skus = constructorSkus(config);
    expect(action).toBe('product/findProducts');
    expect(payload.size).toBe(skus.length);
    expect(JSON.stringify(payload.query.getAppliedFilters())).toContain(skus[skus.length - 1]);
  });
});

describe('Gift card thumbnail setting', () => {
  it('fixes the thumbnail height only for Budsies', () => {
    expect(budsiesConstructorConfig.thumbnailHeight).toBe(171);
    expect(petsiesConstructorConfig.thumbnailHeight).toBeUndefined();
  });
});
