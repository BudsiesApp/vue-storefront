import Vue from 'vue';
import Vuex, { Store } from 'vuex';

import { CartService } from '@vue-storefront/core/data-resolver';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { cartStore } from '../../../store';
import { CHANGE_QUANTITY_DELAY } from '../../../store/actions/quantityActions';
import { CART_LOAD_CART_SERVER_TOKEN } from '../../../store/mutation-types';

jest.mock('config', () => ({
  cart: { synchronize_totals: true },
  stock: { allowOutOfStockInCart: true },
  tax: { defaultCountry: 'US' },
  queues: { maxCartBypassAttempts: 1 },
  useZeroPriceProduct: true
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
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: {
    getItems: jest.fn(),
    updateItem: jest.fn(),
    deleteItem: jest.fn(),
    getCartToken: jest.fn()
  }
}));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false, onlineHelper: { isOnline: true }, PriceHelper: {} }));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({ calculateTotals: () => [] }));
jest.mock('@vue-storefront/core/modules/cart/helpers/optimizeProduct', () => ({
  __esModule: true,
  default: (product: any) => ({ ...product })
}));
jest.mock('@vue-storefront/core/app', () => ({ router: { push: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: jest.fn(), currentStoreView: jest.fn() }));
jest.mock('src/modules/shared', () => ({
  getProductOptions: jest.requireActual('src/modules/shared/helpers/get-product-options.function').getProductOptions
}));
jest.mock('src/modules/customization-system', () => ({
  getCartItemExtensionAttributes: (item: any) => item.extension_attributes,
  isEmailCustomization: () => false,
  isFileUploadValue: () => false
}));

Vue.use(Vuex);

const api = CartService as unknown as Record<keyof typeof CartService, jest.Mock>;
const ok = (result: unknown) => ({ resultCode: 200, result });

function line (sku: string, id: number, extra: Record<string, unknown> = {}): any {
  return { sku, name: sku, qty: 1, server_item_id: id, product_option: { extension_attributes: {} }, ...extra };
}

function serverItem (sku: string, id: number, qty = 1, extra: Record<string, unknown> = {}): any {
  return { sku, item_id: id, quote_id: 'quote', qty, ...extra };
}

function createCartStore ({ items = [] as any[], getProductVariant = undefined as any, isCatalogDown = false } = {}) {
  const notify = jest.fn();
  const findProducts = jest.fn();
  const syncTotals = jest.fn();
  const products: Record<string, any> = {};
  const catalog = Vue.observable({ products });
  const state = { ...(cartStore.state as () => any)(), cartItems: items, cartServerToken: 'quote' };
  const store: Store<any> = new Store<any>({
    modules: {
      cart: { ...cartStore, state, actions: { ...(cartStore.actions as any), syncTotals, ...(getProductVariant && { getProductVariant }) } },
      user: { namespaced: true, getters: { getUserToken: () => undefined, getToken: () => undefined } },
      stock: { namespaced: true, actions: { queueCheck: () => ({ status: 'ok' }) } },
      notification: { namespaced: true, actions: { spawnNotification: (_, payload) => notify(payload) } },
      product: {
        namespaced: true,
        getters: { getProductBySkuDictionary: () => catalog.products },
        actions: {
          findProducts: (_, { query }) => {
            const skus = query.getAppliedFilters()[0].value.in;
            findProducts(skus);
            if (isCatalogDown) return;
            skus.forEach((sku) => Vue.set(catalog.products, sku, { sku, name: `catalog ${sku}` }));
          }
        }
      }
    }
  });
  const ids = () => store.state.cart.cartItems.map((item) => item.server_item_id);

  return { store, state: store.state.cart, ids, notify, catalog, findProducts, syncTotals };
}

beforeEach(() => {
  jest.clearAllMocks();
  api.updateItem.mockImplementation(async (_, item) => ok(serverItem(item.sku, item.item_id || 100, item.qty)));
  api.deleteItem.mockResolvedValue(ok(true));
  api.getItems.mockResolvedValue(ok([]));
  api.getCartToken.mockResolvedValue(ok('new-quote'));
});

describe('cart changes', () => {
  it('adds with one request, without reading the cart, and reports the saved item', async () => {
    const { store, state, syncTotals } = createCartStore();

    const result = await store.dispatch('cart/addItem', { productToAdd: { sku: 'mug', qty: 2 } });

    expect(api.updateItem).toHaveBeenCalledTimes(1);
    expect(api.getItems).not.toHaveBeenCalled();
    expect(state.cartItems).toMatchObject([{ sku: 'mug', qty: 2, server_item_id: 100 }]);
    expect(result.savedItem.item_id).toBe(100);
    expect(state.isCartUpdating).toBe(false);
    expect(syncTotals).toHaveBeenCalledTimes(1);
  });

  it('adds to the quantity of an equal line', async () => {
    const { store, state } = createCartStore({ items: [line('mug', 7, { qty: 2 })] });

    await store.dispatch('cart/addItem', { productToAdd: { sku: 'mug', qty: 1 } });

    expect(api.updateItem.mock.calls[0][1]).toMatchObject({ item_id: 7, qty: 3 });
    expect(state.cartItems).toMatchObject([{ server_item_id: 7, qty: 3 }]);
  });

  it('replaces the edited line, to which the server gave a new item ID', async () => {
    api.updateItem.mockResolvedValue(ok(serverItem('mug', 8)));
    const items = [line('mug', 7), line('cup', 9)];
    const { store, ids } = createCartStore({ items });

    await store.dispatch('cart/editItem', { product: items[0] });

    expect(ids()).toEqual([8, 9]);
  });

  it('removes the line only after the server confirms', async () => {
    let confirm: (task: unknown) => void = () => undefined;
    api.deleteItem.mockReturnValue(new Promise((resolve) => { confirm = resolve; }));
    const items = [line('mug', 7)];
    const { store, ids } = createCartStore({ items });

    const removing = store.dispatch('cart/removeItem', { product: items[0] });

    expect(ids()).toEqual([7]);
    expect(store.getters['cart/getIsAdding']).toBe(true);

    confirm(ok(true));
    await removing;

    expect(ids()).toEqual([]);
    expect(store.getters['cart/getIsAdding']).toBe(false);
  });

  it('keeps the cart and shows the text of the server when it rejects the change', async () => {
    api.updateItem.mockResolvedValue({ resultCode: 500, result: 'Not enough items' });
    const { store, ids } = createCartStore({ items: [line('mug', 7)] });

    await expect(store.dispatch('cart/addItem', { productToAdd: { sku: 'cup' } })).rejects.toThrow('Not enough items');

    expect(ids()).toEqual([7]);
    expect(api.getItems).not.toHaveBeenCalled();
  });

  it('pulls the cart once when the response is lost', async () => {
    api.updateItem.mockRejectedValue(new Error('offline'));
    api.getItems.mockResolvedValue(ok([serverItem('cup', 8)]));
    const { store, ids } = createCartStore();

    await expect(store.dispatch('cart/addItem', { productToAdd: { sku: 'cup' } }))
      .rejects.toThrow('Something went wrong. Please try again.');

    expect(api.getItems).toHaveBeenCalledTimes(1);
    expect(ids()).toEqual([8]);
  });

  it('clears and reconnects a cart that no longer exists, without pulling it', async () => {
    api.updateItem.mockResolvedValue({ resultCode: 404, result: 'No such entity with cartId = quote' });
    const { store, state, ids } = createCartStore({ items: [line('mug', 7)] });

    await expect(store.dispatch('cart/addItem', { productToAdd: { sku: 'cup' } }))
      .rejects.toThrow('Your cart is no longer available. Please add your items again.');

    expect(ids()).toEqual([]);
    expect(state.cartServerToken).toBe(null);
    expect(api.getItems).not.toHaveBeenCalled();
  });

  it('keeps a late response out of the cart that replaced the changed one', async () => {
    let answer: (task: unknown) => void = () => undefined;
    api.updateItem.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    const { store, ids } = createCartStore();

    const adding = store.dispatch('cart/addItem', { productToAdd: { sku: 'mug' } });
    await new Promise((resolve) => setTimeout(resolve));
    store.commit(`cart/${CART_LOAD_CART_SERVER_TOKEN}`, 'other-quote');
    answer(ok(serverItem('mug', 7)));

    await expect(adding).rejects.toThrow('Your cart is no longer available');
    expect(ids()).toEqual([]);
  });

  it('pulls once when the refreshed totals have an item of another device', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('cup', 8), serverItem('mug', 100)]));
    const { store, state, ids, syncTotals } = createCartStore();
    syncTotals.mockImplementation(() => { state.itemsAfterPlatformTotals = { 8: {}, 100: {} }; });

    await store.dispatch('cart/addItem', { productToAdd: { sku: 'mug' } });
    await new Promise((resolve) => setTimeout(resolve));

    expect(ids()).toEqual([8, 100]);
    expect(api.getItems).toHaveBeenCalledTimes(1);
  });
});

