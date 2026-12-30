import Vue from 'vue';
import Vuex from 'vuex';
import { CartService } from '@vue-storefront/core/data-resolver';
import { cartStore } from '@vue-storefront/core/modules/cart/store';
import cartActions from '@vue-storefront/core/modules/cart/store/actions';
import ServerError from 'src/modules/shared/types/server-error';

jest.mock('config', () => ({
  cart: { synchronize_totals: true }, stock: {}, entities: {}, queues: {}
}));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { info: () => () => {}, debug: () => () => {}, log: () => () => {}, warn: () => () => {}, error: () => () => {} }
}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({
  currentStoreView: () => ({ name: 'Petsies', tax: { defaultCountry: 'US' } })
}));
jest.mock('@vue-storefront/core/app', () => ({ router: { push: jest.fn() } }));
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: {
    getTotals: jest.fn(), getItems: jest.fn(), getCartToken: jest.fn(), updateItem: jest.fn(),
    applyCoupon: jest.fn(), mergeGuestAndCustomer: jest.fn()
  }
}));
jest.mock('@vue-storefront/core/data-resolver/ProductService', () => ({ ProductService: {} }));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  calculateTotals: () => [],
  createOrderData: () => ({ country: 'US' }), createShippingInfoData: () => ({}), getAvailableShippingMethod: () => undefined,
  prepareShippingInfoForUpdateTotals: jest.requireActual('@vue-storefront/core/modules/cart/helpers/prepareShippingInfoForUpdateTotals').default
}));
jest.mock('@vue-storefront/core/modules/cart/helpers/productsEquals', () => ({ __esModule: true, default: (a, b) => a.sku === b.sku }));
jest.mock('@vue-storefront/core/modules/cart/helpers/productChecksum', () => ({ __esModule: true, default: () => 'checksum' }));
jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false, onlineHelper: { isOnline: true }, PriceHelper: {}
}));
jest.mock('src/modules/shared', () => ({ getProductOptions: () => ({ extension_attributes: {} }) }));
jest.mock('src/modules/customization-system', () => ({ getCartItemExtensionAttributes: () => undefined }));

Vue.use(Vuex);

interface Deferred<T> { promise: Promise<T>, resolve: (value: T) => void }

function defer<T> (): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(_resolve => { resolve = _resolve; });

  return { promise, resolve };
}

// Lets already resolved promises continue; the stubbed responses never wait for a timer.
async function flushPromises (): Promise<void> {
  for (let i = 0; i < 50; i++) await Promise.resolve();
}

async function until (condition: () => boolean): Promise<void> {
  for (let i = 0; i < 1000 && !condition(); i++) await flushPromises();
  expect(condition()).toBe(true);
}

const serverItem = { item_id: 7, quote_id: 'quote', sku: 'PLUSH', qty: 2, product_type: 'simple' };
const totals = (couponCode?: string) => ({
  base_grand_total: 70, base_tax_amount: 0, base_shipping_amount: 0, base_subtotal: 70, base_discount_amount: 0,
  quote_currency_code: 'USD', items: [{ item_id: 7, qty: 2 }],
  ...(couponCode ? { coupon_code: couponCode } : {})
});
const product = { id: 1, sku: 'PLUSH', qty: 2, name: 'Plush' };

