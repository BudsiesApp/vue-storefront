import Vue from 'vue';
import Vuex, { Store } from 'vuex';
import { CartService } from '@vue-storefront/core/data-resolver';
import cartGetters from '@vue-storefront/core/modules/cart/store/getters';
import cartMutations from '@vue-storefront/core/modules/cart/store/mutations';
import methodsActions from '@vue-storefront/core/modules/cart/store/actions/methodsActions';
import totalsActions from '@vue-storefront/core/modules/cart/store/actions/totalsActions';
import * as types from '@vue-storefront/core/modules/cart/store/mutation-types';

const mockEnvironment = { isOnline: true };

jest.mock('config', () => ({ cart: { synchronize: true, synchronize_totals: true } }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({
  currentStoreView: () => ({ tax: { defaultCountry: 'US' } })
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { error: () => () => {}, debug: () => () => {}, info: () => () => {} }
}));
jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  onlineHelper: { get isOnline () { return mockEnvironment.isOnline; } }
}));
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: {
    getShippingMethods: jest.fn(),
    setShippingInfo: jest.fn(),
    getTotals: jest.fn(),
    getPaymentMethods: jest.fn()
  }
}));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => {
  const helper = (name: string) => jest.requireActual(`@vue-storefront/core/modules/cart/helpers/${name}`);

  return {
    createOrderData: helper('createOrderData').default,
    createShippingInfoData: helper('createShippingInfoData').default,
    getAvailableShippingMethod: helper('getAvailableShippingMethod').getAvailableShippingMethod,
    preparePaymentMethodsToSync: helper('preparePaymentMethodsToSync').default,
    prepareShippingInfoForUpdateTotals: helper('prepareShippingInfoForUpdateTotals').default
  };
});
jest.mock('@vue-storefront/core/modules/cart/helpers/productsEquals', () => ({ __esModule: true, default: () => false }));

Vue.use(Vuex);

const flatRate = { carrier_code: 'flatrate', method_code: 'flatrate', amount: 10 };

function createTotals (qty = 1, coupon?: string) {
  return {
    base_grand_total: 10 * qty,
    base_tax_amount: 0,
    base_shipping_amount: 10,
    base_subtotal: 10 * qty,
    base_discount_amount: 0,
    quote_currency_code: 'USD',
    coupon_code: coupon,
    items: [{ item_id: 7, qty }]
  };
}

function createSaveResponse (qty = 1) {
  return { resultCode: 200, result: { totals: createTotals(qty), payment_methods: [{ code: 'braintree' }] } };
}

function createDeferred () {
  let resolve!: (value: unknown) => void;
  const promise = new Promise((_resolve) => { resolve = _resolve; });

  return { promise, resolve };
}

function createStore () {
  const isVirtualCart = Vue.observable({ value: false });
  const isBillingStepAhead = Vue.observable({ value: false });
  const replacePaymentMethods = jest.fn();
  const store = new Store<any>({
    modules: {
      cart: {
        namespaced: true,
        state: {
          cartItems: [],
          cartServerToken: 'quote',
          itemsAfterPlatformTotals: {},
          platformTotals: null,
          hasTotalsRefreshFailed: false,
          shippingMethodsLookupId: 0,
          shippingMethodsLookupContext: null,
          totalsSyncDepth: 0,
          totalsRefreshId: 0
        },
        getters: { ...cartGetters, isVirtualCart: () => isVirtualCart.value },
        mutations: cartMutations,
        actions: { ...methodsActions, ...totalsActions, clear: jest.fn() } as any
      },
      checkout: {
        namespaced: true,
        state: {
          shippingDetails: {
            country: 'US',
            city: 'New York',
            zipCode: '10001',
            streetAddress: '1 Main St',
            shippingCarrier: flatRate.carrier_code,
            shippingMethod: flatRate.method_code
          },
          shippingMethods: [flatRate]
        },
        getters: {
          getShippingDetails: state => state.shippingDetails,
          isBillingStepAhead: () => isBillingStepAhead.value,
          getPaymentDetails: () => ({ country: 'US', city: 'Albany' }),
          getShippingMethods: state => state.shippingMethods,
          getPaymentMethods: () => [],
          getNotServerPaymentMethods: () => []
        },
        mutations: {
          'checkout/UPDATE_PROP_VALUE' (state, [key, value]) { state.shippingDetails[key] = value; },
          setShippingMethods (state, methods) { state.shippingMethods = methods; }
        },
        actions: {
          replaceShippingMethods ({ commit }, methods) { commit('setShippingMethods', methods); },
          replacePaymentMethods
        }
      }
    }
  });

  return { store, isVirtualCart, isBillingStepAhead, replacePaymentMethods };
}

