import Vue from 'vue';
import Vuex, { Store } from 'vuex';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { CartService } from '@vue-storefront/core/data-resolver';
import fillProductWithAdditionalFields from 'src/modules/budsies/helpers/fill-product-with-additional-fields.function';
import { cartHooks } from '../../../hooks';
import connectActions from '../../../store/actions/connectActions';
import itemActions from '../../../store/actions/itemActions';
import mergeActions from '../../../store/actions/mergeActions';
import productActions from '../../../store/actions/productActions';
import quantityActions from '../../../store/actions/quantityActions';
import synchronizeActions from '../../../store/actions/synchronizeActions';
import cartGetters from '../../../store/getters';
import { cartStore } from '../../../store';
import cartMutations from '../../../store/mutations';
import * as types from '../../../store/mutation-types';

jest.mock('config', () => ({ cart: { synchronize: true, serverMergeByDefault: true }, stock: {}, products: {}, entities: {} }));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { info: () => () => {}, debug: () => () => {}, error: () => () => {}, log: () => () => {}, warn: () => () => {} }
}));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({}));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $emit: jest.fn() } }));
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: { getItems: jest.fn(), updateItem: jest.fn(), deleteItem: jest.fn(), mergeGuestAndCustomer: jest.fn(), getCartToken: jest.fn() }
}));
jest.mock('../../../store/actions', () => ({}));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  productsEquals: jest.requireActual('../../../helpers/productsEquals').default,
  prepareProductsToAdd: (product) => [product],
  validateProduct: () => [],
  createCartItemForUpdate: jest.requireActual('../../../helpers/createCartItemForUpdate').default,
  createDiffLog: () => new (jest.requireActual('../../../helpers/createDiffLog').DiffLog)(),
  notifications: { createNotifications: () => [], productAddedToCart: () => ({}), productQuantityUpdated: () => ({}) }
}));
jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  onlineHelper: { isOnline: true },
  calcItemsHmac: (items, token) => JSON.stringify([token, items.map(({ sku, qty }) => [sku, qty])])
}));
jest.mock('src/modules/customization-system', () => ({ isEmailCustomization: () => false, isFileUploadValue: () => false, getCartItemExtensionAttributes: () => ({}) }));
jest.mock('src/modules/shared', () => ({
  getProductOptions: jest.requireActual('src/modules/shared/helpers/get-product-options.function').getProductOptions
}));

Vue.use(Vuex);

const bundleOptions = { extension_attributes: { bundle_options: [{ option_id: 1, option_qty: 1, option_selections: [11] }] } };

function createServerItem (id: number, sku: string, data: Record<string, any> = {}) {
  return { item_id: id, sku, qty: 1, quote_id: 'quote', product_type: 'simple', ...data };
}

