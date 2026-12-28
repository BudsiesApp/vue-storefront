import Vue from 'vue';
import Vuex, { Store } from 'vuex';

import { CartService } from '@vue-storefront/core/data-resolver';
import itemActions from '@vue-storefront/core/modules/cart/store/actions/itemActions';
import mergeActions from '@vue-storefront/core/modules/cart/store/actions/mergeActions';
import quantityActions from '@vue-storefront/core/modules/cart/store/actions/quantityActions';
import synchronizeActions from '@vue-storefront/core/modules/cart/store/actions/synchronizeActions';
import mutations from '@vue-storefront/core/modules/cart/store/mutations';

jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $emit: jest.fn() } }));
jest.mock('config', () => ({ cart: { synchronize: true, serverSyncCanRemoveLocalItems: false }, stock: {} }));
jest.mock('src/modules/shared', () => ({
  getProductOptions: jest.requireActual('src/modules/shared/helpers/get-product-options.function').getProductOptions
}));
jest.mock('src/modules/customization-system', () => ({
  getCartItemExtensionAttributes: (item) => item.extension_attributes,
  isFileUploadValue: () => false
}));
jest.mock('storefront-query-builder', () => ({}));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: { get: jest.fn() } }));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { log: () => () => {}, info: () => () => {}, debug: () => () => {}, warn: () => () => {}, error: () => () => {} }
}));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false }));
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: { getItems: jest.fn(), updateItem: jest.fn() }
}));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  createDiffLog: () => new (jest.requireActual('@vue-storefront/core/modules/cart/helpers/createDiffLog').DiffLog)(),
  createCartItemForUpdate: jest.requireActual('@vue-storefront/core/modules/cart/helpers/createCartItemForUpdate').default,
  productsEquals: jest.requireActual('@vue-storefront/core/modules/cart/helpers/productsEquals').default,
  prepareProductsToAdd: (product) => [product],
  validateProduct: () => [],
  notifications: {
    createNotifications: () => [],
    productAddedToCart: () => ({}),
    productQuantityUpdated: () => ({})
  }
}));

Vue.use(Vuex);

// Option values include the SKU so that items do not share a checksum.
const option = (sku: string, value = 'old') => ({ extension_attributes: { custom_options: [{ option_id: 1, option_value: `${sku}-${value}` }] } });

function item (sku: string, id?: number, extra: Record<string, unknown> = {}): any {
  return { sku, qty: 1, product_option: option(sku), ...(id && { server_item_id: id }), ...extra };
}

function serverItem (sku: string, id: number, qty = 1) {
  return { sku, item_id: id, quote_id: 'quote', qty, product_type: 'simple', product_option: option(sku) };
}

function createStore (items: any[]) {
  return new Store<any>({ modules: {
    checkout: { namespaced: true, getters: { isUserInCheckout: () => true } },
    cart: {
      namespaced: true,
      state: { cartItems: items },
      getters: {
        getCartItems: state => state.cartItems,
        getCartToken: () => 'quote',
        getCurrentCartHash: () => 'hash',
        canUpdateMethods: () => true,
        isSyncRequired: () => true,
        isCartSyncEnabled: () => true,
        isCartConnected: () => true,
        getPendingCouponCode: () => null
      },
      mutations,
      actions: {
        ...itemActions,
        ...mergeActions,
        ...quantityActions,
        ...synchronizeActions,
        checkProductStatus: () => ({ status: 'ok' }),
        create: () => undefined,
        applyPendingCouponInCartTransaction: () => undefined,
        updateTotalsAfterMerge: () => undefined,
        updateItemsProductData: () => undefined
      }
    }
  } });
}

function pull (...serverItems: any[]) {
  (CartService.getItems as jest.Mock).mockResolvedValue({ resultCode: 200, result: serverItems });
}

function sentItems () {
  return (CartService.updateItem as jest.Mock).mock.calls.map(([, cartItem]) => cartItem);
}

