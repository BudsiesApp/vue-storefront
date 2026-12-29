import Vue from 'vue';
import Vuex, { Store } from 'vuex';
import { CartService } from '@vue-storefront/core/data-resolver';
import connectActions from '../../../store/actions/connectActions';
import itemActions from '../../../store/actions/itemActions';
import mergeActions from '../../../store/actions/mergeActions';
import productActions from '../../../store/actions/productActions';
import quantityActions from '../../../store/actions/quantityActions';
import synchronizeActions from '../../../store/actions/synchronizeActions';
import totalsActions from '../../../store/actions/totalsActions';
import cartGetters from '../../../store/getters';
import { cartStore } from '../../../store';
import cartMutations from '../../../store/mutations';

jest.mock('config', () => ({ cart: { synchronize: true, serverMergeByDefault: true }, stock: {}, products: {}, entities: {} }));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { info: () => () => {}, debug: () => () => {}, error: () => () => {}, log: () => () => {}, warn: () => () => {} }
}));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: { init: jest.fn() }, getStorageName: () => 'test' }));
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: { getItems: jest.fn(), getTotals: jest.fn(), updateItem: jest.fn(), deleteItem: jest.fn(), mergeGuestAndCustomer: jest.fn(), getCartToken: jest.fn() }
}));
jest.mock('../../../store/actions', () => ({}));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  productsEquals: jest.requireActual('../../../helpers/productsEquals').default,
  prepareProductsToAdd: (product) => [product],
  validateProduct: () => [],
  createCartItemForUpdate: jest.requireActual('../../../helpers/createCartItemForUpdate').default,
  prepareShippingInfoForUpdateTotals: jest.requireActual('../../../helpers/prepareShippingInfoForUpdateTotals').default,
  createDiffLog: () => new (jest.requireActual('../../../helpers/createDiffLog').DiffLog)(),
  notifications: { createNotifications: () => [], productAddedToCart: () => ({}), productQuantityUpdated: () => ({}) }
}));
jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  once: jest.fn(),
  onlineHelper: { isOnline: true },
  calcItemsHmac: jest.requireActual('@vue-storefront/core/helpers/calc-items-hmac').calcItemsHmac
}));
jest.mock('src/modules/customization-system', () => ({ isEmailCustomization: () => false, isFileUploadValue: () => false, getCartItemExtensionAttributes: () => ({}) }));
jest.mock('src/modules/shared', () => ({
  getProductOptions: jest.requireActual('src/modules/shared/helpers/get-product-options.function').getProductOptions
}));

Vue.use(Vuex);

export function createServerItem (id: number, sku: string, data: Record<string, any> = {}) {
  return { item_id: id, sku, qty: 1, quote_id: 'quote', product_type: 'simple', ...data };
}

/**
 * Runs the real cart actions together against a simulated Magento cart and product search.
 * Import this file first in a test, because it also registers the module mocks.
 */
export function createCartHarness () {
  const catalog: Record<string, any> = {
    simple: { sku: 'simple', name: 'Simple', type_id: 'simple' },
    bundle: { sku: 'bundle', name: 'Bundle', type_id: 'bundle' },
    other: { sku: 'other', name: 'Other', type_id: 'simple' }
  };
  const harness = {
    isSearchDown: false,
    pendingSearch: undefined as Promise<void> | undefined,
    failingSkus: [] as string[],
    catalog,
    magentoItems: [] as any[],
    syncTotals: jest.fn(),
    store: undefined as unknown as Store<any>,
    cartItems: () => harness.store.getters['cart/getCartItems'],
    deletedIds: () => jest.mocked(CartService.deleteItem).mock.calls.map(([, item]) => item.item_id),
    pull: () => harness.store.dispatch('cart/pullServerCart', true),
    add: (productToAdd: Record<string, any>) => harness.store.dispatch('cart/addItem', { productToAdd }),
    forceSync: () => harness.store.dispatch('cart/sync', { forceSync: true, forceClientState: true }),
    changeQuantity: (sku: string, qty: number) => harness.store.dispatch('cart/editItem', {
      product: { ...harness.cartItems().find(item => item.sku === sku), qty },
      forceClientState: true,
      waitForTotalsUpdate: true
    }),
    async pullWhileSearchIsDown () {
      harness.isSearchDown = true;
      await harness.pull();
      harness.isSearchDown = false;
    }
  };

  function search (skus: string[], commit): any[] {
    // OpenSearch rejects a batch that contains an undefined SKU
    if (harness.isSearchDown || skus.some(sku => !sku || harness.failingSkus.includes(sku))) throw new Error('search failed');
    const items = skus.filter(sku => catalog[sku]).map(sku => ({ ...catalog[sku] }));
    items.forEach(item => commit('loaded', item));
    return items;
  }

  jest.mocked(CartService.getItems).mockImplementation(async () => ({ resultCode: 200, result: JSON.parse(JSON.stringify(harness.magentoItems)) }) as any);
  jest.mocked(CartService.updateItem).mockImplementation(async (_, item: any) => {
    let magentoItem = harness.magentoItems.find(({ item_id }) => item_id === item.item_id);
    if (!magentoItem) {
      magentoItem = createServerItem(100, item.sku);
      harness.magentoItems.push(magentoItem);
    }
    magentoItem.qty = item.qty;
    return { resultCode: 200, result: { ...magentoItem } } as any;
  });
  jest.mocked(CartService.deleteItem).mockImplementation(async (_, { item_id }: any) => {
    harness.magentoItems = harness.magentoItems.filter(item => item.item_id !== item_id);
    return { resultCode: 200, result: true } as any;
  });

  harness.store = new Vuex.Store({ modules: {
    user: { namespaced: true, getters: { getUserToken: () => 'user', getToken: () => 'user' } },
    checkout: {
      namespaced: true,
      state: { shippingDetails: {}, paymentDetails: {} },
      getters: { isUserInCheckout: () => false, getSuccessOrderData: () => undefined },
      actions: { setModifiedAt: () => {}, updatePropValue: () => {}, updatePaymentDetails: () => {} }
    },
    stock: { namespaced: true, actions: { queueCheck: () => ({ status: 'ok' }) } },
    product: {
      namespaced: true,
      state: () => ({ bySku: {} }),
      getters: { getProductBySkuDictionary: state => state.bySku },
      mutations: { loaded: (state, product) => Vue.set(state.bySku, product.sku, product) },
      actions: {
        findProducts: async ({ commit }, { query }) => {
          await harness.pendingSearch;
          const [filter] = query.getAppliedFilters();
          return { items: search(filter.value.in || [filter.value.eq], commit) };
        },
        single: async ({ commit }, { options }) => search([options.sku], commit)[0] || null
      }
    },
    cart: {
      namespaced: true,
      state: { ...(cartStore.state as () => any)(), cartServerToken: 'quote' },
      getters: cartGetters,
      mutations: cartMutations,
      actions: {
        ...connectActions, ...itemActions, ...mergeActions, ...productActions, ...quantityActions, ...synchronizeActions, ...totalsActions,
        syncTotals: harness.syncTotals, applyPendingCouponInCartTransaction: () => {}
      }
    }
  } });

  return harness;
}
