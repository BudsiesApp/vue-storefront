import Vue from 'vue';
import Vuex, { Store } from 'vuex';
import { CartService } from '@vue-storefront/core/data-resolver';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { CART_LOAD_CART_SERVER_TOKEN } from '@vue-storefront/core/modules/cart/store/mutation-types';
import cartMutations from '@vue-storefront/core/modules/cart/store/mutations';
import methodsActions from '@vue-storefront/core/modules/cart/store/actions/methodsActions';
import totalsActions from '@vue-storefront/core/modules/cart/store/actions/totalsActions';

jest.mock('@vue-storefront/core/store', () => ({ state: { config: {} } }));
jest.mock('config', () => ({}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({
  currentStoreView: jest.fn(() => ({ tax: { defaultCountry: 'US' } }))
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: {
    debug: jest.fn(() => () => {}),
    info: jest.fn(() => () => {}),
    error: jest.fn(() => () => {})
  }
}));
jest.mock('@vue-storefront/core/helpers', () => ({ once: jest.fn() }));
jest.mock('@vue-storefront/core/modules/cart/helpers/productsEquals', () => jest.fn());
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: { getPaymentMethods: jest.fn(), setShippingInfo: jest.fn() }
}));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  createOrderData: jest.requireActual('@vue-storefront/core/modules/cart/helpers/createOrderData').default,
  createShippingInfoData: jest.requireActual('@vue-storefront/core/modules/cart/helpers/createShippingInfoData').default,
  getAvailableShippingMethod: jest.requireActual('@vue-storefront/core/modules/cart/helpers/getAvailableShippingMethod').getAvailableShippingMethod,
  preparePaymentMethodsToSync: jest.requireActual('@vue-storefront/core/modules/cart/helpers/preparePaymentMethodsToSync').default
}));

Vue.use(Vuex);

const flatRate = { carrier_code: 'flatrate', method_code: 'flatrate' };
const cartNotFound = { resultCode: 404, result: 'No such entity with cartId = requested-cart' };
const clear = jest.fn();

function createStore (paymentCountry?: string): Store<any> {
  return new Vuex.Store({
    modules: {
      cart: {
        namespaced: true,
        state: {
          cartServerToken: 'requested-cart',
          isPaymentMethodsSyncing: false,
          isTotalsSyncing: false
        },
        getters: {
          canUpdateMethods: () => true,
          isTotalsSyncRequired: () => false,
          getCartToken: (state) => state.cartServerToken
        },
        mutations: cartMutations,
        actions: {
          syncPaymentMethods: methodsActions.syncPaymentMethods,
          getTotals: totalsActions.getTotals,
          clear
        }
      },
      checkout: {
        namespaced: true,
        state: { paymentMethods: [{ code: 'current' }] },
        getters: {
          getPaymentDetails: () => ({ country: paymentCountry }),
          getShippingDetails: () => ({ country: 'US' }),
          getShippingMethods: () => [flatRate],
          getPaymentMethods: (state) => state.paymentMethods,
          getNotServerPaymentMethods: () => []
        },
        mutations: {
          setPaymentMethods (state, paymentMethods) {
            state.paymentMethods = paymentMethods;
          }
        },
        actions: {
          replacePaymentMethods ({ commit }, paymentMethods) {
            commit('setPaymentMethods', paymentMethods);
          }
        }
      }
    }
  });
}

describe.each([
  {
    path: 'shipping information',
    paymentCountry: 'US',
    request: CartService.setShippingInfo as jest.Mock,
    success: { resultCode: 200, result: { payment_methods: [{ code: 'late' }] } }
  },
  {
    path: 'payment methods',
    paymentCountry: undefined,
    request: CartService.getPaymentMethods as jest.Mock,
    success: { resultCode: 200, result: [{ code: 'late' }] }
  }
])('Cart syncPaymentMethods through the $path request', ({ paymentCountry, request, success }) => {
  let store: Store<any>;
  let respond: (task: unknown) => void;
  let sync: Promise<unknown>;
  let emit: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    emit = jest.spyOn(EventBus, '$emit');
    request.mockReturnValueOnce(new Promise((resolve) => { respond = resolve; }));
    store = createStore(paymentCountry);
    sync = store.dispatch('cart/syncPaymentMethods', { forceServerSync: true });
  });

  afterEach(() => {
    emit.mockRestore();
  });

  it.each([
    ['cart-not-found', cartNotFound],
    ['successful', success]
  ])('ignores a late %s response of a replaced cart', async (_, task) => {
    expect(request).toHaveBeenCalledTimes(1);
    store.commit(`cart/${CART_LOAD_CART_SERVER_TOKEN}`, 'current-cart');
    respond(task);
    await sync;

    expect(clear).not.toHaveBeenCalled();
    expect(store.state.checkout.paymentMethods).toEqual([{ code: 'current' }]);
    expect(emit).not.toHaveBeenCalledWith('set-unique-payment-methods', expect.anything());
    expect(store.state.cart.isPaymentMethodsSyncing).toBe(false);
  });

  it('clears the current cart when it is not found', async () => {
    respond(cartNotFound);
    await sync;

    expect(clear).toHaveBeenCalledTimes(1);
    expect(store.state.cart.isPaymentMethodsSyncing).toBe(false);
  });

  it('applies the payment methods of the current cart', async () => {
    respond(success);
    await sync;

    expect(store.state.checkout.paymentMethods).toEqual([{ code: 'late', is_server_method: true }]);
  });
});