describe('synchronization of modified cart items', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (CartService.updateItem as jest.Mock).mockImplementation(async (token, cartItem) => ({
      resultCode: 200,
      result: { ...cartItem, item_id: cartItem.item_id || 99, quote_id: 'quote', product_type: 'simple' }
    }));
  });

  it('marks added items and increments, but not server imports', async () => {
    const store = createStore([item('A', 1)]);

    await store.dispatch('cart/addItem', { productToAdd: item('A'), forceServerSilence: true });
    await store.dispatch('cart/addItem', { productToAdd: item('B'), forceServerSilence: true });
    await store.dispatch('cart/addItem', { productToAdd: item('C', 3), forceServerSilence: true, source: 'server-import' });

    expect(store.state.cart.cartItems.map(({ sku, qty, isModified }) => [sku, qty, isModified])).toEqual([
      ['A', 2, true],
      ['B', 1, true],
      ['C', 1, undefined]
    ]);
  });

  it('marks a quantity change, but not a local patch', async () => {
    const store = createStore([item('A', 1), item('B', 2)]);

    await store.dispatch('cart/updateItem', { product: item('A', 1, { name: 'Renamed' }) });
    await store.dispatch('cart/updateQuantity', { product: store.state.cart.cartItems[1], qty: 2, forceServerSilence: true });

    expect(store.state.cart.cartItems.map(({ isModified }) => isModified)).toEqual([undefined, true]);
  });

  it('sends the edited item alone and keeps its options over the older server copy', async () => {
    const store = createStore([item('A', 1), item('B', 2), item('C', 3)]);
    pull(serverItem('A', 1), serverItem('B', 2), serverItem('C', 3));

    await store.dispatch('cart/editItem', { product: { ...store.state.cart.cartItems[1], product_option: option('B', 'new') } });

    expect(sentItems().map(({ sku, qty, item_id, product_option }) => [sku, qty, item_id, product_option.extension_attributes.custom_options[0].option_value])).toEqual([
      ['B', 1, 2, 'B-new']
    ]);
    expect(store.state.cart.cartItems[1]).toEqual(expect.objectContaining({ isModified: false }));
    expect(store.state.cart.cartItems[1].product_option.extension_attributes.custom_options[0].option_value).toBe('B-new');
  });

  it('takes the server quantity of an unmodified item without sending it, even with client precedence', async () => {
    const store = createStore([item('A', 1, { qty: 2 })]);
    pull(serverItem('A', 1, 3));

    await store.dispatch('cart/sync', { forceClientState: true });

    expect(store.state.cart.cartItems[0].qty).toBe(3);
    expect(sentItems()).toEqual([]);
  });

  it('removes an unmodified item missing from the server and sends a never-sent addition', async () => {
    const store = createStore([item('A', 1), item('B', 2), item('C')]);
    pull(serverItem('B', 2));

    await store.dispatch('cart/sync', { forceClientState: true });

    expect(sentItems().map(({ sku }) => sku)).toEqual(['C']);
    expect(store.state.cart.cartItems.map(({ sku }) => sku)).toEqual(['B', 'C']);
  });

  it('keeps the mark of an unsent edit until a later synchronization', async () => {
    const store = createStore([item('A', 1), item('B', 2), item('C', 3)]);
    (CartService.getItems as jest.Mock).mockResolvedValueOnce({ resultCode: 500 });

    await store.dispatch('cart/editItem', { product: { ...store.state.cart.cartItems[0], product_option: option('A', 'new') } });

    expect(store.state.cart.cartItems[0].isModified).toBe(true);
    expect(sentItems()).toEqual([]);

    pull(serverItem('A', 1), serverItem('B', 2), serverItem('C', 3));
    await store.dispatch('cart/updateQuantity', { product: store.state.cart.cartItems[1], qty: 2 });

    expect(sentItems().map(({ sku, qty, product_option }) => [sku, qty, product_option.extension_attributes.custom_options[0].option_value])).toEqual([
      ['A', 1, 'A-new'],
      ['B', 2, 'B-old']
    ]);
  });

  it.each([
    ['accepted', () => undefined],
    ['rejected', () => (CartService.updateItem as jest.Mock).mockResolvedValueOnce({ resultCode: 500, result: 'Rejected' })],
    ['failed', () => (CartService.updateItem as jest.Mock).mockRejectedValueOnce(new Error('Offline'))]
  ])('does not send an item again once its write was %s', async (_, prepare) => {
    const store = createStore([item('A', 1), item('B', 2)]);
    pull(serverItem('A', 1), serverItem('B', 2));
    prepare();

    await store.dispatch('cart/updateQuantity', { product: store.state.cart.cartItems[0], qty: 2 });
    pull(serverItem('A', 1, store.state.cart.cartItems[0].qty), serverItem('B', 2));
    await store.dispatch('cart/updateQuantity', { product: store.state.cart.cartItems[1], qty: 2 });

    expect(sentItems().map(({ sku }) => sku)).toEqual(['A', 'B']);
  });


  it('restores the server quantity when a change is rejected after it was taken from the server', async () => {
    // With all server fields present, the server pass does not refresh the item
    const confirmed = { prev_qty: 1, server_cart_id: 'quote', type_id: 'simple' };
    const store = createStore([item('A', 1, confirmed), item('B', 2, confirmed)]);
    pull(serverItem('A', 1, 3), serverItem('B', 2));
    await store.dispatch('cart/updateQuantity', { product: store.state.cart.cartItems[1], qty: 2 });

    pull(serverItem('A', 1, 3), serverItem('B', 2, 2));
    (CartService.updateItem as jest.Mock).mockResolvedValueOnce({ resultCode: 500, result: 'Rejected' });
    await store.dispatch('cart/updateQuantity', { product: store.state.cart.cartItems[0], qty: 4 });

    expect(store.state.cart.cartItems[0].qty).toBe(3);
  });

  it('sends the other changes when an item has a numeric customization value', async () => {
    const store = createStore([
      item('A', 1, { isModified: true }),
      item('B', 2, { isModified: true, product_option: option('B', 'new') })
    ]);
    pull(
      { ...serverItem('A', 1), extension_attributes: { customization_state: [{ customization_id: 'c', value: 5 }] } },
      serverItem('B', 2)
    );

    await store.dispatch('cart/sync');

    expect(sentItems().map(({ sku, item_id }) => [sku, item_id])).toEqual([['A', 1], ['B', 2]]);
    expect(store.state.cart.cartItems.map(({ isModified }) => isModified)).toEqual([false, false]);
    expect(store.state.cart.cartItems[1].product_option.extension_attributes.custom_options[0].option_value).toBe('B-new');
  });
});