describe('cart operations and their wait for totals', () => {
  let totalsRequests: Deferred<unknown>[];
  let itemWrite: Deferred<unknown>;

  function createStore (state: Record<string, unknown> = {}, userToken: string | null = null) {
    return new Vuex.Store({
      modules: {
        user: { namespaced: true, getters: { getUserToken: () => userToken, getToken: () => userToken } },
        stock: { namespaced: true, actions: { queueCheck: () => ({ status: 'ok', onlineCheckTaskId: 1 }) } },
        product: {
          namespaced: true,
          getters: { getProductBySkuDictionary: () => ({ PLUSH: product, PILLOW: { id: 2, sku: 'PILLOW' } }) },
          actions: { findProducts: () => ({ items: [] }) }
        },
        checkout: {
          namespaced: true,
          getters: {
            getShippingDetails: () => ({}), getShippingMethods: () => [], getPaymentMethods: () => [],
            getPaymentDetails: () => ({})
          }
        },
        cart: {
          ...cartStore,
          state: { ...(cartStore.state as () => object)(), ...state },
          actions: {
            ...cartActions,
            pullMethods: () => {}
          }
        }
      }
    });
  }

  beforeEach(() => {
    jest.resetAllMocks();
    totalsRequests = [];
    itemWrite = defer();
    jest.mocked(CartService.getCartToken).mockResolvedValue({ resultCode: 200, result: 'quote' } as any);
    jest.mocked(CartService.getItems).mockResolvedValue({ resultCode: 200, result: [] } as any);
    jest.mocked(CartService.updateItem).mockImplementation(() => itemWrite.promise as any);
    jest.mocked(CartService.applyCoupon).mockResolvedValue({ resultCode: 200, result: true } as any);
    jest.mocked(CartService.getTotals).mockImplementation(() => {
      const request = defer<unknown>();
      totalsRequests.push(request);

      return request.promise as any;
    });
  });

  describe('Add to Cart creating the cart', () => {
    it('finishes once the item is saved while totals are pending, and applies the totals later', async () => {
      const store = createStore();
      let isAddFinished = false;
      store.dispatch('cart/addItem', { productToAdd: product }).then(() => { isAddFinished = true; });

      await until(() => jest.mocked(CartService.updateItem).mock.calls.length > 0);
      expect(isAddFinished).toBe(false);

      itemWrite.resolve({ resultCode: 200, result: serverItem });
      await until(() => totalsRequests.length > 0);
      await flushPromises();

      expect(isAddFinished).toBe(true);
      expect(store.getters['cart/getPaymentTotals']).toBeNull();
      expect(store.getters['cart/isTotalsSettling']).toBe(true);

      totalsRequests[0].resolve({ resultCode: 200, result: totals() });
      await until(() => store.getters['cart/getPaymentTotals'] !== null);

      expect(store.getters['cart/getCartItems']).toMatchObject([{ sku: 'PLUSH', qty: 2, server_item_id: 7 }]);
      expect(store.getters['cart/getPaymentTotals']).toMatchObject({ base_grand_total: 70 });
      expect(store.getters['cart/isTotalsSettling']).toBe(false);

      await store.dispatch('cart/waitForIdle');
      await flushPromises();
      expect(CartService.updateItem).toHaveBeenCalledTimes(1);
      expect(CartService.updateItem).toHaveBeenCalledWith('quote', expect.objectContaining({ sku: 'PLUSH', qty: 2 }));
    });

    it('rejects with the server error and leaves no item when the server rejects the item', async () => {
      const store = createStore();
      const addPromise = store.dispatch('cart/addItem', { productToAdd: product });
      const addResult = addPromise.then(() => undefined, (error: unknown) => error);

      await until(() => jest.mocked(CartService.updateItem).mock.calls.length > 0);
      itemWrite.resolve({ resultCode: 500, result: 'The requested qty is not available' });

      const error = await addResult;
      expect(error).toBeInstanceOf(ServerError);
      expect((error as Error).message).toBe('The requested qty is not available');
      expect(store.getters['cart/getCartItems']).toEqual([]);
    });

    it('finishes only after the coupon is processed when a coupon is pending', async () => {
      const store = createStore({ pendingCouponCode: 'SAVE' });
      let isAddFinished = false;
      const addPromise = store.dispatch('cart/addItem', { productToAdd: product }).then(() => { isAddFinished = true; });

      await until(() => jest.mocked(CartService.updateItem).mock.calls.length > 0);
      itemWrite.resolve({ resultCode: 200, result: serverItem });
      await until(() => totalsRequests.length === 1);
      await flushPromises();

      expect(isAddFinished).toBe(false);
      expect(CartService.applyCoupon).not.toHaveBeenCalled();

      totalsRequests[0].resolve({ resultCode: 200, result: totals() });
      await until(() => totalsRequests.length === 2);
      await flushPromises();

      expect(CartService.applyCoupon).toHaveBeenCalledTimes(1);
      expect(isAddFinished).toBe(false);

      totalsRequests[1].resolve({ resultCode: 200, result: totals('SAVE') });
      await addPromise;

      expect(store.getters['cart/getCoupon']).toMatchObject({ code: 'SAVE' });
    });
  });

  describe('operations that must wait for totals', () => {
    async function expectPendingUntilTotals (store: Vuex.Store<any>, operation: Promise<unknown>, response = totals()) {
      let isFinished = false;
      const finished = operation.then(() => { isFinished = true; });

      await until(() => totalsRequests.length > 0);
      await flushPromises();
      expect(isFinished).toBe(false);

      totalsRequests[0].resolve({ resultCode: 200, result: response });
      await finished;

      expect(store.getters['cart/getPaymentTotals']).toMatchObject({ base_grand_total: response.base_grand_total });
    }

    it.each([
      ['guest', null],
      ['signed-in', 'user-token']
    ])('waits for %s startup totals', async (_, userToken) => {
      jest.mocked(CartService.getItems).mockResolvedValue({ resultCode: 200, result: [serverItem] } as any);
      const store = createStore({ cartItems: [{ ...product, server_item_id: 7 }], cartServerToken: 'quote' }, userToken);

      await expectPendingUntilTotals(store, store.dispatch('cart/loadServerCart'));
      expect(store.getters['cart/getCartItems']).toMatchObject([{ sku: 'PLUSH', server_item_id: 7 }]);
    });

    it('waits for the totals of the merged cart', async () => {
      const mergedItems = [
        { ...serverItem, item_id: 21, quote_id: 'customer-quote', sku: 'PILLOW', qty: 1 },
        { ...serverItem, item_id: 22, quote_id: 'customer-quote' }
      ];
      const mergedTotals = {
        ...totals(), base_grand_total: 95, base_subtotal: 95, items: [{ item_id: 21, qty: 1 }, { item_id: 22, qty: 2 }]
      };
      jest.mocked(CartService.mergeGuestAndCustomer).mockResolvedValue({ resultCode: 200, result: 'customer-quote' } as any);
      jest.mocked(CartService.getItems).mockResolvedValue({ resultCode: 200, result: mergedItems } as any);
      const store = createStore({ cartItems: [{ ...product, server_item_id: 7 }], cartServerToken: 'guest-quote' }, 'user-token');

      await expectPendingUntilTotals(store, store.dispatch('cart/mergeGuestAndCustomer'), mergedTotals);

      expect(store.getters['cart/getCartToken']).toBe('customer-quote');
      expect(store.getters['cart/getCartItems']).toHaveLength(2);
      expect(store.getters['cart/getCartItems']).toMatchObject([
        { sku: 'PILLOW', qty: 1, server_item_id: 21, totals: { item_id: 21, qty: 1 } },
        { sku: 'PLUSH', qty: 2, server_item_id: 22, totals: { item_id: 22, qty: 2 } }
      ]);
      expect(CartService.updateItem).not.toHaveBeenCalled();
    });
  });
});
