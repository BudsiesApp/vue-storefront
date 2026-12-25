import Vue from 'vue';
import Vuex, { Store } from 'vuex';

import { CartService } from '@vue-storefront/core/data-resolver';
import rootStore from '@vue-storefront/core/store';
import { cartStore } from '../../../store';
import { cartCacheHandlerPlugin } from '../../../helpers/cartCacheHandler';
import { getItemsFromStorage } from '../../../helpers/get-local-storage-items.function';
import { localStorageSynchronizationFactory } from '../../../../../../src/modules/shared/helpers/local-storage-synchronization.factory';

jest.mock('src/modules/shared/helpers/check-multi-store-local-storage-key.function', () => ({
  checkMultiStoreLocalStorageKey: (key: string, path: string) => key === `shop/${path}`
}));

jest.mock('config', () => ({
  cart: { synchronize_totals: true },
  stock: { allowOutOfStockInCart: true },
  tax: { defaultCountry: 'US' },
  orders: {},
  queues: { maxCartBypassAttempts: 1 },
  useZeroPriceProduct: true,
  budsies: { endpoint: '/test' }
}));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $emit: jest.fn(), $emitFilter: jest.fn() }
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { log: () => () => {}, info: () => () => {}, debug: () => () => {}, warn: () => () => {}, error: () => () => {} }
}));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: { get: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/sync', () => ({ TaskQueue: { execute: jest.fn() } }));
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: {
    getItems: jest.fn(),
    updateItem: jest.fn(),
    deleteItem: jest.fn(),
    getCartToken: jest.fn(),
    getTotals: jest.fn(),
    mergeGuestAndCustomer: jest.fn(),
    applyCoupon: jest.fn(),
    getPaymentMethods: jest.fn(),
    getShippingMethods: jest.fn()
  }
}));
jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  onlineHelper: { isOnline: true },
  processURLAddress: (url: string) => url,
  PriceHelper: {}
}));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  calculateTotals: () => [{ code: 'calculated' }],
  createOrderData: () => ({ country: 'US' }),
  createShippingInfoData: () => ({}),
  getAvailableShippingMethod: () => undefined,
  preparePaymentMethodsToSync: () => ({ uniqueBackendMethods: [], paymentMethods: [] }),
  prepareShippingInfoForUpdateTotals: jest.requireActual('../../../helpers/prepareShippingInfoForUpdateTotals').default
}));
jest.mock('@vue-storefront/core/modules/cart/helpers/optimizeProduct', () => ({
  __esModule: true,
  default: (product: any) => ({ ...product })
}));
jest.mock('@vue-storefront/core/store', () => ({ __esModule: true, default: {} }));
jest.mock('@vue-storefront/core/app', () => ({ router: { push: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: jest.fn(), currentStoreView: () => ({ tax: { defaultCountry: 'US' } }) }));
jest.mock('src/modules/shared', () => ({
  getProductOptions: jest.requireActual('src/modules/shared/helpers/get-product-options.function').getProductOptions,
  parseLocalStorageValue: (value: string) => {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  },
  CartEvents: {}
}));
jest.mock('src/modules/customization-system', () => ({
  getCartItemExtensionAttributes: (item: any) => item.extension_attributes,
  isEmailCustomization: () => false,
  isFileUploadValue: () => false
}));

Vue.use(Vuex);

export const api = CartService as unknown as Record<keyof typeof CartService, jest.Mock>;

export const CART_ID = 'quote';
export const NEW_CART_ID = 'new-quote';

export function ok (result: unknown) {
  return { resultCode: 200, result };
}

export function failure (result: string, resultCode = 500) {
  return { resultCode, result };
}

export const cartNotFound = failure('No such entity with cartId = 1', 404);

export function deferred<T = any> () {
  let settle!: (value: T) => void;
  let fail!: (error: unknown) => void;
  const promise = new Promise<T>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });

  return { promise, resolve: settle, reject: fail };
}

/** Runs pending microtasks. No test waits on real time. */
export async function settle (): Promise<void> {
  for (let i = 0; i < 200; i++) {
    await null;
  }
}

/** A product as it is added from the catalog */
export function product (sku: string, extra: Record<string, unknown> = {}): any {
  return { sku, name: sku, qty: 1, price_incl_tax: 10, ...extra };
}

export function plushie (id: string, extra: Record<string, unknown> = {}): any {
  return product('plushie_bundle', {
    is_custom_product: true,
    extension_attributes: { plushie_id: id, customization_state: [{ customization_id: 'c', value: 'v' }] },
    ...extra
  });
}

/** A confirmed cart line */
export function line (sku: string, id: number, extra: Record<string, unknown> = {}): any {
  return { ...product(sku), server_item_id: id, server_cart_id: CART_ID, product_option: { extension_attributes: {} }, ...extra };
}

export function serverItem (sku: string, id: number, qty = 1, extra: Record<string, unknown> = {}): any {
  return { sku, item_id: id, quote_id: CART_ID, qty, product_type: 'simple', name: sku, ...extra };
}

