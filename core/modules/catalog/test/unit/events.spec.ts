import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { filterChangedProduct } from '../../events';

jest.mock('config', () => ({ seo: { useUrlDispatcher: true }, products: { setFirstVarianAsDefaultInURL: true } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $emit: jest.fn() } }));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({}));
jest.mock('@vue-storefront/core/lib/async-data-loader', () => ({}));
jest.mock('@vue-storefront/core/modules/url/helpers', () => ({}));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false }));
jest.mock('@vue-storefront/core/request-services', () => ({}));
jest.mock('@vue-storefront/core/app', () => ({ router: {} }));

describe('filterChangedProduct', () => {
  const size = { attribute_code: 'size', id: '2' };
  let findProducts: jest.Mock;
  let store;
  let router;

  const dispatched = (name: string) => store.dispatch.mock.calls.filter(([action]) => action === name).map(([, payload]) => payload);

  beforeEach(() => {
    jest.clearAllMocks();
    findProducts = jest.fn();
    router = { push: jest.fn(), currentRoute: { query: { childSku: 'shirt-1' } } };
    store = {
      getters: {
        'product/getCurrentProduct': { sku: 'shirt-1', parentSku: 'shirt' },
        'product/getCurrentProductConfiguration': { size: { id: '1' } }
      },
      dispatch: jest.fn((action, payload) => action === 'product/findProducts' ? findProducts(payload) : Promise.resolve())
    };
  });

  it('keeps the last valid variant after a failed lookup and accepts a later selection', async () => {
    findProducts.mockRejectedValueOnce(new Error('search failed'));

    await expect(filterChangedProduct(size, store, router)).resolves.toBeUndefined();

    expect(dispatched('notification/spawnNotification')).toEqual([
      expect.objectContaining({ type: 'danger', message: 'Something went wrong. Please try again.' })
    ]);
    expect(dispatched('product/setCurrent')).toEqual([]);
    expect(router.push).not.toHaveBeenCalled();
    expect(EventBus.$emit).not.toHaveBeenCalledWith('product-after-configure', expect.anything());

    const selectedVariant = { sku: 'shirt-2' };
    findProducts.mockResolvedValueOnce({ items: [{ configuration: { size }, selectedVariant, options: [], product_option: {} }] });

    await expect(filterChangedProduct(size, store, router)).resolves.toBe(selectedVariant);
    expect(dispatched('product/setCurrent')).toEqual([expect.objectContaining({ sku: 'shirt-2', configuration: { size } })]);
    expect(router.push).toHaveBeenLastCalledWith({ query: { childSku: 'shirt-2' } });
  });

  it.each([
    ['failure', null],
    ['failure', { sku: 'hat-1', parentSku: 'hat' }],
    ['success', null],
    ['success', { sku: 'hat-1', parentSku: 'hat' }]
  ])('ignores a late %s once the current product is %p', async (outcome, currentProduct) => {
    findProducts.mockImplementation(async () => {
      store.getters['product/getCurrentProduct'] = currentProduct;
      if (outcome === 'failure') throw new Error('search failed');
      return { items: [{ configuration: { size }, selectedVariant: { sku: 'shirt-2' }, options: [], product_option: {} }] };
    });

    await expect(filterChangedProduct(size, store, router)).resolves.toBeUndefined();

    expect(dispatched('notification/spawnNotification')).toEqual([]);
    expect(dispatched('product/setCurrent')).toEqual([]);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('keeps the existing warning for a combination that does not exist', async () => {
    findProducts.mockResolvedValue({ items: [{ configuration: { size }, options: [], product_option: {} }] });

    await filterChangedProduct(size, store, router);

    expect(dispatched('notification/spawnNotification')).toEqual([expect.objectContaining({ type: 'warning' })]);
    expect(dispatched('product/setCurrent')).toEqual([]);
  });
});