describe('quantity changes', () => {
  beforeEach(() => jest.useFakeTimers('modern'));
  afterEach(() => jest.useRealTimers());

  it('sends the waiting quantities one after another, after the delay from the last click', async () => {
    const items = [line('mug', 7), line('cup', 9)];
    const { store, state } = createCartStore({ items });

    store.dispatch('cart/updateQuantity', { product: items[0], qty: 2 });
    store.dispatch('cart/updateQuantity', { product: items[0], qty: 3 });
    store.dispatch('cart/updateQuantity', { product: items[1], qty: 4 });

    expect(store.getters['cart/getDisplayQuantity'](items[0])).toBe(3);
    expect(store.getters['cart/getIsAdding']).toBe(true);
    expect(store.getters['cart/IS_CART_UPDATING']).toBe(false);
    expect(api.updateItem).not.toHaveBeenCalled();

    jest.advanceTimersByTime(CHANGE_QUANTITY_DELAY);
    await store.dispatch('cart/flushPendingQuantities');

    expect(api.updateItem.mock.calls.map(([, item]) => [item.item_id, item.qty])).toEqual([[7, 3], [9, 4]]);
    expect(state.cartItems.map(({ qty }) => qty)).toEqual([3, 4]);
    expect(store.getters['cart/getIsAdding']).toBe(false);
  });

  it('sends the other quantities when one is rejected, and refreshes the totals once', async () => {
    api.updateItem.mockResolvedValueOnce({ resultCode: 500, result: 'Too many' });
    const items = [line('mug', 7), line('cup', 9)];
    const { store, state, syncTotals } = createCartStore({ items });

    store.dispatch('cart/updateQuantity', { product: items[0], qty: 2 });
    store.dispatch('cart/updateQuantity', { product: items[1], qty: 4 });
    await store.dispatch('cart/flushPendingQuantities');

    expect(state.cartItems.map(({ qty }) => qty)).toEqual([1, 4]);
    expect(state.pendingQuantities).toEqual({});
    expect(syncTotals).toHaveBeenCalledTimes(1);
  });

  it('shows the error and the confirmed quantity when the server rejects', async () => {
    api.updateItem.mockResolvedValue({ resultCode: 500, result: 'Too many' });
    const items = [line('mug', 7)];
    const { store, notify } = createCartStore({ items });

    store.dispatch('cart/updateQuantity', { product: items[0], qty: 2 });
    await store.dispatch('cart/flushPendingQuantities');

    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ message: 'Too many' }));
    expect(store.getters['cart/getDisplayQuantity'](items[0])).toBe(1);
  });
});

