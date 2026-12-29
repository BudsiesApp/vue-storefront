import './constructor/constructor-fixtures';
import { petsiesConstructorConfig } from '../../helpers/petsies-constructor-config';
import { budsiesConstructorConfig } from '../../helpers/budsies-constructor-config';
import { constructorSkus, giftCardSku, loadConstructorProducts } from '../../helpers/load-constructor-products';

describe('Gift card constructor configurations', () => {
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
