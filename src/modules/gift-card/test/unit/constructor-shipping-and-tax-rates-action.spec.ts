import Vue from 'vue';
import { TaskQueue } from '@vue-storefront/core/lib/sync';
import { actions } from '../../store/actions';
import { mutations } from '../../store/mutations';

jest.mock('@vue-storefront/core/lib/sync', () => ({ TaskQueue: { execute: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ currentStoreView: jest.fn() }));
jest.mock('../../gift-card.service', () => ({ GiftCardService: {} }));
jest.mock('@vue-storefront/core/helpers', () => ({ processURLAddress: (url: string) => url }));
jest.mock('config', () => ({ budsies: { endpoint: '/api/ext/budsies' } }));

const response = () => ({
  goods_tax_rate: 11.75, shipping_tax_rate: 0,
  region_tax_rates: [{ region_id: 12, goods_tax_rate: 11.75, shipping_tax_rate: 0 }],
  shipping_rates: Array.from({ length: 5 }, (_, i) => ({ qty: i + 1, methods: [{ price: 6.95 }] }))
});

describe('shipping and tax rates action', () => {
  let state: any;
  let commit: jest.Mock;
  const load = (sku = 'simpleBudsie', countryId = 'US', upgradeSku?: string) =>
    (actions.loadShippingAndTaxRates as Function)({ state, commit }, { sku, countryId, upgradeSku });

  beforeEach(() => {
    state = Vue.observable({ shippingAndTaxRates: {} });
    commit = jest.fn((type, payload) => (mutations[type] as Function)(state, payload));
    (TaskQueue.execute as jest.Mock).mockReset();
  });

  it('loads and adapts keyed estimates once, with exact request parameters', async () => {
    const observed = jest.fn();
    const observer = new Vue({ watch: { entry: observed }, computed: { entry: () => state.shippingAndTaxRates['simpleBudsie:US'] } });
    (TaskQueue.execute as jest.Mock).mockResolvedValue({ resultCode: 200, result: response() });
    await load();
    await load();
    await load('simpleSelfie', 'CA');
    expect(TaskQueue.execute).toHaveBeenCalledTimes(2);
    expect(TaskQueue.execute).toHaveBeenCalledWith(expect.objectContaining({
      url: '/api/ext/budsies/shipping-and-tax-rates?sku=simpleBudsie&countryId=US&minQty=1&maxQty=5',
      silent: true, payload: expect.objectContaining({ method: 'GET' })
    }));
    expect(state.shippingAndTaxRates['simpleBudsie:US']).toMatchObject({ status: 'loaded', rates: { prices: { 1: 695 } } });
    expect(state.shippingAndTaxRates['simpleSelfie:CA'].status).toBe('loaded');
    await Vue.nextTick();
    expect(observed).toHaveBeenCalled();
    observer.$destroy();
  });

  it('keeps pending and loaded weighted estimates separate when the base result arrives first', async () => {
    const sku = 'simpleForeversDog_medium';
    const weighted = () => load(sku, 'US', 'weighted_plushies');
    let finish: Function;
    (TaskQueue.execute as jest.Mock).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
      .mockResolvedValueOnce({ resultCode: 200, result: response() });
    const pending = weighted();
    await weighted();
    await load(sku);
    expect(TaskQueue.execute).toHaveBeenNthCalledWith(1, expect.objectContaining({
      url: '/api/ext/budsies/shipping-and-tax-rates?sku=simpleForeversDog_medium&countryId=US&minQty=1&maxQty=5&upgradeSku=weighted_plushies'
    }));
    expect(state.shippingAndTaxRates[`${sku}:US:weighted_plushies`].status).toBe('loading');
    const result = response();
    result.shipping_rates[0].methods[0].price = 19.50;
    finish({ resultCode: 200, result });
    await pending;
    await weighted();
    expect(TaskQueue.execute).toHaveBeenCalledTimes(2);
    expect(state.shippingAndTaxRates[`${sku}:US:weighted_plushies`].rates.prices[1]).toBe(1950);
    expect(state.shippingAndTaxRates[`${sku}:US`].rates.prices[1]).toBe(695);
  });

  it('deduplicates in-flight requests and retries after a failure', async () => {
    let resolveRequest: Function;
    (TaskQueue.execute as jest.Mock).mockReturnValueOnce(new Promise(resolve => { resolveRequest = resolve; }));
    const first = load();
    await load();
    expect(TaskQueue.execute).toHaveBeenCalledTimes(1);
    resolveRequest({ resultCode: 500 });
    await first;
    expect(state.shippingAndTaxRates['simpleBudsie:US'].status).toBe('failed');
    (TaskQueue.execute as jest.Mock).mockResolvedValueOnce({ resultCode: 200, result: response() });
    await load();
    expect(state.shippingAndTaxRates['simpleBudsie:US'].status).toBe('loaded');
  });

  it('marks transport and invalid-contract failures as failed', async () => {
    (TaskQueue.execute as jest.Mock).mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ resultCode: 200, result: {} });
    await load();
    expect(state.shippingAndTaxRates['simpleBudsie:US'].status).toBe('failed');
    await load();
    expect(state.shippingAndTaxRates['simpleBudsie:US'].status).toBe('failed');
  });
});