const refresh = (store: Store<any>, options = {}) =>
  store.dispatch('cart/syncTotals', { forceServerSync: true, ...options });
const isOutdated = (store: Store<any>): boolean => store.getters['cart/isShippingMethodsLookupOutdated'];
const savedRequest = () => jest.mocked(CartService.setShippingInfo).mock.calls[0][0];

describe('Cart totals refresh requests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockEnvironment.isOnline = true;
    jest.mocked(CartService.getShippingMethods).mockResolvedValue({ resultCode: 200, result: [flatRate] } as any);
    jest.mocked(CartService.setShippingInfo).mockResolvedValue(createSaveResponse() as any);
    jest.mocked(CartService.getPaymentMethods).mockResolvedValue({ resultCode: 200, result: [] } as any);
    jest.mocked(CartService.getTotals).mockResolvedValue({ resultCode: 200, result: createTotals() } as any);
  });

  it('sends one lookup and one save, and applies the payment methods of the save', async () => {
    const { store, replacePaymentMethods } = createStore();

    await expect(refresh(store)).resolves.toMatchObject({ resultCode: 200 });

    expect(CartService.getShippingMethods).toHaveBeenCalledTimes(1);
    expect(CartService.setShippingInfo).toHaveBeenCalledTimes(1);
    expect(CartService.getPaymentMethods).not.toHaveBeenCalled();
    expect(replacePaymentMethods).toHaveBeenCalledWith(
      expect.anything(),
      [expect.objectContaining({ code: 'braintree' })]
    );
    expect(savedRequest()).toMatchObject({ billingAddress: { city: 'Albany' }, shippingMethodCode: 'flatrate' });
  });

  it('loads the payment methods and totals without a save when there is no shipping method', async () => {
    const { store } = createStore();
    jest.mocked(CartService.getShippingMethods).mockResolvedValue({ resultCode: 200, result: [] } as any);

    await refresh(store);

    expect(CartService.getPaymentMethods).toHaveBeenCalledTimes(1);
    expect(CartService.getTotals).toHaveBeenCalledTimes(1);
    expect(CartService.setShippingInfo).not.toHaveBeenCalled();
  });

  it('saves a cart without physical items with only the country as its shipping address', async () => {
    const { store, isVirtualCart } = createStore();
    isVirtualCart.value = true;

    await store.dispatch('cart/fetchTotals');

    expect(savedRequest()).not.toHaveProperty('shippingMethodCode');
    expect(savedRequest()).not.toHaveProperty('shippingCarrierCode');
    expect(savedRequest().shippingAddress).toMatchObject({ countryId: 'US', city: '', postcode: '', street: ['', ''] });
    expect(savedRequest().billingAddress).toMatchObject({ city: 'Albany' });
  });

  // Coupon, gift card and other refreshes don't know which checkout step is open.
  it.each(['cart/fetchTotals', 'cart/syncTotals'])('leaves out the billing address before the Billing step: %s', async (action) => {
    const { store, isBillingStepAhead } = createStore();
    isBillingStepAhead.value = true;

    await store.dispatch(action, { forceServerSync: true });
    expect(savedRequest()).not.toHaveProperty('billingAddress');

    isBillingStepAhead.value = false;
    await store.dispatch(action, { forceServerSync: true });
    expect(jest.mocked(CartService.setShippingInfo).mock.calls[1][0]).toHaveProperty('billingAddress');
  });

  it('sends a submitted address also when no method was ever submitted', async () => {
    const { store } = createStore();
    store.state.checkout.shippingMethods = [];
    jest.mocked(CartService.setShippingInfo).mockResolvedValue({ resultCode: 404, result: 'No method' } as any);

    await store.dispatch('cart/fetchTotals');
    expect(CartService.setShippingInfo).not.toHaveBeenCalled();
    expect(CartService.getTotals).toHaveBeenCalledTimes(1);

    await expect(store.dispatch('cart/fetchTotals', { requiresSave: true })).resolves.toMatchObject({ resultCode: 404 });
    expect(CartService.setShippingInfo).toHaveBeenCalledTimes(1);
  });

  it('resolves with the error response of the save', async () => {
    const { store } = createStore();
    jest.mocked(CartService.setShippingInfo).mockResolvedValue({ resultCode: 400, result: 'Invalid' } as any);

    await expect(store.dispatch('cart/fetchTotals')).resolves.toMatchObject({ resultCode: 400, result: 'Invalid' });
  });

  it('throws on a network failure', async () => {
    const { store } = createStore();
    jest.mocked(CartService.setShippingInfo).mockRejectedValue(new Error('offline'));

    await expect(store.dispatch('cart/fetchTotals')).rejects.toThrow('offline');
  });

  it('resolves with nothing when offline', async () => {
    const { store } = createStore();
    mockEnvironment.isOnline = false;

    await expect(refresh(store)).resolves.toBeUndefined();
    expect(CartService.setShippingInfo).not.toHaveBeenCalled();
  });

  it('resolves with nothing when superseded before the save', async () => {
    const { store } = createStore();
    const lookup = createDeferred();
    jest.mocked(CartService.getShippingMethods).mockReturnValueOnce(lookup.promise as any);

    const superseded = refresh(store);
    await store.dispatch('cart/fetchTotals');
    lookup.resolve({ resultCode: 200, result: [flatRate] });

    await expect(superseded).resolves.toBeUndefined();
    expect(CartService.setShippingInfo).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['resolves with its response when superseded after the save was sent', false],
    ['resolves with nothing when the cart was replaced during the save', true]
  ])('%s', async (_, isCartReplaced) => {
    const { store } = createStore();
    const save = createDeferred();
    jest.mocked(CartService.setShippingInfo).mockReturnValueOnce(save.promise as any);

    const earlier = store.dispatch('cart/fetchTotals');
    await Vue.nextTick();
    if (isCartReplaced) {
      store.commit(`cart/${types.CART_LOAD_CART_SERVER_TOKEN}`, 'replacement');
    } else {
      await store.dispatch('cart/fetchTotals');
    }
    save.resolve(createSaveResponse(2));

    await expect(earlier).resolves.toEqual(isCartReplaced ? undefined : createSaveResponse(2));
  });

  describe('lookup outdated', () => {
    it('is not after a refresh, and is after a change of the address', async () => {
      const { store } = createStore();
      expect(isOutdated(store)).toBe(true);

      await refresh(store);
      expect(isOutdated(store)).toBe(false);

      store.state.checkout.shippingDetails.zipCode = '10002';
      expect(isOutdated(store)).toBe(true);
    });

    it.each([
      ['another quantity', createTotals(2)],
      ['a coupon', createTotals(1, 'SAVE')]
    ])('is after totals with %s arrive from a save or another tab', async (_, platformTotals) => {
      const { store } = createStore();
      await refresh(store);

      store.commit(`cart/${types.CART_UPD_TOTALS}`, {
        platformTotals,
        itemsAfterPlatformTotals: { 7: platformTotals.items[0] }
      });

      expect(isOutdated(store)).toBe(true);
    });

    it.each([
      ['lookup', 'cart/syncTotals', 'getShippingMethods', { resultCode: 200, result: [flatRate] }],
      ['save', 'cart/syncTotals', 'setShippingInfo', createSaveResponse(2)]
    ])('is after another tab changed the cart while the %s was pending', async (_, action, request, answer) => {
      const { store } = createStore();
      await refresh(store);
      const response = createDeferred();
      jest.mocked(CartService[request as 'setShippingInfo']).mockReturnValueOnce(response.promise as any);
      const pending = store.dispatch(action, { forceServerSync: true });
      await new Promise(_resolve => setTimeout(_resolve));

      // The other tab's totals arrive through localStorage.
      const platformTotals = createTotals(2);
      store.commit(`cart/${types.CART_UPD_TOTALS}`, {
        platformTotals,
        itemsAfterPlatformTotals: { 7: platformTotals.items[0] }
      });
      // The save that follows a lookup is answered for the changed cart.
      jest.mocked(CartService.setShippingInfo).mockResolvedValue(createSaveResponse(2) as any);
      response.resolve(answer);
      await pending;

      expect(isOutdated(store)).toBe(true);
    });

    it('keeps the quantity and totals of another tab when a late save answers with the old ones', async () => {
      const { store } = createStore();
      store.commit(`cart/${types.CART_LOAD_CART}`, [{ server_item_id: 7, qty: 1 }]);
      await refresh(store);
      const response = createDeferred();
      jest.mocked(CartService.setShippingInfo).mockReturnValueOnce(response.promise as any);
      const pending = store.dispatch('cart/fetchTotals', { requiresSave: true });
      await new Promise(_resolve => setTimeout(_resolve));

      // The other tab's cart and totals arrive through localStorage.
      const platformTotals = createTotals(2);
      store.commit(`cart/${types.CART_LOAD_CART}`, [{ server_item_id: 7, qty: 2 }]);
      store.commit(`cart/${types.CART_UPD_TOTALS}`, {
        platformTotals,
        itemsAfterPlatformTotals: { 7: platformTotals.items[0] }
      });
      response.resolve(createSaveResponse(1));

      await expect(pending).resolves.toMatchObject({ resultCode: 200 });
      expect(store.state.cart.cartItems[0].qty).toBe(2);
      expect(store.state.cart.platformTotals).toEqual(platformTotals);
      expect(isOutdated(store)).toBe(true);
    });

    it('is after a save without a lookup changes the quantity', async () => {
      const { store } = createStore();
      await refresh(store);
      jest.mocked(CartService.setShippingInfo).mockResolvedValue(createSaveResponse(2) as any);

      await store.dispatch('cart/fetchTotals');

      expect(isOutdated(store)).toBe(true);
    });

    it('is after a failed save, until another lookup starts', async () => {
      const { store } = createStore();
      await refresh(store);
      jest.mocked(CartService.setShippingInfo).mockResolvedValue({ resultCode: 500, result: 'error' } as any);
      await store.dispatch('cart/fetchTotals');
      expect(isOutdated(store)).toBe(true);

      const lookup = createDeferred();
      jest.mocked(CartService.getShippingMethods).mockReturnValueOnce(lookup.promise as any);
      const pending = store.dispatch('cart/syncShippingMethods', { forceServerSync: true });

      expect(isOutdated(store)).toBe(false);

      lookup.resolve({ resultCode: 500, result: 'error' });
      await pending;
      expect(isOutdated(store)).toBe(true);
    });

    it('follows the latest of two lookups', async () => {
      const { store } = createStore();
      const earlier = createDeferred();
      jest.mocked(CartService.getShippingMethods).mockReturnValueOnce(earlier.promise as any);
      const superseded = store.dispatch('cart/syncShippingMethods', { forceServerSync: true });

      await store.dispatch('cart/syncShippingMethods', { forceServerSync: true });
      earlier.resolve({ resultCode: 500, result: 'error' });
      await superseded;

      expect(isOutdated(store)).toBe(false);
    });
  });
});
