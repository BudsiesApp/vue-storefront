import Vue from 'vue';
import Vuex, { Store } from 'vuex';

import { CartService } from '@vue-storefront/core/data-resolver';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { cartHooks } from '../../../hooks';
import { cartStore } from '../../../store';
import { CHANGE_QUANTITY_DELAY } from '../../../store/actions/quantityActions';
import { CART_LOAD_CART_SERVER_TOKEN, CART_SET_ITEMS } from '../../../store/mutation-types';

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
    getCartToken: jest.fn(),
    mergeGuestAndCustomer: jest.fn()
  }
}));
jest.mock('@vue-storefront/core/data-resolver/ProductService', () => ({ ProductService: {} }));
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
const missing = { resultCode: 404, result: "The 12 Cart doesn't contain the 7 item." };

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
            if (isCatalogDown) return { items: [] };
            skus.forEach((sku) => Vue.set(catalog.products, sku, { sku, name: `catalog ${sku}` }));
            return { items: skus.map((sku) => ({ sku })) };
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
    expect(state.cartUpdateDepth).toBe(0);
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
    expect(store.getters['cart/isCartLocked']).toBe(true);

    confirm(ok(true));
    await removing;

    expect(ids()).toEqual([]);
    expect(store.getters['cart/isCartLocked']).toBe(false);
  });

  it('removes a line that never reached the server without a request and keeps the others', async () => {
    const unsaved = (sku: string) => ({ sku, qty: 1, checksum: `${sku}-options` });
    const items = [unsaved('mug'), unsaved('cup'), line('pen', 7)];
    const { store, state } = createCartStore({ items });

    await store.dispatch('cart/removeItem', { product: items[0] });

    expect(api.deleteItem).not.toHaveBeenCalled();
    expect(state.cartItems.map(({ sku }) => sku)).toEqual(['cup', 'pen']);
  });

  it('keeps the cart and shows the text of the server when it rejects the change', async () => {
    api.updateItem.mockResolvedValue({ resultCode: 500, result: 'Not enough items' });
    const { store, ids } = createCartStore({ items: [line('mug', 7)] });

    await expect(store.dispatch('cart/addItem', { productToAdd: { sku: 'cup' } })).rejects.toThrow('Not enough items');

    expect(ids()).toEqual([7]);
    expect(api.getItems).not.toHaveBeenCalled();
  });

  it('pulls the cart once when the response is lost and reports that the add was not saved', async () => {
    api.updateItem.mockRejectedValue(new Error('offline'));
    api.getItems.mockResolvedValue(ok([serverItem('mug', 7, 2)]));
    const { store, ids } = createCartStore({ items: [line('mug', 7, { qty: 2 })] });

    await expect(store.dispatch('cart/addItem', { productToAdd: { sku: 'mug', qty: 1 } }))
      .rejects.toThrow('Something went wrong. Please try again.');

    expect(api.getItems).toHaveBeenCalledTimes(1);
    expect(ids()).toEqual([7]);
  });

  it.each([
    ['a new line', [], 8, 2],
    ['a raised quantity', [line('cup', 8, { qty: 3 })], 8, 5]
  ])('finishes a lost add as a success when the pull shows %s', async (_, items, id, qty) => {
    const afterAdd = jest.fn();
    cartHooks.afterAddToCart(afterAdd);
    api.updateItem.mockRejectedValue(new Error('offline'));
    api.getItems.mockResolvedValue(ok([serverItem('cup', id, qty)]));
    const { store } = createCartStore({ items });

    const result = await store.dispatch('cart/addItem', { productToAdd: { sku: 'cup', qty: 2 } });

    expect(result.savedItem).toMatchObject({ item_id: id, qty });
    expect(afterAdd).toHaveBeenCalledTimes(1);
    expect(afterAdd.mock.calls[0][0].cartItem.qty).toBe(2);
  });

  it.each([
    ['cart/editItem', { product: line('mug', 7) }],
    ['cart/removeItem', { product: line('mug', 7) }]
  ])('pulls when %s meets a line to which another device gave a new item ID', async (action, payload) => {
    api.updateItem.mockResolvedValue(missing);
    api.deleteItem.mockResolvedValue(missing);
    api.getItems.mockResolvedValue(ok([serverItem('mug', 8)]));
    const { store, ids } = createCartStore({ items: [line('mug', 7)] });

    await expect(store.dispatch(action, payload)).rejects.toThrow('Your cart has changed. Please check it and try again.');

    expect(api.getItems).toHaveBeenCalledTimes(1);
    expect(ids()).toEqual([8]);
  });

  it('shows the text of the server when it rejects a line that is still in the cart as not found', async () => {
    api.updateItem.mockResolvedValue({ resultCode: 404, result: 'The product does not exist' });
    api.getItems.mockResolvedValue(ok([serverItem('mug', 7)]));
    const { store } = createCartStore({ items: [line('mug', 7)] });

    await expect(store.dispatch('cart/addItem', { productToAdd: { sku: 'mug' } })).rejects.toThrow('The product does not exist');

    expect(api.updateItem).toHaveBeenCalledTimes(1);
  });

  it('adds only the new units when another device removed the line', async () => {
    api.updateItem.mockResolvedValueOnce(missing);
    const { store, state } = createCartStore({ items: [line('mug', 7, { qty: 2 })] });

    const result = await store.dispatch('cart/addItem', { productToAdd: { sku: 'mug', qty: 1 } });

    expect(api.updateItem.mock.calls.map(([, item]) => [item.item_id, item.qty])).toEqual([[7, 3], [undefined, 1]]);
    expect(state.cartItems).toMatchObject([{ sku: 'mug', qty: 1, server_item_id: 100 }]);
    expect(result.clientNotifications).toMatchObject([{ message: 'Product has been added to the cart!' }]);
  });

  it.each([
    ['the server no longer has the line', () => Promise.resolve(missing)],
    ['the response is lost', () => Promise.reject(new Error('offline'))]
  ])('finishes a removal when %s and the pull shows that it is gone', async (_, respond) => {
    const afterRemove = jest.fn();
    cartHooks.afterRemoveFromCart(afterRemove);
    api.deleteItem.mockImplementation(respond);
    api.getItems.mockResolvedValue(ok([serverItem('cup', 9)]));
    const items = [line('mug', 7), line('cup', 9)];
    const { store, ids } = createCartStore({ items });

    await store.dispatch('cart/removeItem', { product: items[0] });

    expect(ids()).toEqual([9]);
    expect(afterRemove).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['cart/removeItem', 'still has the line'],
    ['cart/editItem', 'cannot show whether the options were saved']
  ])('reports a lost response of %s when the pull %s', async (action) => {
    api.updateItem.mockRejectedValue(new Error('offline'));
    api.deleteItem.mockRejectedValue(new Error('offline'));
    api.getItems.mockResolvedValue(ok([serverItem('mug', 7)]));
    const { store, ids } = createCartStore({ items: [line('mug', 7)] });

    await expect(store.dispatch(action, { product: line('mug', 7) })).rejects.toThrow('Something went wrong. Please try again.');

    expect(ids()).toEqual([7]);
  });

  it.each([
    ['repeat an add', 'cart/addItem', { productToAdd: { sku: 'mug', qty: 1 } }, () => Promise.resolve(missing)],
    ['confirm a removal', 'cart/removeItem', { product: line('mug', 7) }, () => Promise.reject(new Error('offline'))]
  ])('does not %s with a cart that replaced the changed one during the pull', async (_, action, payload, respond) => {
    const afterRemove = jest.fn();
    cartHooks.afterRemoveFromCart(afterRemove);
    const { store } = createCartStore({ items: [line('mug', 7)] });
    api.updateItem.mockImplementation(respond);
    api.deleteItem.mockImplementation(respond);
    api.getItems.mockImplementation(async () => {
      store.commit(`cart/${CART_SET_ITEMS}`, { items: [] });
      store.commit(`cart/${CART_LOAD_CART_SERVER_TOKEN}`, 'other-quote');
      return ok([]);
    });

    await expect(store.dispatch(action, payload))
      .rejects.toThrow('Your cart is no longer available. Please add your items again.');

    expect(api.updateItem.mock.calls.length + api.deleteItem.mock.calls.length).toBe(1);
    expect(afterRemove).not.toHaveBeenCalled();
  });

  it('finishes a lost removal when the cart still has another product for the same plushie', async () => {
    api.deleteItem.mockRejectedValue(new Error('offline'));
    const plushie = { extension_attributes: { plushie_id: '5' } };
    api.getItems.mockResolvedValue(ok([serverItem('upgrade', 9)]));
    const items = [line('extra-charge', 7, plushie), line('upgrade', 9, plushie)];
    const { store, ids } = createCartStore({ items, isCatalogDown: true });

    await store.dispatch('cart/removeItem', { product: items[0] });

    expect(ids()).toEqual([9]);
  });

  it('reports a removal when another device added the same options again and the server gave them another SKU', async () => {
    const options = {
      product_option: { extension_attributes: { custom_options: [{ option_id: '1', option_value: '2' }] } }
    };
    api.getItems
      .mockResolvedValueOnce(ok([serverItem('collar', 7, 1, options)]))
      .mockResolvedValueOnce(ok([serverItem('collar-red', 8, 1, options)]));
    api.deleteItem.mockResolvedValue(missing);
    const { store, state, ids } = createCartStore();
    await store.dispatch('cart/pullServerCart');

    await expect(store.dispatch('cart/removeItem', { product: state.cartItems[0] }))
      .rejects.toThrow('Your cart has changed. Please check it and try again.');

    expect(ids()).toEqual([8]);
  });

  it('adds a product next to the lines that never reached the server, and replaces only its own', async () => {
    const { store, state } = createCartStore({ items: [{ sku: 'mug', qty: 1 }, { sku: 'cup', qty: 1 }] });
    const rows = () => state.cartItems.map(({ sku, qty, server_item_id: id }) => [sku, qty, id]);

    await store.dispatch('cart/addItem', { productToAdd: { sku: 'pen' } });
    expect(rows()).toEqual([['mug', 1, undefined], ['cup', 1, undefined], ['pen', 1, 100]]);

    api.updateItem.mockResolvedValue(ok(serverItem('cup', 101, 2)));
    await store.dispatch('cart/addItem', { productToAdd: { sku: 'cup' } });
    expect(rows()).toEqual([['mug', 1, undefined], ['cup', 2, 101], ['pen', 1, 100]]);
  });

  it.each([
    'No such entity with cartId = quote',
    'Current customer does not have an active cart.'
  ])('clears and reconnects a cart that no longer exists, without pulling it: %s', async (message) => {
    api.updateItem.mockResolvedValue({ resultCode: 404, result: message });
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

  it.each([
    ['added an item', [serverItem('cup', 8), serverItem('mug', 100)], []],
    ['removed an item', [serverItem('mug', 100)], [line('cup', 9)]]
  ])('pulls once when the refreshed totals show that another device %s', async (_, serverItems, items) => {
    api.getItems.mockResolvedValue(ok(serverItems));
    const { store, state, ids, syncTotals } = createCartStore({ items });
    syncTotals.mockImplementation(() => {
      state.itemsAfterPlatformTotals = Object.fromEntries(serverItems.map((item) => [item.item_id, item]));
      state.isTotalsSyncRequired = false;
      state.cartServerLastTotalsSyncDate = 1;
    });

    await store.dispatch('cart/addItem', { productToAdd: { sku: 'mug' } });
    await new Promise((resolve) => setTimeout(resolve));

    expect(ids().sort()).toEqual(serverItems.map((item) => item.item_id).sort());
    expect(api.getItems).toHaveBeenCalledTimes(1);
  });

  it('does not pull when the totals refresh fails', async () => {
    const { store, syncTotals } = createCartStore({ items: [line('cup', 9)] });
    syncTotals.mockRejectedValue(new Error('offline'));

    await store.dispatch('cart/addItem', { productToAdd: { sku: 'mug' } });
    await new Promise((resolve) => setTimeout(resolve));

    expect(api.getItems).not.toHaveBeenCalled();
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
    expect(store.getters['cart/isCartLocked']).toBe(true);
    expect(store.getters['cart/IS_CART_UPDATING']).toBe(false);
    expect(api.updateItem).not.toHaveBeenCalled();

    jest.advanceTimersByTime(CHANGE_QUANTITY_DELAY);
    await store.dispatch('cart/flushPendingQuantities');

    expect(api.updateItem.mock.calls.map(([, item]) => [item.item_id, item.qty])).toEqual([[7, 3], [9, 4]]);
    expect(state.cartItems.map(({ qty }) => qty)).toEqual([3, 4]);
    expect(store.getters['cart/isCartLocked']).toBe(false);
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

  it('leaves the refresh of a saved quantity to a caller that skips it', async () => {
    const items = [line('mug', 7)];
    const { store, syncTotals } = createCartStore({ items });

    store.dispatch('cart/updateQuantity', { product: items[0], qty: 2 });

    expect(await store.dispatch('cart/flushPendingQuantities', { skipTotalsUpdate: true })).toBe(true);
    expect(syncTotals).not.toHaveBeenCalled();
    expect(store.getters['cart/isTotalsSyncRequired']).toBe(true);
    expect(await store.dispatch('cart/flushPendingQuantities', { skipTotalsUpdate: true })).toBe(false);
  });

  it('shows the error and the confirmed quantity when the server rejects, without a refresh', async () => {
    api.updateItem.mockResolvedValue({ resultCode: 500, result: 'Too many' });
    const items = [line('mug', 7)];
    const { store, notify, syncTotals } = createCartStore({ items });

    store.dispatch('cart/updateQuantity', { product: items[0], qty: 2 });
    await store.dispatch('cart/flushPendingQuantities');

    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ message: 'Too many' }));
    expect(store.getters['cart/getDisplayQuantity'](items[0])).toBe(1);
    expect(syncTotals).not.toHaveBeenCalled();
  });

  it.each([
    ['nothing when the pull shows the sent quantity', 3, []],
    ['the lost response when the pull shows another quantity', 1, ['Something went wrong. Please try again.']]
  ])('reports %s', async (_, qty, messages) => {
    api.updateItem.mockRejectedValue(new Error('offline'));
    api.getItems.mockResolvedValue(ok([serverItem('mug', 7, qty)]));
    const items = [line('mug', 7)];
    const { store, state, notify } = createCartStore({ items });

    store.dispatch('cart/updateQuantity', { product: items[0], qty: 3 });
    await store.dispatch('cart/flushPendingQuantities');

    expect(notify.mock.calls.map(([{ message }]) => message)).toEqual(messages);
    expect(state.cartItems).toMatchObject([{ server_item_id: 7, qty }]);
  });

  it('tells that the cart has changed when another device removed the line', async () => {
    api.updateItem.mockResolvedValue(missing);
    const items = [line('mug', 7)];
    const { store, ids, notify } = createCartStore({ items });

    store.dispatch('cart/updateQuantity', { product: items[0], qty: 3 });
    await store.dispatch('cart/flushPendingQuantities');

    expect(ids()).toEqual([]);
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ message: 'Your cart has changed. Please check it and try again.' }));
  });

  it('ignores a line that never reached the server', async () => {
    const items = [{ sku: 'mug', qty: 1 }, { sku: 'cup', qty: 1 }] as any[];
    const { store } = createCartStore({ items });

    store.dispatch('cart/updateQuantity', { product: items[1], qty: 5 });
    await store.dispatch('cart/flushPendingQuantities');

    expect(items.map((item) => store.getters['cart/getDisplayQuantity'](item))).toEqual([1, 1]);
    expect(api.updateItem).not.toHaveBeenCalled();
  });
});

