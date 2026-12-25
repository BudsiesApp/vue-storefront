import Vue from 'vue';
import Vuex, { Store } from 'vuex';
import VueGtm from '@gtm-support/vue2-gtm';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { CartService } from '@vue-storefront/core/data-resolver';
import { cartHooks } from '@vue-storefront/core/modules/cart/hooks';
import { cartStore } from '@vue-storefront/core/modules/cart/store';
import * as cartMutationTypes from '@vue-storefront/core/modules/cart/store/mutation-types';
import type CartItem from '@vue-storefront/core/modules/cart/types/CartItem';
import ServerError from 'src/modules/shared/types/server-error';
import fillProductWithAdditionalFields from 'src/modules/budsies/helpers/fill-product-with-additional-fields.function';

import EventBusListener from '../../helpers/EventBusListener';

jest.mock('uuid', () => ({ v4: () => 'test-uuid' }));
jest.mock('config', () => ({ stock: { allowOutOfStockInCart: true }, cart: { synchronize_totals: true }, queues: {} }));
jest.mock('@vue-storefront/core/store', () => ({ __esModule: true, default: {} }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $on: jest.fn(), $emit: jest.fn() }
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { error: jest.fn(() => jest.fn()), info: jest.fn(() => jest.fn()), debug: jest.fn(() => jest.fn()), warn: jest.fn(() => jest.fn()) }
}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({
  currentStoreView: () => ({ name: 'Petsies', tax: { defaultCountry: 'US' } }),
  localizedRoute: jest.fn()
}));
jest.mock('@vue-storefront/core/app', () => ({ router: { push: jest.fn() } }));
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: { getItems: jest.fn(), updateItem: jest.fn(), deleteItem: jest.fn(), getTotals: jest.fn(), getCartToken: jest.fn() }
}));
jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  onlineHelper: { isOnline: true },
  once: (_: string, callback: () => void) => callback()
}));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: { get: jest.fn() } }));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
// Notifications and validation are the real ones, so `addItem` decides what was accepted.
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  createOrderData: () => ({ country: 'US' }), createShippingInfoData: () => ({}),
  getAvailableShippingMethod: jest.fn(), prepareShippingInfoForUpdateTotals: () => ({}),
  preparePaymentMethodsToSync: jest.fn(), calculateTotals: () => []
}));
jest.mock('@vue-storefront/core/modules/cart/helpers/prepareProductsToAdd', () => ({
  __esModule: true,
  default: (product: Record<string, any>) => [{ ...product, category: undefined, category_ids: undefined }]
}));
jest.mock('@vue-storefront/core/modules/cart/helpers/productsEquals', () => ({
  __esModule: true,
  default: (left: { sku: string }, right: { sku: string }) => left.sku === right.sku
}));
jest.mock('@vue-storefront/core/modules/cart/helpers/createCartItemForUpdate', () => ({
  __esModule: true,
  default: (item: { sku: string }, { itemId, qty }) => ({ sku: item.sku, qty, item_id: itemId })
}));
// The real rule that shows an error for a failed server response, so the tests see what the shopper sees.
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/modules/cart', () => ({ GET_CART_ITEM_PRICE: 'cart/getCartItemPrice' }));
jest.mock('@vue-storefront/core/modules/catalog', () => ({ GET_PRODUCT_PRICE: 'product/getProductPrice' }));
jest.mock('@vue-storefront/core/modules/catalog/helpers', () => ({
  isBundleProduct: (product: { type_id: string }) => product.type_id === 'bundle'
}));
jest.mock('@vue-storefront/core/filters', () => ({ price: jest.fn() }));
jest.mock('@vue-storefront/core/modules/checkout', () => ({ ORDER_ERROR_EVENT: 'order-error' }));
jest.mock('src/modules/shared', () => ({
  PriceHelper: jest.requireActual('@vue-storefront/core/helpers/price'),
  getProductOptions: () => ({}),
  DEFAULT_CURRENCY_CODE: 'USD',
  normalizeProductPurchaseFlow: () => 'standard',
  ProductEvent: {},
  UserEvents: {}
}));
jest.mock('src/modules/budsies', () => ({ PlushieWizardEvents: {} }));
jest.mock('src/modules/customization-system', () => ({ getSelectedOptionValuesByCustomizationState: () => [] }));
jest.mock('src/modules/a-b-testing', () => ({ A_B_TEST_GROUP_CHANGED: 'a-b-test-changed' }));
jest.mock('src/modules/orders-history', () => ({ FETCH_ORDERS_HISTORY_ACTION: 'orders-history/fetch' }));
jest.mock('src/modules/persisted-customer-data', () => ({ PERSISTED_CUSTOMER_DATA: 'persisted-customer-data' }));
jest.mock('src/modules/shared/helpers/get-cookie-by-name.function', () => ({ __esModule: true, default: () => null }));
jest.mock('storefront-query-builder', () => ({ SearchQuery: class { public applyFilter () { return this; } } }));

