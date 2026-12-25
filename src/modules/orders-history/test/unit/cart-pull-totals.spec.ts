import Vue from 'vue';
import Vuex from 'vuex';
import { CartService } from '@vue-storefront/core/data-resolver';
import { cartStore } from '@vue-storefront/core/modules/cart/store';
import cartMutations from '@vue-storefront/core/modules/cart/store/mutations';
import { TaskQueue } from '@vue-storefront/core/lib/sync';
import { actions as ordersHistoryActions } from '../../store/actions';
import ordersHistoryMutations from '../../store/mutations';
import { REORDER_ITEM } from '../../types/store/actions';

jest.mock('config', () => ({ budsies: { endpoint: '/test' }, cart: { synchronize_totals: true }, queues: {}, entities: {} }));
jest.mock('@vue-storefront/core/store', () => ({ __esModule: true, default: {} }));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/app', () => ({ router: {} }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: (s: string) => s }));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { info: () => () => {}, debug: () => () => {}, error: () => () => {} }
}));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({}));
jest.mock('@vue-storefront/core/lib/sync', () => ({ TaskQueue: { execute: jest.fn() } }));
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: { getTotals: jest.fn(), getItems: jest.fn(), getCartToken: jest.fn(), mergeGuestAndCustomer: jest.fn() }
}));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  createOrderData: () => ({ country: 'US' }), createShippingInfoData: () => ({}), getAvailableShippingMethod: () => undefined,
  prepareShippingInfoForUpdateTotals: jest.requireActual('@vue-storefront/core/modules/cart/helpers/prepareShippingInfoForUpdateTotals').default,
  calculateTotals: () => []
}));
jest.mock('@vue-storefront/core/modules/cart/helpers/productChecksum', () => ({ __esModule: true, default: () => 'checksum' }));
jest.mock('@vue-storefront/core/modules/cart/helpers/productsEquals', () => ({ __esModule: true, default: (a, b) => a.sku === b.sku }));
jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false, onlineHelper: { isOnline: true }, processURLAddress: (url: string) => url
}));
jest.mock('src/modules/shared', () => ({ getProductOptions: () => ({}) }));
jest.mock('src/modules/customization-system', () => ({}));
jest.mock('storefront-query-builder', () => ({ SearchQuery: class { public applyFilter () { return this; } } }));

Vue.use(Vuex);

it.each(['guest merge', 'empty-cache login', 'reorder'])('applies one methods/totals chain after %s', async flow => {
  jest.clearAllMocks();
  const pullMethods = jest.fn();
  const store = new Vuex.Store({ modules: {
    user: { namespaced: true, getters: { getUserToken: () => 'test-user', getToken: () => 'test-user' } },
    checkout: { namespaced: true, getters: { getShippingDetails: () => ({}), getShippingMethods: () => [] } },
    orders: { namespaced: true, state: { isReorderingItem: false }, actions: ordersHistoryActions, mutations: ordersHistoryMutations },
    product: {
      namespaced: true,
      getters: { getProductBySkuDictionary: () => ({}) },
      actions: { findProducts: () => ({ items: [{ sku: 'old' }] }) }
    },
    cart: {
      namespaced: true,
      state: {
        ...(cartStore.state as () => any)(),
        cartItems: flow === 'empty-cache login' ? [] : [{ sku: 'old', qty: 1, server_item_id: 3 }],
        cartServerToken: flow === 'empty-cache login' ? null : 'old-quote',
        cartServerLastTotalsSyncDate: 1, platformTotals: { base_grand_total: 20 }
      },
      getters: cartStore.getters, mutations: cartMutations,
      actions: {
        ...(cartStore.actions as any),
        getProductVariant: (_, { serverItem }) => ({ sku: serverItem.sku }),
        pullMethods
      }
    }
  } });
  jest.mocked(TaskQueue.execute).mockResolvedValue({ resultCode: 200 } as any);
  const totals = { base_grand_total: 70, base_tax_amount: 0, base_shipping_amount: 0, base_subtotal: 70, base_discount_amount: 0, quote_currency_code: 'USD', coupon_code: 'SAVE', items: [{ item_id: 7, qty: 2 }] };
  jest.mocked(CartService.mergeGuestAndCustomer).mockResolvedValue({ resultCode: 200, result: 'current-quote' } as any);
  jest.mocked(CartService.getCartToken).mockResolvedValue({ resultCode: 200, result: 'current-quote' } as any);
  jest.mocked(CartService.getItems).mockResolvedValue({ resultCode: 200, result: [{ sku: 'restored', item_id: 7, qty: 2 }] } as any);
  jest.mocked(CartService.getTotals).mockResolvedValue({ resultCode: 200, result: totals } as any);

  if (flow === 'reorder') await store.dispatch(`orders/${REORDER_ITEM}`, { orderItemId: 7 });
  else await store.dispatch('cart/mergeGuestAndCustomer');

  expect(CartService.getItems).toHaveBeenCalledTimes(1);
  expect(pullMethods).toHaveBeenCalledTimes(1);
  expect(CartService.getTotals).toHaveBeenCalledTimes(1);
  expect(store.getters['cart/getCartItems']).toMatchObject([{ sku: 'restored', qty: 2 }]);
  expect(store.getters['cart/getCoupon']).toMatchObject({ code: 'SAVE' });
});
