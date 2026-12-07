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
  rates: Array.from({ length: 5 }, (_, i) => ({ qty: i + 1, methods: [{ price: 6.95 }] }))
});

describe('shipping estimate action', () => {
  let state: any;
  let commit: jest.Mock;
  const load = (sku = 'simpleBudsie', countryId = 'US') =>
    (actions.loadShippingEstimate as Function)({ state, commit }, { sku, countryId });

  beforeEach(() => {
    state = Vue.observable({ shippingEstimates: {} });
    commit = jest.fn((type, payload) => (mutations[type] as Function)(state, payload));
    (TaskQueue.execute as jest.Mock).mockReset();
  });

  it('loads and adapts keyed estimates once, with exact request parameters', async () => {
    const observed = jest.fn();
    const observer = new Vue({ watch: { entry: observed }, computed: { entry: () => state.shippingEstimates['simpleBudsie:US'] } });
    (TaskQueue.execute as jest.Mock).mockResolvedValue({ resultCode: 200, result: response() });
    await load();
    await load();
    await load('simpleSelfie', 'CA');
    expect(TaskQueue.execute).toHaveBeenCalledTimes(2);
    expect(TaskQueue.execute).toHaveBeenCalledWith(expect.objectContaining({
      url: '/api/ext/budsies/shipping-estimate?sku=simpleBudsie&countryId=US&minQty=1&maxQty=5',
      silent: true, payload: expect.objectContaining({ method: 'GET' })
    }));
    expect(state.shippingEstimates['simpleBudsie:US']).toMatchObject({ status: 'loaded', estimate: { prices: { 1: 695 } } });
    expect(state.shippingEstimates['simpleSelfie:CA'].status).toBe('loaded');
    await Vue.nextTick();
    expect(observed).toHaveBeenCalled();
    observer.$destroy();
  });

  it('deduplicates in-flight requests and retries after a failure', async () => {
    let resolve: Function;
    (TaskQueue.execute as jest.Mock).mockReturnValueOnce(new Promise(r => { resolve = r; }));
    const first = load();
    await load();
    expect(TaskQueue.execute).toHaveBeenCalledTimes(1);
    resolve({ resultCode: 500 });
    await first;
    expect(state.shippingEstimates['simpleBudsie:US'].status).toBe('failed');
    (TaskQueue.execute as jest.Mock).mockResolvedValueOnce({ resultCode: 200, result: response() });
    await load();
    expect(state.shippingEstimates['simpleBudsie:US'].status).toBe('loaded');
  });

  it('marks transport and invalid-contract failures as failed', async () => {
    (TaskQueue.execute as jest.Mock).mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ resultCode: 200, result: {} });
    await load();
    expect(state.shippingEstimates['simpleBudsie:US'].status).toBe('failed');
    await load();
    expect(state.shippingEstimates['simpleBudsie:US'].status).toBe('failed');
  });
});
