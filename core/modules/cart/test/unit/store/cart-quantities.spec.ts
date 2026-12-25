import {
  acceptWrites,
  api,
  createCartStore,
  deferred,
  failure,
  line,
  ok,
  sentItems,
  serverItem,
  settle,
  setupApi,
  totals
} from './cart-test-store';

beforeEach(() => {
  setupApi();
  jest.useFakeTimers();
});

afterEach(() => jest.useRealTimers());

const change = (store: any, index: number, qty: number) =>
  store.dispatch('cart/updateQuantity', { product: store.state.cart.cartItems[index], qty });

const advance = async (time: number) => {
  jest.advanceTimersByTime(time);
  await settle();
};

const shown = (store: any) => store.state.cart.cartItems.map((item: any) => store.getters['cart/getDisplayQuantity'](item));

describe('pending quantities', () => {
  it('sends each line once, one second after its last change, while totals arrive', async () => {
    const { store, state } = createCartStore({ items: [line('a', 1), line('b', 2)] });

    change(store, 0, 2);
    await advance(600);
    change(store, 0, 3);
    change(store, 1, 5);
    await store.dispatch('cart/syncTotals', { forceServerSync: true });
    await advance(999);

    expect(shown(store)).toEqual([3, 5]);
    expect(state.cartItems.map(({ qty }) => qty)).toEqual([1, 1]);
    expect(store.getters['cart/canStartExpressCheckout']).toBe(false);
    expect(api.updateItem).not.toHaveBeenCalled();

    await advance(1);

    expect(sentItems().map(({ item_id: id, qty }) => [id, qty])).toEqual([[1, 3], [2, 5]]);
    expect(state.cartItems.map(({ qty }) => qty)).toEqual([3, 5]);
    expect(state.pendingQuantities).toEqual({});
    expect(store.getters['cart/canStartExpressCheckout']).toBe(true);
  });

  it('sends one request per line when a flush meets a request that a timer started', async () => {
    const write = deferred();
    api.updateItem.mockReturnValueOnce(write.promise);
    const { store } = createCartStore({ items: [line('a', 1), line('b', 2)] });
    change(store, 0, 2);
    await advance(500);
    change(store, 1, 2);
    await advance(500);
    let isFlushed = false;

    const flush = store.dispatch('cart/flushPendingQuantities').then(() => { isFlushed = true; });
    await settle();

    expect(isFlushed).toBe(false);

    write.resolve(ok(serverItem('a', 1, 2)));
    await flush;
    await advance(2000);

    expect(sentItems().map(({ item_id: id }) => id)).toEqual([1, 2]);
  });

  it('returns to the confirmed quantity and reports the error once, also without a row', async () => {
    api.updateItem.mockResolvedValueOnce(failure('The requested qty is not available'));
    api.getItems.mockResolvedValue(ok([serverItem('a', 1)]));
    const { store, state, notifications } = createCartStore({ items: [line('a', 1)] });
    change(store, 0, 7);

    await store.dispatch('cart/flushPendingQuantities');

    expect(shown(store)).toEqual([1]);
    expect(state.isCartSyncing).toBe(false);
    expect(api.getItems).toHaveBeenCalledTimes(1);
    expect(notifications).toHaveBeenCalledTimes(1);
    expect(notifications).toHaveBeenCalledWith(expect.objectContaining({ message: 'The requested qty is not available' }));
  });

  it('keeps the value of a custom line that got a new ID and drops the one of a removed line', async () => {
    const custom = line('plushie_bundle', 1, { extension_attributes: { plushie_id: 'p1' } });
    const { store } = createCartStore({ items: [custom, line('b', 2)] });
    change(store, 0, 2);
    change(store, 1, 4);

    await store.dispatch('cart/editItem', { product: { ...custom } });

    expect(shown(store)).toEqual([2, 4]);

    await store.dispatch('cart/removeItem', { product: store.state.cart.cartItems[1] });
    await advance(1000);

    expect(sentItems().map(({ item_id: id, qty }) => [id, qty])).toEqual([[1, 1], [100, 2]]);
  });
});