Vue.use(Vuex);

interface ItemTotals { regular_price: number, savings_amount: number, discount_amount: number, final_price: number }

describe('add_to_cart through the cart addItem action', () => {
  const cartItemPriceGetter = jest.fn(() => ({ regular: 999, special: null }));
  const pushes: Record<string, any>[] = [];
  const gtm = Object.assign(VueGtm, {
    dataLayer: jest.fn(() => pushes),
    trackEvent: jest.fn((payload) => pushes.push(payload))
  });
  const catalog: Record<string, any> = { dictionary: {} };
  const spawned = jest.fn();
  const actions = cartStore.actions as any;
  // Test hooks of the requests that surround the write
  const scenario: {
    stockStatus: string,
    rejectAt?: 'create',
    pullMethods?: () => Promise<void>,
    serverItems: any[]
  } = { stockStatus: 'ok', serverItems: [] };
  const store = new Store<any>({
    modules: {
      cart: {
        namespaced: true,
        state: () => ({
          ...(cartStore.state as () => any)(),
          cartServerToken: 'quote',
          platformTotals: { quote_currency_code: 'USD' }
        }),
        getters: { ...cartStore.getters, getCartItemPrice: () => cartItemPriceGetter },
        mutations: cartStore.mutations,
        actions: {
          ...actions,
          pullMethods: () => scenario.pullMethods?.(),
          getProductVariant: (_, { serverItem }) => ({ sku: serverItem.sku, name: serverItem.sku, qty: serverItem.qty }),
          create: (context, payload) => {
            if (scenario.rejectAt === 'create') throw new Error('Rejected create');
            return actions.create(context, payload);
          }
        }
      },
      checkout: {
        namespaced: true,
        getters: {
          getShippingDetails: () => ({}), getShippingMethods: () => [],
          getPaymentMethods: () => [], getPaymentDetails: () => ({})
        }
      },
      user: { namespaced: true, state: { current: null }, getters: { getToken: () => undefined } },
      stock: {
        namespaced: true,
        actions: {
          queueCheck: () => ({ status: scenario.stockStatus, onlineCheckTaskId: 1 })
        }
      },
      notification: { namespaced: true, actions: { spawnNotification: (_, payload) => spawned(payload) } },
      product: {
        namespaced: true,
        state: () => ({ productDiscountedPrice: {}, productBySku: {}, ...catalog }),
        getters: { getProductBySkuDictionary: state => state.productBySku },
        actions: { findProducts: () => ({ items: [] }) }
      }
    }
  });
  const category = [{ category_id: 4, name: 'Plushies', slug: 'plushies-4', path: 'plushies/plushies-4' }];
  // The error that `addItem` threw for the last add, which the shopper sees.
  let addError: unknown;

  new EventBusListener(store, gtm).initEventBusListeners();
  const afterAddToCart = jest.fn();
  cartHooks.afterAddToCart(afterAddToCart);

  function createProduct (qty: number): CartItem {
    return {
      sku: 'PLUSH-1',
      id: 42,
      name: 'Plushie',
      type_id: 'simple',
      qty,
      price: 80,
      price_incl_tax: 96,
      original_price: 100,
      original_price_incl_tax: 120,
      special_price: 80,
      regular_price: 120,
      category
    } as unknown as CartItem;
  }

  interface CartActionOptions {
    stockStatus?: string,
    rejectAt?: 'create',
    // The response of the write. A string is a rejection by the server, `null` a lost response.
    failure?: string | null,
    missingCart?: boolean,
    writeTotals?: ItemTotals
    pullMethods?: () => Promise<void>
  }

  // Run the real Add action against stubbed APIs and a stubbed catalog lookup.
  function setupCartActions (product: CartItem, options: CartActionOptions = {}) {
    const { stockStatus = 'ok', rejectAt, failure, missingCart, writeTotals, pullMethods } = options;
    Object.assign(scenario, { stockStatus, rejectAt, pullMethods });

    jest.mocked(CartService.getItems).mockReset().mockImplementation(async () =>
      ({ resultCode: 200, result: scenario.serverItems } as any));
    jest.mocked(CartService.getCartToken).mockReset().mockResolvedValue({ resultCode: 200, result: 'next-quote' } as any);
    const written = { resultCode: 200, result: {
      item_id: 7, sku: product.sku, qty: product.qty, quote_id: 'quote',
      ...(writeTotals ? { extension_attributes: { budsies_quote_item_totals: writeTotals } } : {})
    } };
    const update = jest.mocked(CartService.updateItem).mockReset();

    if (missingCart) update.mockResolvedValue({ resultCode: 404, result: 'No such entity with cartId = 1' } as any);
    else if (failure === null) update.mockRejectedValue(new Error('Offline'));
    else if (failure) update.mockResolvedValue({ resultCode: 500, result: failure } as any);
    else update.mockResolvedValue(written as any);

    jest.mocked(CartService.getTotals).mockReset().mockResolvedValue({ resultCode: 200, result: { items: [] } } as any);

    pushes.length = 0;
  }

  const addEvent = () => pushes.find(({ event }) => event === 'add_to_cart');

  async function addToCart (product: CartItem, options: CartActionOptions = {}) {
    setupCartActions(product, options);
    addError = undefined;

    try {
      await store.dispatch('cart/addItem', { productToAdd: product });
    } catch (error) {
      addError = error;
    }

    expect(store.state.cart.isAddingToCart).toBe(false);

    return addEvent();
  }

  // The existing line of the cart
  const cartLine = (extra: Record<string, unknown> = {}) => ({ ...createProduct(3), server_item_id: 7, ...extra } as any);

  beforeEach(async () => {
    await store.dispatch('cart/waitForIdle');
    store.state.cart.cartItems = [];
    store.state.cart.cartServerToken = 'quote';
    store.state.product.productBySku = {};
    scenario.serverItems = [];
    afterAddToCart.mockClear();
    cartItemPriceGetter.mockClear();
    jest.mocked(EventBus.$emit).mockImplementation((event, payload) => {
      if (event === 'cart-prepare-item-product') fillProductWithAdditionalFields(payload);
      return EventBus;
    });
  });

  function serverCartWithTwoLines () {
    return [
      { sku: 'PLUSH-1', qty: 2, item_id: 7, quote_id: 'quote' },
      { sku: 'PLUSH-2', qty: 3, item_id: 8, quote_id: 'quote' }
    ];
  }

  it('does not report Adds or removals for a cart read, such as the Re-order pull', async () => {
    store.state.cart.cartItems = [cartLine({ qty: 1 })];
    setupCartActions(createProduct(1));
    scenario.serverItems = serverCartWithTwoLines();

    await store.dispatch('cart/pullServerCart');

    expect(store.state.cart.cartItems).toMatchObject([{ sku: 'PLUSH-1', qty: 2 }, { sku: 'PLUSH-2', qty: 3 }]);
    expect(afterAddToCart).not.toHaveBeenCalled();
    expect(pushes).toHaveLength(0);
    expect(CartService.updateItem).not.toHaveBeenCalled();
  });

  it.each([false, true])('uses the catalog name of the added child without waiting for catalog hydration (cached child: %s)', async cached => {
    const variantName = 'Custom Bling Collar | Jazzy Blue';
    const variant = { sku: 'customcollar_jazzy_blue', name: variantName };
    const product = {
      ...createProduct(1), sku: variant.sku, name: 'Custom Bling Collar',
      configurable_children: cached ? undefined : [{ sku: 'another-collar', name: 'Another color' }, variant]
    };
    if (cached) store.state.product.productBySku = { [variant.sku]: variant };

    const itemTotals = { regular_price: 100, savings_amount: 0, discount_amount: 0, final_price: 75 };

    expect(await addToCart(product, { writeTotals: itemTotals }))
      .toMatchObject({ ecommerce: { items: [{ item_name: variantName, price: 75, quantity: 1 }] } });
  });

  it('reports the requested quantity of each repeat add with the price of its write', async () => {
    const itemTotals = { regular_price: 100, savings_amount: 0, discount_amount: 0, final_price: 100 };

    expect(await addToCart(createProduct(2), { writeTotals: itemTotals })).toMatchObject({
      ecommerce: { value: 999, items: [{ item_id: 'PLUSH-1', price: 100, discount: 0, quantity: 2 }] }
    });
    expect(await addToCart(createProduct(3), { writeTotals: { ...itemTotals, discount_amount: -25, final_price: 75 } }))
      .toMatchObject({ ecommerce: { items: [{ price: 75, discount: 25, quantity: 3 }] } });
  });

  it('reports the Add while the methods/totals chain is pending', async () => {
    let finishMethods!: () => void;
    const methods = new Promise<void>(resolve => { finishMethods = resolve; });
    const pullMethods = jest.fn(() => methods);
    setupCartActions(createProduct(2), { pullMethods });

    const adding = store.dispatch('cart/addItem', { productToAdd: createProduct(2) });
    for (let i = 0; i < 200; i++) await null;

    expect(addEvent()).toMatchObject({ ecommerce: { items: [{ quantity: 2 }] } });
    expect(CartService.getTotals).not.toHaveBeenCalled();

    finishMethods();
    await adding;
    for (let i = 0; i < 200; i++) await null;
    expect(CartService.getTotals).toHaveBeenCalledTimes(1);
  });

  it('releases Add when create rejects', async () => {
    store.state.cart.cartServerToken = '';

    expect(await addToCart(createProduct(1), { rejectAt: 'create' })).toBeUndefined();
    expect(addError).toBeInstanceOf(ServerError);
  });

  it('falls back to net product prices when the line has no item totals', async () => {
    expect(await addToCart(createProduct(1))).toMatchObject({
      ecommerce: { items: [{ price: 80, discount: 20, quantity: 1 }] }
    });
  });

  it('does not reuse an existing line DTO without fresh write amounts', async () => {
    const oldTotals = { regular_price: 100, savings_amount: 0, discount_amount: -50, final_price: 50 };
    store.state.cart.cartItems = [cartLine({ extension_attributes: { budsies_quote_item_totals: oldTotals } })];

    expect(await addToCart(createProduct(2))).toMatchObject({
      ecommerce: { value: 999, items: [{ price: 80, discount: 20, quantity: 2 }] }
    });
  });

  it('keeps the cart item price getter of the added product as the event value source', async () => {
    const product = createProduct(2);

    expect(await addToCart(product)).toMatchObject({ ecommerce: { value: 999 } });
    expect(cartItemPriceGetter).toHaveBeenCalledWith(product);
  });

  it.each([
    ['rejected', 'Provided email is not valid', 'Provided email is not valid'],
    ['lost', null, 'Something went wrong. Please try again.']
  ])('does not report an item whose write was %s', async (_, failure, message) => {
    expect(await addToCart(createProduct(1), { failure })).toBeUndefined();
    expect(addError).toMatchObject({ message });
    expect(afterAddToCart).not.toHaveBeenCalled();
  });

  it.each([
    ['the line amounts of the read', { regular_price: 100, savings_amount: 0, discount_amount: -25, final_price: 75 }, 75],
    ['product prices when the read line has no amounts', undefined, 80]
  ])('reports the added units once when the cart read confirms a lost add, with %s', async (_, itemTotals, price) => {
    store.state.cart.cartItems = [cartLine({ qty: 2 })];
    setupCartActions(createProduct(1), { failure: null });
    scenario.serverItems = [{
      item_id: 7, sku: 'PLUSH-1', qty: 3, quote_id: 'quote',
      ...(itemTotals ? { extension_attributes: { budsies_quote_item_totals: itemTotals } } : {})
    }, serverCartWithTwoLines()[1]];

    await store.dispatch('cart/addItem', { productToAdd: createProduct(1) });
    await store.dispatch('cart/waitForIdle');

    expect(pushes.filter(({ event }) => event === 'add_to_cart'))
      .toMatchObject([{ ecommerce: { items: [{ item_id: 'PLUSH-1', price, quantity: 1 }] } }]);
    expect(afterAddToCart).toHaveBeenCalledTimes(1);
  });

  it('reports a missing cart, and adds once when the shopper retries', async () => {
    expect(await addToCart(createProduct(1), { missingCart: true })).toBeUndefined();
    expect(addError).toMatchObject({ message: 'Your cart is no longer available. Please add your items again.' });
    await store.dispatch('cart/waitForIdle');
    expect(await addToCart(createProduct(1))).toMatchObject({ ecommerce: { items: [{ quantity: 1 }] } });
  });

  it('reports the removed line only after the server confirmed the deletion', async () => {
    store.state.cart.cartItems = [cartLine(), { ...cartLine(), sku: 'PLUSH-2', server_item_id: 8 }];
    setupCartActions(createProduct(1));
    const removals = () => pushes.filter(({ event }) => event === 'remove_from_cart');
    jest.mocked(CartService.deleteItem).mockResolvedValueOnce({ resultCode: 500, result: 'No' } as any);
    scenario.serverItems = serverCartWithTwoLines();

    await expect(store.dispatch('cart/removeItem', { product: store.state.cart.cartItems[0] })).rejects.toThrow('No');
    await store.dispatch('cart/waitForIdle');
    expect(removals()).toHaveLength(0);

    jest.mocked(CartService.deleteItem).mockResolvedValueOnce({ resultCode: 200, result: true } as any);
    await store.dispatch('cart/removeItem', { product: store.state.cart.cartItems[0] });

    expect(removals()).toMatchObject([{ ecommerce: { items: [{ item_id: 'PLUSH-1' }] } }]);
  });

  it.each(['stock', 'validation'])('does not report a local %s rejection', async reason => {
    const product = createProduct(1);
    if (reason === 'validation') product.price_incl_tax = 0;
    expect(await addToCart(product, { stockStatus: reason === 'stock' ? 'out_of_stock' : 'ok' })).toBeUndefined();
    expect(store.state.cart.cartItems).toHaveLength(0);
  });

  describe('when the line has no item totals', () => {
    // The default child costs 80 (regular 100); the selected child costs 120 (regular 140).
    function createBundle (selectedChildId: number): CartItem {
      const createChild = (id: number, paid: number, regular: number) => ({
        id, price: paid, price_incl_tax: paid, original_price: regular, original_price_incl_tax: regular
      });

      return {
        sku: 'BUNDLE-1',
        id: 77,
        name: 'Bundle',
        type_id: 'bundle',
        qty: 1,
        price: 80,
        price_incl_tax: 80,
        original_price: 100,
        original_price_incl_tax: 100,
        category,
        bundle_options: [{
          option_id: 1,
          required: true,
          product_links: [
            { id: '10', is_default: true, qty: 1, product: createChild(10, 80, 100) },
            { id: '11', is_default: false, qty: 1, product: createChild(11, 120, 140) }
          ]
        }],
        product_option: {
          extension_attributes: {
            bundle_options: { 1: { option_id: 1, option_qty: 1, option_selections: [selectedChildId] } }
          }
        }
      } as unknown as CartItem;
    }

    it.each([[10, 80], [11, 120]])('prices the bundle option %s actually selected', async (option, price) => {
      expect(await addToCart(createBundle(option))).toMatchObject({
        ecommerce: { items: [{ item_id: 'BUNDLE-1', price, discount: 20, quantity: 1 }] }
      });
    });
  });

  it('reports the categories of the added product', async () => {
    expect(store.state.cart.cartItems).toHaveLength(0);
    expect(await addToCart(createProduct(1))).toMatchObject({
      ecommerce: { items: [{ item_category: 'Plushies' }] }
    });
    expect(store.state.cart.cartItems[0].category).toBeUndefined();
  });
});
