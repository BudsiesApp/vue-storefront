import {
  api,
  CART_ID,
  cartNotFound,
  createCartStore,
  deferred,
  failure,
  line,
  NEW_CART_ID,
  ok,
  product,
  receive,
  serverItem,
  setStored,
  settle,
  setupApi,
  storedTotals,
  totals
} from './cart-test-store';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { StorageManager } from '@vue-storefront/core/lib/storage-manager';
import * as types from '../../../store/mutation-types';

beforeEach(() => {
  setupApi();
  jest.useFakeTimers();
  localStorage.clear();
});

afterEach(() => jest.useRealTimers());

function replaceCart (store: any, pendingCoupon?: string) {
  store.commit(`cart/${types.CART_LOAD_CART_SERVER_TOKEN}`, NEW_CART_ID);
  store.commit(`cart/${types.CART_LOAD_CART}`, [line('new', 9)]);
  if (pendingCoupon) store.commit(`cart/${types.CART_SET_PENDING_COUPON}`, pendingCoupon);
}

const copyLines = (state: any, qty: number) => state.cartItems.map((item) => ({ ...item, qty }));

const confirmShared = async () => {
  jest.advanceTimersByTime(1000);
  await settle();
};

describe('connection that ends or is overtaken while its request runs', () => {
  it('does not restore a cart after a logout', async () => {
    const token = deferred();
    api.getCartToken.mockReturnValue(token.promise);
    const { store, state } = createCartStore({ token: null, userToken: 'user' });

    const connection = store.dispatch('cart/connect');
    await settle();
    await store.dispatch('cart/disconnect');
    token.resolve(ok(CART_ID));
    await connection;

    expect(state.cartServerToken).toBeNull();
    expect(api.getItems).not.toHaveBeenCalled();
  });

  it('adds to the cart that another tab created meanwhile, not to the own late one', async () => {
    const token = deferred();
    api.getCartToken.mockReturnValue(token.promise);
    const { store, state } = createCartStore({ token: null });

    const add = store.dispatch('cart/addItem', { productToAdd: product('mug') });
    await settle();
    receive('current-cart-token', 'other');
    token.resolve(ok('late'));
    await add;

    expect(state.cartServerToken).toBe('other');
    expect(api.updateItem).toHaveBeenCalledWith('other', expect.objectContaining({ sku: 'mug' }));
  });

  it('does not select the merged cart after a logout', async () => {
    const merge = deferred();
    api.mergeGuestAndCustomer.mockReturnValue(merge.promise);
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    const merging = store.dispatch('cart/mergeGuestAndCustomer');
    await settle();
    await store.dispatch('cart/disconnect');
    merge.resolve(ok('customer'));
    await merging;

    expect(state.cartServerToken).toBeNull();
    expect(api.getItems).not.toHaveBeenCalled();
  });
});

describe('methods lookup that the replaced cart started', () => {
  it.each([
    ['cart/syncPaymentMethods', 'getPaymentMethods' as const],
    ['cart/syncShippingMethods', 'getShippingMethods' as const]
  ])('%s does not clear the new cart', async (action, request) => {
    const response = deferred();
    api[request].mockReturnValue(response.promise);
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    const lookup = store.dispatch(action, { forceServerSync: true });
    await settle();
    replaceCart(store);
    response.resolve(cartNotFound);
    await lookup;

    expect(state.cartServerToken).toBe(NEW_CART_ID);
    expect(state.cartItems).toHaveLength(1);
    expect(state.isShippingMethodsSyncing).toBe(false);
    expect(state.isPaymentMethodsSyncing).toBe(false);
  });
});

describe('changes of another tab that overtake running work', () => {
  it('drops the payment amount and leaves checkout after the last line is removed there', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('a', 1)]));
    const { store, state } = createCartStore({ items: [line('a', 1)] });
    await store.dispatch('cart/pullServerCart');
    expect(store.getters['cart/getPaymentTotals']).not.toBeNull();
    api.getItems.mockResolvedValue(ok([]));
    api.getTotals.mockClear();

    receive('current-cart', []);

    expect(store.getters['cart/getPaymentTotals']).toBeNull();
    expect(EventBus.$emit).toHaveBeenCalledWith('cart-after-delete', { items: [] });
    await confirmShared();
    expect(state.cartItems).toEqual([]);
    expect(api.getTotals).not.toHaveBeenCalled();
  });

  async function overtake (start: (store: any) => Promise<unknown>, qty: number, synced: boolean) {
    api.getItems.mockResolvedValue(ok([serverItem('a', 1, qty)]));
    const context = createCartStore({ items: [line('a', 1)] });
    const { store } = context;
    if (synced) await store.dispatch('cart/pullServerCart').then(() => api.getItems.mockResolvedValue(ok([serverItem('a', 1, qty)])));
    const response = deferred();
    api.getTotals.mockClear();
    api.getTotals.mockReturnValueOnce(response.promise);
    api.getTotals.mockResolvedValue(ok(totals([{ item_id: 1, qty }], 80)));

    const work = start(store);
    await settle();
    receive('current-cart', copyLines(context.state, qty));
    receive('current-totals', storedTotals([{ item_id: 1, qty }], 80));
    response.resolve(ok(totals([{ item_id: 1, qty: 1 }], 100)));
    await work;
    await confirmShared();

    return context;
  }

  it('does not let an older first answer replace a newer coupon amount of the same lines', async () => {
    const { store, state } = await overtake((store) => store.dispatch('cart/syncTotals', { forceServerSync: true }), 1, false);

    expect(api.getTotals).toHaveBeenCalledTimes(2);
    expect(state.platformTotals.grand_total).toBe(80);
    expect(store.getters['cart/getPaymentTotals'].grand_total).toBe(80);
  });

  it('writes nothing back while the tab takes over the stored cart', async () => {
    const setItem = jest.fn(async () => undefined);
    jest.mocked(StorageManager.get).mockReturnValue({ setItem } as any);
    // The read that follows is held: its correction is a write of its own
    api.getItems.mockReturnValue(deferred().promise);
    const { store, state, storageSync } = createCartStore({ items: [line('a', 1)] });
    store.subscribe(storageSync.setItems);
    setStored('current-cart-token', CART_ID);
    setStored('current-cart', [line('a', 1, { qty: 2 })]);

    store.dispatch('cart/checkSharedCart');
    await settle();

    expect(state.cartItems[0].qty).toBe(2);
    expect(setItem).not.toHaveBeenCalled();
  });
});