describe('pull', () => {
  it('replaces the cart with the server items, loading their products in one request', async () => {
    api.getItems.mockResolvedValue(ok([
      serverItem('plushie-choice-1', 1, 2, { product_type: 'bundle' }),
      serverItem('mug', 2)
    ]));
    const { store, state, catalog, findProducts } = createCartStore({ items: [line('gone', 9)] });
    // A product list leaves a shortened product in the store
    Vue.set(catalog.products, 'mug', { sku: 'mug' });

    await store.dispatch('cart/pullServerCart');

    expect(findProducts.mock.calls).toEqual([[['plushie', 'mug']]]);
    expect(state.cartItems).toMatchObject([
      { sku: 'plushie', name: 'catalog plushie', server_item_id: 1, qty: 2 },
      { sku: 'mug', name: 'catalog mug', server_item_id: 2 }
    ]);
  });

  it('builds a configurable line from the variant, not from the simple product with its SKU', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('box_dog', 1, 1, { product_type: 'configurable' })]));
    const variant = { sku: 'box_dog', parentSku: 'box', configurable_options: [{ label: 'Type' }] };
    const getProductVariant = jest.fn(() => variant);
    const { store, state, catalog, findProducts } = createCartStore({ getProductVariant });
    Vue.set(catalog.products, 'box_dog', { sku: 'box_dog' });

    await store.dispatch('cart/pullServerCart');

    expect(findProducts).not.toHaveBeenCalled();
    expect(state.cartItems).toMatchObject([{ ...variant, server_item_id: 1 }]);
  });

  it('keeps the stored data of the lines when the catalog returns nothing', async () => {
    api.getItems.mockResolvedValue(ok([
      serverItem('mug', 7, 2),
      serverItem('box_dog', 8, 1, { product_type: 'configurable' }),
      serverItem('cup', 9)
    ]));
    const items = [line('mug', 7), line('box_dog', 8, { parentSku: 'box' })];
    const { store, state } = createCartStore({ items, isCatalogDown: true, getProductVariant: () => null });

    await store.dispatch('cart/pullServerCart');

    expect(state.cartItems).toMatchObject([
      { sku: 'mug', server_item_id: 7, qty: 2 },
      { sku: 'box_dog', parentSku: 'box', server_item_id: 8 }
    ]);
  });

  it('keeps the stored cart when it fails', async () => {
    api.getItems.mockRejectedValue(new Error('offline'));
    const { store, state, ids } = createCartStore({ items: [line('mug', 7)] });
    state.cartServerLastTotalsSyncDate = 1;

    await store.dispatch('cart/pullServerCart');

    expect(ids()).toEqual([7]);
    expect(state.isCartUpdating).toBe(false);
    // Express payment must not start with the earlier amount
    expect(store.getters['cart/isTotalsSyncRequired']).toBe(true);
  });

  it('tells the checkout when the cart became empty', async () => {
    const { store, ids } = createCartStore({ items: [line('mug', 7)] });

    await store.dispatch('cart/pullServerCart');

    expect(ids()).toEqual([]);
    expect(EventBus.$emit).toHaveBeenCalledWith('cart-after-delete', { items: [] });
  });
});
