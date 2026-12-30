import Vue from 'vue';
import Vuex, { Store } from 'vuex';
import { CartService } from '@vue-storefront/core/data-resolver';
import { ProductService } from '@vue-storefront/core/data-resolver/ProductService';
import { cartStore } from '../../../store';

jest.mock('config', () => ({ cart: { synchronize_totals: true }, stock: {}, products: {}, entities: {}, queues: {} }));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { info: () => () => {}, debug: () => () => {}, error: () => () => {}, log: () => () => {}, warn: () => () => {} }
}));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: { init: jest.fn() }, getStorageName: () => 'test' }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: (route: string) => route, currentStoreView: () => ({}) }));
jest.mock('@vue-storefront/core/app', () => ({ router: {} }));
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: { getItems: jest.fn(), getTotals: jest.fn(), updateItem: jest.fn(), deleteItem: jest.fn(), mergeGuestAndCustomer: jest.fn(), getCartToken: jest.fn() }
}));
jest.mock('@vue-storefront/core/data-resolver/ProductService', () => ({ ProductService: { getProducts: jest.fn(), getProductByKey: jest.fn() } }));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  calculateTotals: () => [],
  prepareShippingInfoForUpdateTotals: jest.requireActual('../../../helpers/prepareShippingInfoForUpdateTotals').default
}));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false, once: jest.fn(), onlineHelper: { isOnline: true }, PriceHelper: {} }));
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
    simple: { id: 1, sku: 'simple', name: 'Simple', type_id: 'simple' },
    bundle: { id: 2, sku: 'bundle', name: 'Bundle', type_id: 'bundle' },
    other: { id: 3, sku: 'other', name: 'Other', type_id: 'simple' }
  };
  /** Configured parents, as `product/single` resolves them for a child SKU */
  const configured: Record<string, any> = {};
  const harness = {
    isSearchDown: false,
    catalog,
    configured,
    magentoItems: [] as any[],
    store: undefined as unknown as Store<any>,
    cartItems: () => harness.store.getters['cart/getCartItems'],
    deletedIds: () => jest.mocked(CartService.deleteItem).mock.calls.map(([, item]) => item.item_id),
    pull: () => harness.store.dispatch('cart/pullServerCart'),
    add: (productToAdd: Record<string, any>) => harness.store.dispatch('cart/addItem', { productToAdd }),
    // The follow-up of a change runs in the background
    settle: () => new Promise(resolve => setTimeout(resolve)),
    changeQuantity: (sku: string, qty: number) => harness.store.dispatch('cart/editItem', {
      product: { ...harness.cartItems().find(item => item.sku === sku), qty },
      waitForTotalsUpdate: true
    }),
    getTotals: () => ({ resultCode: 200, result: {
      base_grand_total: 10, base_tax_amount: 0, base_shipping_amount: 0, base_subtotal: 10, base_discount_amount: 0, quote_currency_code: 'USD',
      items: harness.magentoItems.map(({ item_id, qty }) => ({ item_id, qty }))
    } }) as any,
    async pullWhileSearchIsDown () {
      harness.isSearchDown = true;
      await harness.pull();
      harness.isSearchDown = false;
    }
  };

  function search (skus: string[], commit): any[] {
    // OpenSearch rejects a batch that contains an undefined SKU
    if (harness.isSearchDown || skus.some(sku => !sku)) throw new Error('search failed');
    const items = skus.filter(sku => catalog[sku]).map(sku => ({ ...catalog[sku] }));
    items.forEach(item => commit('loaded', item));
    return items;
  }

  jest.mocked(ProductService.getProducts).mockImplementation(async ({ query }) => (
    { items: search([query.getAppliedFilters()[0].value.eq], () => {}) }
  ) as any);
  jest.mocked(ProductService.getProductByKey).mockImplementation(async ({ options }) => search([options.sku], () => {})[0] || null);
  jest.mocked(CartService.getItems).mockImplementation(async () => ({ resultCode: 200, result: JSON.parse(JSON.stringify(harness.magentoItems)) }) as any);
  jest.mocked(CartService.getTotals).mockImplementation(async () => harness.getTotals());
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
    stock: { namespaced: true, actions: { queueCheck: () => ({ status: 'ok' }) } },
    notification: { namespaced: true, actions: { spawnNotification: () => {} } },
    product: {
      namespaced: true,
      state: () => ({ bySku: {} }),
      getters: { getProductBySkuDictionary: state => state.bySku },
      mutations: { loaded: (state, product) => Vue.set(state.bySku, product.sku, product) },
      actions: {
        findProducts: async ({ commit }, { query }) => {
          const [filter] = query.getAppliedFilters();
          return { items: search(filter.value.in || [filter.value.eq], commit) };
        },
        single: async ({ commit }, { options }) => {
          const [found] = search([options.sku], commit);
          return harness.configured[options.childSku] ? { ...harness.configured[options.childSku] } : found || null;
        }
      }
    },
    cart: {
      ...cartStore,
      state: { ...(cartStore.state as () => any)(), cartServerToken: 'quote' },
      actions: {
        ...(cartStore.actions as any),
        syncTotals: ({ dispatch }) => dispatch('overrideServerTotals', {})
      }
    }
  } });

  return harness;
}
