import {
  api,
  CART_ID,
  createCartStore,
  deferred,
  line,
  NEW_CART_ID,
  ok,
  product,
  serverItem,
  settle,
  setupApi,
  totals
} from './cart-test-store';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';

beforeEach(() => setupApi());

const events = () => jest.mocked(EventBus.$emit).mock.calls.map(([name]) => name);

describe('order of cart requests', () => {
  it('runs writes and reads in the requested order and stays busy without a gap', async () => {
    const calls: string[] = [];
    const write = deferred();
    api.updateItem.mockImplementationOnce(() => { calls.push('update'); return write.promise; });
    api.getItems.mockImplementation(async () => { calls.push('read'); return ok([serverItem('a', 1), serverItem('b', 2)]); });
    api.deleteItem.mockImplementation(async () => { calls.push('delete'); return ok(true); });
    const { store, state } = createCartStore({ items: [line('a', 1)] });
    const busy: boolean[] = [];
    store.watch(state => state.cart.isCartSyncing, value => busy.push(value));

    const adding = store.dispatch('cart/addItem', { productToAdd: product('b') });
    const pulling = store.dispatch('cart/pullServerCart');
    const removing = store.dispatch('cart/removeItem', { product: state.cartItems[0] });
    await settle();

    expect(calls).toEqual(['update']);

    write.resolve(ok(serverItem('b', 2)));
    await Promise.all([adding, pulling, removing]);
    await store.dispatch('cart/waitForIdle');
    await settle();

    expect(calls).toEqual(['update', 'read', 'delete']);
    expect(busy).toEqual([true, false]);
  });

  it('continues after a rejected operation', async () => {
    api.updateItem.mockRejectedValueOnce(new Error('Lost'));
    const { store } = createCartStore();

    const failed = store.dispatch('cart/addItem', { productToAdd: product('a') });
    const next = store.dispatch('cart/addItem', { productToAdd: product('b') });

    await expect(failed).rejects.toThrow();
    await next;

    expect(api.updateItem).toHaveBeenCalledTimes(2);
  });

  it('reconnects a cart that a running change finds missing without waiting for itself', async () => {
    api.updateItem.mockResolvedValueOnce({ resultCode: 404, result: 'No such entity with cartId = 1' });
    api.getCartToken.mockResolvedValue(ok(NEW_CART_ID));
    const { store, state } = createCartStore({ items: [line('a', 1)], userToken: 'customer' });

    await expect(store.dispatch('cart/addItem', { productToAdd: product('b') })).rejects.toThrow();
    await store.dispatch('cart/waitForIdle');

    expect(state.cartServerToken).toBe(NEW_CART_ID);
    expect(state.syncPromise).toBeNull();
  });
});

describe('connections', () => {
  it('reads the customer cart once on connect', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('a', 1)]));
    const { store, state } = createCartStore({ token: null, userToken: 'customer' });

    await store.dispatch('cart/synchronizeCart');

    expect(api.getCartToken).toHaveBeenCalledTimes(1);
    expect(api.getItems).toHaveBeenCalledTimes(1);
    expect(state.cartItems).toMatchObject([{ sku: 'a' }]);
    expect(events()).toContain('cart-connected');
  });

  it('drops items of a guest without a cart and reports the creation', async () => {
    const { store, state } = createCartStore({ token: null, items: [line('a', 1)] });

    await store.dispatch('cart/synchronizeCart');

    expect(state.cartItems).toEqual([]);
    expect(api.getCartToken).not.toHaveBeenCalled();
    expect(events()).toContain('cart-created');
  });

  it('merges a guest cart into the customer one with a single read', async () => {
    api.mergeGuestAndCustomer.mockResolvedValue(ok(NEW_CART_ID));
    api.getItems.mockResolvedValue(ok([serverItem('a', 8, 2)]));
    const { store, state } = createCartStore({ items: [line('a', 1)], userToken: 'customer' });

    await store.dispatch('cart/mergeGuestAndCustomer');

    expect(api.mergeGuestAndCustomer).toHaveBeenCalledTimes(1);
    expect(api.getItems).toHaveBeenCalledTimes(1);
    expect(state.cartServerToken).toBe(NEW_CART_ID);
    expect(state.cartItems).toMatchObject([{ server_item_id: 8, qty: 2 }]);
    expect(api.updateItem).not.toHaveBeenCalled();
  });

  it('keeps the lines when the cart connects with the same ID', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('a', 1)]));
    const { store, state } = createCartStore({ items: [line('a', 1, { name: 'Known' })] });

    await store.dispatch('cart/connect');

    expect(state.cartServerToken).toBe(CART_ID);
    expect(state.cartGeneration).toBe(0);
  });
});

describe('coupon that waits for the cart', () => {
  const coupon = { coupon_code: 'SAVE' };

  it('is applied after the refresh of the first add, followed by another refresh', async () => {
    const calls: string[] = [];
    api.applyCoupon.mockImplementation(async () => { calls.push('coupon'); return ok(true); });
    const { store, state } = createCartStore();
    api.getTotals.mockImplementation(async () => {
      calls.push('totals');

      return ok({ ...totals([{ item_id: 100, qty: 1 }]), ...(calls.includes('coupon') ? coupon : {}) });
    });
    state.pendingCouponCode = 'SAVE';

    await store.dispatch('cart/addItem', { productToAdd: product('a') });

    expect(calls).toEqual(['totals', 'coupon', 'totals']);
  });

  it('does not replace the active coupon of the cart', async () => {
    const { store, state } = createCartStore();
    api.getTotals.mockResolvedValue(ok({ ...totals([{ item_id: 100, qty: 1 }]), coupon_code: 'ACTIVE' }));
    state.pendingCouponCode = 'SAVE';

    await store.dispatch('cart/addItem', { productToAdd: product('a') });

    expect(api.applyCoupon).not.toHaveBeenCalled();
  });
});
