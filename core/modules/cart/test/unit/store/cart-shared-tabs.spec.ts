import {
  api,
  CART_ID,
  createCartStore,
  deferred,
  line,
  NEW_CART_ID,
  ok,
  receive,
  serverItem,
  settle,
  setupApi,
  storedTotals,
  totals
} from './cart-test-store';
let visibility = 'visible';

beforeEach(() => {
  setupApi();
  jest.useFakeTimers();
  localStorage.clear();
  visibility = 'visible';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
});

afterEach(() => jest.useRealTimers());

const advance = async (time: number) => {
  jest.advanceTimersByTime(time);
  await settle();
};

describe('changes from another tab', () => {
  it('shows them immediately and confirms a burst with one read', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('a', 1, 3)]));
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    receive('current-cart', [line('a', 1, { qty: 2 })]);
    await advance(500);
    receive('current-cart', [line('a', 1, { qty: 3 })]);

    expect(state.cartItems[0].qty).toBe(3);

    await advance(1000);

    expect(api.getItems).toHaveBeenCalledTimes(1);
    expect(api.updateItem).not.toHaveBeenCalled();
    expect(api.getTotals).toHaveBeenCalledTimes(1);
    await store.dispatch('cart/waitForIdle');
  });

  it('does not read or refresh after a change of prices only', async () => {
    const { state } = createCartStore({ items: [line('a', 1, { checksum: 'same' })] });

    receive('current-cart', [line('a', 1, { checksum: 'same', price_incl_tax: 20 })]);
    await advance(1000);

    expect(state.cartItems[0].price_incl_tax).toBe(20);
    expect(api.getItems).not.toHaveBeenCalled();
  });

  it('publishes nothing when the server agrees', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('a', 1, 2)]));
    const { state } = createCartStore({ items: [line('a', 1)] });
    const { getServerItemFields } = jest.requireActual('../../../helpers/get-server-item-fields.function');
    const items = [line('a', 1, { qty: 2, checksum: getServerItemFields(serverItem('a', 1, 2)).checksum })];

    receive('current-cart', items);
    await advance(1000);

    expect(api.getItems).toHaveBeenCalledTimes(1);
    expect(api.getTotals).not.toHaveBeenCalled();
    expect(state.cartItems).toEqual(items);
  });

  it('waits in a hidden tab and catches up when it is opened', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('a', 1, 2)]));
    const { store, state } = createCartStore({ items: [line('a', 1)] });
    visibility = 'hidden';

    // A change that the hidden tab got no event for
    localStorage.setItem('shop/cart/current-cart', JSON.stringify([line('a', 1, { qty: 2 })]));
    receive('current-cart-token', CART_ID);
    await advance(5000);

    expect(api.getItems).not.toHaveBeenCalled();

    visibility = 'visible';
    await store.dispatch('cart/checkSharedCart');
    await settle();

    expect(state.cartItems[0].qty).toBe(2);
    expect(api.getItems).toHaveBeenCalledTimes(1);
  });

  it('reads the cart when the browser is online again', async () => {
    const { store } = createCartStore({ items: [line('a', 1)] });

    await store.dispatch('cart/checkSharedCart', { isOnline: true });

    expect(api.getItems).toHaveBeenCalledTimes(1);
  });

  it('pays with received totals only after an own refresh of the cart, and shows them before', async () => {
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    receive('current-totals', storedTotals([{ item_id: 1, qty: 1 }], 100));

    expect(state.platformTotals).toBeNull();
    expect(store.getters['cart/getTotals']).toEqual([{ code: 'grand_total', value: 100 }]);
    expect(store.getters['cart/canStartExpressCheckout']).toBe(false);

    await store.dispatch('cart/syncTotals', { forceServerSync: true });
    receive('current-totals', storedTotals([{ item_id: 1, qty: 1 }], 150));

    expect(state.platformTotals.base_grand_total).toBe(150);
  });

  it.each([
    ['another cart', storedTotals([{ item_id: 1, qty: 1 }], 100, 'old-quote')],
    ['other quantities', storedTotals([{ item_id: 1, qty: 2 }], 100)]
  ])('does not show totals of %s', (_, received) => {
    const { store } = createCartStore({ items: [line('a', 1)] });

    receive('current-totals', received);

    expect(store.getters['cart/getTotals']).toEqual([{ code: 'calculated' }]);
  });

  it('takes another cart ID with its items', () => {
    const { state } = createCartStore({ items: [line('a', 1)] });

    receive('current-cart-token', NEW_CART_ID);

    expect(state.cartServerToken).toBe(NEW_CART_ID);
    expect(state.cartItems).toEqual([]);

    receive('current-cart', [line('b', 2)]);

    expect(state.cartItems).toMatchObject([{ sku: 'b' }]);
  });

  it('repeats a read that newer shared data made obsolete', async () => {
    const read = deferred();
    api.getItems.mockReturnValueOnce(read.promise).mockResolvedValue(ok([serverItem('a', 1, 2)]));
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    const pulling = store.dispatch('cart/pullServerCart');
    await settle();
    receive('current-cart', [line('a', 1, { qty: 2 })]);
    read.resolve(ok([serverItem('a', 1, 1)]));
    await pulling;

    expect(api.getItems).toHaveBeenCalledTimes(2);
    expect(state.cartItems[0].qty).toBe(2);
  });
});