describe('cart with failed product lookups', () => {
  let isSearchDown: boolean;
  let failingSkus: string[];
  let catalog: Record<string, any>;
  let magentoItems: any[];
  let store: Store<any>;
  let syncTotals: jest.Mock;
  let checkStock: jest.Mock;

  const cartItems = () => store.getters['cart/getCartItems'];
  const deletedIds = () => jest.mocked(CartService.deleteItem).mock.calls.map(([, item]) => item.item_id);
  const failedIds = () => store.state.cart.failedImportItemIds;
  const pull = () => store.dispatch('cart/pullServerCart', true);
  const changeQuantity = (sku: string, qty: number) => store.dispatch('cart/updateClientAndServerItem', {
    product: { ...cartItems().find(item => item.sku === sku), qty },
    forceClientState: true,
    waitForTotalsUpdate: true
  });

  function search (skus: string[], commit): any[] {
    // OpenSearch rejects a batch that contains an undefined SKU
    if (isSearchDown || skus.some(sku => !sku || failingSkus.includes(sku))) throw new Error('search failed');
    const items = skus.filter(sku => catalog[sku]).map(sku => ({ ...catalog[sku] }));
    items.forEach(item => commit('loaded', item));
    return items;
  }

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(EventBus.$emit).mockImplementation((event, payload) => {
      if (event === 'cart-prepare-item-product') fillProductWithAdditionalFields(payload);
    });
    isSearchDown = false;
    failingSkus = [];
    catalog = {
      simple: { sku: 'simple', name: 'Simple', type_id: 'simple' },
      bundle: { sku: 'bundle', name: 'Bundle', type_id: 'bundle' },
      other: { sku: 'other', name: 'Other', type_id: 'simple' }
    };
    magentoItems = [];
    syncTotals = jest.fn();
    checkStock = jest.fn(() => ({ status: 'ok' }));
    jest.mocked(CartService.getItems).mockImplementation(async () => ({ resultCode: 200, result: JSON.parse(JSON.stringify(magentoItems)) }) as any);
    jest.mocked(CartService.updateItem).mockImplementation(async (_, item: any) => {
      let magentoItem = magentoItems.find(({ item_id }) => item_id === item.item_id);
      if (!magentoItem) {
        magentoItem = createServerItem(100, item.sku);
        magentoItems.push(magentoItem);
      }
      magentoItem.qty = item.qty;
      return { resultCode: 200, result: { ...magentoItem } } as any;
    });
    jest.mocked(CartService.deleteItem).mockImplementation(async (_, { item_id }: any) => {
      magentoItems = magentoItems.filter(item => item.item_id !== item_id);
      return { resultCode: 200, result: true } as any;
    });
    store = new Vuex.Store({ modules: {
      user: { namespaced: true, getters: { getUserToken: () => 'user', getToken: () => 'user' } },
      checkout: { namespaced: true, getters: { isUserInCheckout: () => false } },
      stock: { namespaced: true, actions: { queueCheck: () => checkStock() } },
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
          single: async ({ commit }, { options }) => search([options.sku], commit)[0] || null
        }
      },
      cart: {
        namespaced: true,
        state: { ...(cartStore.state as () => any)(), cartServerToken: 'quote' },
        getters: cartGetters,
        mutations: cartMutations,
        actions: {
          ...connectActions, ...itemActions, ...mergeActions, ...productActions, ...quantityActions, ...synchronizeActions,
          syncTotals, applyPendingCouponInCartTransaction: () => {}
        }
      }
    } });
  });

  it('completes an accepted change when the product refresh fails', async () => {
    magentoItems = [createServerItem(1, 'simple')];
    await pull();
    store.state.cart.cartItems.push({ sku: 'unknown', name: 'Kept', qty: 1, server_item_id: 2, server_cart_id: 'quote' });
    magentoItems.push(createServerItem(2, 'unknown'));
    isSearchDown = true;

    await expect(changeQuantity('simple', 3)).resolves.toBeUndefined();

    expect(magentoItems[0].qty).toBe(3);
    expect(cartItems()).toMatchObject([{ sku: 'simple', name: 'Simple', qty: 3 }, { sku: 'unknown', name: 'Kept' }]);
  });

  it.each(['login', 'recovery'])('completes %s with a discontinued product and refreshes the others', async flow => {
    store.state.cart.cartItems = [{ sku: 'old', qty: 1 }];
    magentoItems = [createServerItem(1, 'gone', { product_type: 'bundle', product_option: bundleOptions }), createServerItem(2, 'simple')];
    jest.mocked(CartService.mergeGuestAndCustomer).mockResolvedValue({ resultCode: 200, result: 'customer-quote' } as any);

    if (flow === 'login') await store.dispatch('cart/mergeGuestAndCustomer');
    else await pull();

    expect(cartItems()).toMatchObject([{ sku: 'gone', server_item_id: 1, product_option: bundleOptions }, { sku: 'simple', name: 'Simple' }]);
    expect(failedIds()).toEqual([]);

    catalog.simple.name = 'Renamed';
    await changeQuantity('simple', 2);
    expect(cartItems()[1].name).toBe('Renamed');
  });

  it('drops an absent product that Magento returns without options', async () => {
    magentoItems = [createServerItem(1, 'gone'), createServerItem(2, 'gone-variant', { product_type: 'configurable' })];
    await pull();
    expect(cartItems()).toEqual([]);
    expect(failedIds()).toEqual([]);
  });

  it('still reports write and totals failures while products are unavailable', async () => {
    magentoItems = [createServerItem(1, 'simple')];
    await pull();
    isSearchDown = true;

    syncTotals.mockRejectedValueOnce(new Error('totals failed'));
    await expect(changeQuantity('simple', 2)).rejects.toThrow('totals failed');

    jest.mocked(CartService.updateItem).mockResolvedValueOnce({ resultCode: 500, result: 'write failed' } as any);
    await expect(store.dispatch('cart/updateClientAndServerItem', {
      product: { sku: 'simple', qty: 5 }, forceClientState: true, waitForTotalsUpdate: true
    })).rejects.toThrow('Something went wrong');
  });

  it('keeps skipped items through repeated failures and restores each once', async () => {
    magentoItems = [
      createServerItem(1, 'simple', { qty: 2 }),
      createServerItem(2, 'bundle', { qty: 3, product_type: 'bundle', product_option: bundleOptions })
    ];
    const afterAddToCart = jest.fn();
    cartHooks.afterAddToCart(afterAddToCart);
    isSearchDown = true;
    await pull();
    expect(cartItems()).toEqual([]);

    // The customer adds another product from a page that was already open
    await store.dispatch('cart/addItem', { productToAdd: { ...catalog.other, qty: 1 } });
    await changeQuantity('other', 2);
    expect(magentoItems.map(({ item_id }) => item_id)).toEqual([1, 2, 100]);
    expect(cartItems()).toMatchObject([{ sku: 'other', qty: 2 }]);

    isSearchDown = false;
    afterAddToCart.mockClear();
    jest.mocked(CartService.updateItem).mockClear();
    await changeQuantity('other', 3);

    expect(cartItems()).toHaveLength(3);
    expect(cartItems()).toEqual(expect.arrayContaining([
      expect.objectContaining({ sku: 'simple', server_item_id: 1, qty: 2 }),
      expect.objectContaining({ sku: 'bundle', server_item_id: 2, qty: 3, product_option: bundleOptions })
    ]));
    expect(failedIds()).toEqual([]);
    expect(CartService.updateItem).toHaveBeenCalledTimes(1);
    expect(afterAddToCart.mock.calls.map(([{ source }]) => source)).toEqual(['server-import', 'server-import']);
    expect(deletedIds()).toEqual([]);

    await changeQuantity('other', 4);
    expect(cartItems()).toHaveLength(3);
  });

  it.each([
    ['simple', 1, {}],
    ['simple', 3, {}],
    ['bundle', 3, { product_type: 'bundle', product_option: bundleOptions }]
  ])('adds a %s to its skipped line of %i', async (sku, qty, data) => {
    magentoItems = [createServerItem(1, sku, { qty, ...data })];
    isSearchDown = true;
    await pull();
    isSearchDown = false;

    await store.dispatch('cart/addItem', { productToAdd: { ...catalog[sku], product_option: data.product_option, qty: 1 } });

    expect(magentoItems).toEqual([createServerItem(1, sku, { qty: qty + 1, ...data })]);
    expect(cartItems()).toMatchObject([{ sku, server_item_id: 1, qty: qty + 1 }]);
    expect(failedIds()).toEqual([]);

    await store.dispatch('cart/sync', { forceSync: true, forceClientState: true });
    expect(magentoItems[0].qty).toBe(qty + 1);
    expect(CartService.updateItem).toHaveBeenCalledTimes(1);

    await store.dispatch('cart/removeItem', { product: cartItems()[0] });
    expect(magentoItems).toEqual([]);
  });

  it.each([
    ['repeated', 1, 11],
    ['revised', 1, 12],
    ['revised', 2, 12]
  ])('replaces a skipped extra charge with a %s link of quantity %i', async (_, qty, selection) => {
    const chargeOptions = (id: number) => ({ extension_attributes: { bundle_options: [{ option_id: 1, option_qty: 1, option_selections: [id] }] } });
    catalog.charge = { sku: 'charge', type_id: 'bundle' };
    magentoItems = [createServerItem(1, 'charge', { product_type: 'bundle', product_option: chargeOptions(11), extension_attributes: { plushie_id: 5 } })];
    isSearchDown = true;
    await pull();
    isSearchDown = false;

    await store.dispatch('cart/addItem', {
      productToAdd: { ...catalog.charge, qty, product_option: chargeOptions(selection), extension_attributes: { plushie_id: '5' } }
    });
    await store.dispatch('cart/sync', { forceSync: true, forceClientState: true });

    expect(jest.mocked(CartService.updateItem).mock.calls.map(([, item]) => item)).toEqual([
      expect.objectContaining({ item_id: 1, qty, product_option: expect.objectContaining({ extension_attributes: expect.objectContaining(chargeOptions(selection).extension_attributes) }) })
    ]);
    expect(magentoItems).toMatchObject([{ item_id: 1, qty }]);
    expect(cartItems()).toMatchObject([{ sku: 'charge', server_item_id: 1, qty }]);
    expect(failedIds()).toEqual([]);
    expect(deletedIds()).toEqual([]);
  });

  it.each([1, 2])('shows the original extra charge when Magento rejects a revised link of quantity %i', async qty => {
    const selected = (id: number) => ({
      product_option: { extension_attributes: { bundle_options: [{ option_id: 1, option_qty: 1, option_selections: [id] }] } },
      extension_attributes: { plushie_id: '5', customization_state: [{ customization_id: 'fee', value: `value-${id}` }] }
    });
    catalog.charge = { sku: 'charge', type_id: 'bundle' };
    magentoItems = [createServerItem(1, 'charge', { product_type: 'bundle', ...selected(11) })];
    isSearchDown = true;
    await pull();
    isSearchDown = false;
    const add = () => store.dispatch('cart/addItem', { productToAdd: { ...catalog.charge, qty, ...selected(12) } });

    jest.mocked(CartService.updateItem).mockResolvedValueOnce({ resultCode: 400, result: 'rejected' } as any);
    await expect(add()).rejects.toThrow();

    expect(cartItems()).toMatchObject([{ server_item_id: 1, qty: 1, ...selected(11) }]);
    await store.dispatch('cart/sync', { forceSync: true, forceClientState: true });
    expect(CartService.updateItem).toHaveBeenCalledTimes(1);
    expect(deletedIds()).toEqual([]);

    // The link page removes the visible charge before adding the new one
    await store.dispatch('cart/removeItem', { product: cartItems()[0] });
    await add();
    expect(CartService.updateItem).toHaveBeenCalledTimes(2);
    expect(CartService.updateItem).toHaveBeenLastCalledWith('quote', expect.objectContaining({
      qty,
      product_option: expect.objectContaining({ extension_attributes: expect.objectContaining(selected(12).product_option.extension_attributes) })
    }));
    expect(magentoItems).toMatchObject([{ sku: 'charge', qty }]);
  });

  it('shows the skipped line unchanged when Magento rejects the addition', async () => {
    magentoItems = [createServerItem(1, 'simple', { qty: 3 })];
    isSearchDown = true;
    await pull();
    isSearchDown = false;
    const add = () => store.dispatch('cart/addItem', { productToAdd: { ...catalog.simple, qty: 1 } });

    jest.mocked(CartService.updateItem).mockResolvedValueOnce({ resultCode: 500, result: 'write failed' } as any);
    await expect(add()).rejects.toThrow();
    expect(cartItems()).toMatchObject([{ sku: 'simple', server_item_id: 1, qty: 3 }]);

    await add();
    expect(magentoItems).toMatchObject([{ item_id: 1, qty: 4 }]);
  });

  it('deletes only the item the customer removes', async () => {
    magentoItems = [createServerItem(1, 'simple'), createServerItem(2, 'late'), createServerItem(3, 'other')];
    isSearchDown = true;
    await pull();
    isSearchDown = false;
    failingSkus = ['late'];
    await store.dispatch('cart/sync', { forceSync: true, forceClientState: true });
    expect(cartItems().map(({ sku }) => sku)).toEqual(['simple', 'other']);

    await store.dispatch('cart/removeItem', { product: cartItems()[0] });

    expect(deletedIds()).toEqual([1]);
    expect(magentoItems.map(({ item_id }) => item_id)).toEqual([2, 3]);
  });

  it('keeps protecting an item that search finds but the cart cannot add', async () => {
    magentoItems = [createServerItem(1, 'simple'), createServerItem(2, 'other')];
    isSearchDown = true;
    await pull();
    isSearchDown = false;

    checkStock.mockImplementation(() => { throw new Error('stock failed'); });
    await store.dispatch('cart/sync', { forceSync: true, forceClientState: true });
    checkStock.mockImplementation(() => ({ status: 'ok' }));
    await store.dispatch('cart/sync', { forceSync: true, forceClientState: true });

    expect(deletedIds()).toEqual([]);
    expect(cartItems().map(({ sku }) => sku)).toEqual(['simple', 'other']);
  });

  it('forgets skipped items only when the cart is replaced', async () => {
    magentoItems = [createServerItem(1, 'simple')];
    isSearchDown = true;
    await pull();

    store.commit(`cart/${types.CART_LOAD_CART_SERVER_TOKEN}`, 'quote');
    expect(failedIds()).toEqual([1]);

    store.commit(`cart/${types.CART_LOAD_CART_SERVER_TOKEN}`, 'another-quote');
    expect(failedIds()).toEqual([]);
  });

  it('changes nothing in a dry run', async () => {
    magentoItems = [createServerItem(1, 'simple')];
    isSearchDown = true;
    await store.dispatch('cart/sync', { forceSync: true, dryRun: true });
    expect(failedIds()).toEqual([]);

    await pull();
    store.state.cart.cartItems = [{ sku: 'simple', qty: 1 }];
    await store.dispatch('cart/sync', { forceSync: true, dryRun: true, forceClientState: true });

    expect(failedIds()).toEqual([1]);
    expect(deletedIds()).toEqual([]);
  });
});