describe('pull', () => {
  it('runs again when a change is confirmed meanwhile', async () => {
    let answer: (task: unknown) => void = () => undefined;
    api.getItems
      .mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }))
      .mockResolvedValueOnce(ok([serverItem('mug', 100)]));
    const { store, ids } = createCartStore();

    const pulling = store.dispatch('cart/pullServerCart');
    await store.dispatch('cart/addItem', { productToAdd: { sku: 'mug' } });

    expect(store.getters['cart/isCartLocked']).toBe(true);

    answer(ok([]));
    await pulling;

    expect(api.getItems).toHaveBeenCalledTimes(2);
    expect(ids()).toEqual([100]);
    expect(store.getters['cart/isCartLocked']).toBe(false);
  });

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

  it('keeps the stored data of the lines when the catalog returns nothing, and shows a new line from the server data', async () => {
    api.getItems.mockResolvedValue(ok([
      serverItem('mug', 7, 2),
      serverItem('box_dog', 8, 1, { product_type: 'configurable' }),
      serverItem('cup', 9, 1, { name: 'Server cup' })
    ]));
    const items = [line('mug', 7), line('box_dog', 8, { parentSku: 'box' })];
    const { store, state } = createCartStore({ items, isCatalogDown: true, getProductVariant: () => null });

    await store.dispatch('cart/pullServerCart');

    expect(state.cartItems).toMatchObject([
      { sku: 'mug', server_item_id: 7, qty: 2 },
      { sku: 'box_dog', parentSku: 'box', server_item_id: 8 },
      { sku: 'cup', name: 'Server cup', server_item_id: 9 }
    ]);
  });

  it('keeps the stored data of a line when only a product list has its product', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('mug', 7, 3)]));
    const { store, state, catalog } = createCartStore({ items: [line('mug', 7)], isCatalogDown: true });
    Vue.set(catalog.products, 'mug', { sku: 'mug' });

    await store.dispatch('cart/pullServerCart');

    expect(state.cartItems).toMatchObject([{ sku: 'mug', name: 'mug', qty: 3 }]);
  });

  it.each([
    ['drops the lines of the guest cart when the merged cart cannot be loaded', { resultCode: 503, result: 'down' }, []],
    ['shows the merged cart', ok([serverItem('mug', 8)]), [8]]
  ])('%s', async (_, response, expectedIds) => {
    api.mergeGuestAndCustomer.mockResolvedValue(ok('customer-quote'));
    api.getItems.mockResolvedValue(response);
    const { store, state, ids } = createCartStore({ items: [line('mug', 7)] });

    await store.dispatch('cart/mergeGuestAndCustomer');

    expect(state.cartServerToken).toBe('customer-quote');
    expect(ids()).toEqual(expectedIds);
  });

  it('keeps the lines of the new cart when another pull has loaded them before the failure', async () => {
    let fail: (task: unknown) => void = () => undefined;
    api.getItems
      .mockReturnValueOnce(new Promise((resolve) => { fail = resolve; }))
      .mockResolvedValueOnce(ok([serverItem('cup', 8)]));
    const { store, ids } = createCartStore({ items: [line('mug', 7)] });

    const switching = store.dispatch('cart/switchCart', 'other-quote');
    await store.dispatch('cart/pullServerCart');
    fail({ resultCode: 503, result: 'down' });
    await switching;

    expect(ids()).toEqual([8]);
  });

  it('keeps the lines when the cart that cannot be loaded is already the selected one', async () => {
    api.getItems.mockResolvedValue({ resultCode: 503, result: 'down' });
    const { store, ids } = createCartStore({ items: [line('mug', 7)] });

    expect(await store.dispatch('cart/switchCart', 'quote')).toBe(false);

    expect(ids()).toEqual([7]);
  });

  it.each([
    ['drops the lines of the stored cart when the server selects another one', 12, 13, []],
    ['keeps the lines when the server selects the stored cart', 12, 12, [7]],
    ['keeps the lines when the server selects the stored cart after a recovery', '12', 12, [7]]
  ])('%s and it cannot be loaded', async (_, storedToken, cartToken, expectedIds) => {
    api.getCartToken.mockResolvedValue(ok(cartToken));
    api.getItems.mockResolvedValue({ resultCode: 503, result: 'down' });
    const { store, state, ids } = createCartStore({ items: [line('mug', 7)] });
    state.cartServerToken = storedToken;

    await store.dispatch('cart/connect');

    expect(state.cartServerToken).toBe(cartToken);
    expect(ids()).toEqual(expectedIds);
  });

  it('reports that the selected cart is not loaded when it disappears before its totals are read', async () => {
    api.getItems.mockResolvedValueOnce(ok([serverItem('cup', 8)]));
    const { store, state, ids, syncTotals } = createCartStore({ items: [line('mug', 7)] });
    // The totals refresh clears a cart that no longer exists
    syncTotals.mockImplementationOnce(({ dispatch }) => dispatch('clear'));

    expect(await store.dispatch('cart/switchCart', 'other-quote')).toBe(false);

    expect(state.cartServerToken).not.toBe('other-quote');
    expect(ids()).toEqual([]);
  });

  it('keeps the stored cart when it fails', async () => {
    api.getItems.mockRejectedValue(new Error('offline'));
    const { store, state, ids } = createCartStore({ items: [line('mug', 7)] });
    state.cartServerLastTotalsSyncDate = 1;

    await store.dispatch('cart/pullServerCart');

    expect(ids()).toEqual([7]);
    expect(state.cartUpdateDepth).toBe(0);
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