export function plushieServerItem (plushieId: string, id: number, qty = 1): any {
  return serverItem('plushie_bundle', id, qty, {
    product_type: 'bundle',
    sku: 'plushie_bundle-choice',
    extension_attributes: { plushie_id: plushieId, customization_state: [{ customization_id: 'c', value: 'v' }] }
  });
}

export function totals (items: { item_id: number, qty: number }[], grandTotal = 100) {
  return {
    base_grand_total: grandTotal,
    grand_total: grandTotal,
    base_tax_amount: 0,
    base_shipping_amount: 0,
    base_subtotal: grandTotal,
    base_discount_amount: 0,
    quote_currency_code: 'USD',
    items
  };
}

export function setStored (path: string, value: unknown) {
  localStorage.setItem(`shop/cart/${path}`, typeof value === 'string' ? value : JSON.stringify(value));
}

/** What another tab does: writes the storage, which raises the storage event in this tab */
export function receive (path: string, value: unknown) {
  setStored(path, value);
  window.dispatchEvent(new StorageEvent('storage', { key: `shop/cart/${path}` }));
}

export function storedTotals (items: { item_id: number, qty: number }[], grandTotal: number, cartId = CART_ID) {
  return {
    cartId,
    platformTotals: totals(items, grandTotal),
    platformTotalSegments: [{ code: 'grand_total', value: grandTotal }],
    itemsAfterPlatformTotals: Object.fromEntries(items.map((item) => [item.item_id, item]))
  };
}

// Only the latest store of a test listens to the storage
let storageSync: ReturnType<typeof localStorageSynchronizationFactory> | undefined;

export interface TestStoreOptions {
  items?: any[],
  token?: string | null,
  catalog?: any[],
  userToken?: string
}

export function createCartStore ({ items = [], token = CART_ID, catalog, userToken }: TestStoreOptions = {}) {
  const notifications = jest.fn();
  const findProducts = jest.fn(async () => ({ items: catalog ?? [] }));
  const getProductVariant = jest.fn((_, { serverItem }) => product(serverItem.sku));
  const catalogModule = { dictionary: Object.create(null) };
  const cartState = {
    ...(cartStore.state as () => any)(),
    cartItems: items,
    cartServerToken: token,
    cartIsLoaded: true,
    isLocalDataLoaded: true
  };
  const store: Store<any> = new Store<any>({
    modules: {
      cart: { ...cartStore, state: cartState },
      user: { namespaced: true, getters: { getUserToken: () => userToken, getToken: () => userToken } },
      checkout: {
        namespaced: true,
        getters: {
          getShippingDetails: () => ({}),
          getShippingMethods: () => [],
          getPaymentMethods: () => [],
          getPaymentDetails: () => ({})
        }
      },
      stock: { namespaced: true, actions: { queueCheck: () => ({ status: 'volatile' }) } },
      notification: { namespaced: true, actions: { spawnNotification: (_, payload) => notifications(payload) } },
      product: {
        namespaced: true,
        state: catalogModule,
        getters: { getProductBySkuDictionary: state => state.dictionary },
        actions: {
          findProducts: async ({ state }) => {
            const response = await (findProducts as any)();
            response.items.forEach((item: any) => Vue.set(state.dictionary, item.sku, item));

            return response;
          }
        }
      }
    },
    actions: {}
  });

  // Methods of the checkout are not a part of the cart behavior under test
  store.hotUpdate({
    modules: {
      cart: {
        ...cartStore,
        state: cartState,
        actions: { ...(cartStore.actions as any), pullMethods: () => {}, getProductVariant }
      }
    }
  });

  // By default the totals describe the current lines
  api.getTotals.mockImplementation(async () => {
    // Like a server, answers after the sent or read lines are known to the store
    for (let i = 0; i < 40; i++) {
      await null;
    }

    return ok(totals(store.state.cart.cartItems.map(({ server_item_id: id, qty }) => ({ item_id: id, qty }))));
  });

  // Changes from other tabs go to the application store
  Object.assign(rootStore, { commit: store.commit, dispatch: store.dispatch, state: store.state });
  storageSync?.removeStorageEventListener();
  storageSync = localStorageSynchronizationFactory(getItemsFromStorage, cartCacheHandlerPlugin);

  return { store, state: store.state.cart, notifications, findProducts, getProductVariant, storageSync };
}

/** `update` saves what was sent. Every write of a custom product gets a new item ID, like in Magento. */
export function acceptWrites (firstId = 100) {
  let nextId = firstId;

  api.updateItem.mockImplementation(async (token, cartItem) => ok({
    ...cartItem,
    item_id: cartItem.extension_attributes?.plushie_id || !cartItem.item_id ? nextId++ : cartItem.item_id,
    quote_id: token,
    product_type: 'simple'
  }));
}

export function sentItems () {
  return api.updateItem.mock.calls.map(([, cartItem]) => cartItem);
}

export function setupApi () {
  jest.resetAllMocks();
  acceptWrites();
  api.deleteItem.mockResolvedValue(ok(true));
  api.getItems.mockResolvedValue(ok([]));
  api.getCartToken.mockResolvedValue(ok(CART_ID));
}
