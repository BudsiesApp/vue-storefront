import {
  api,
  createCartStore,
  cartNotFound,
  deferred,
  failure,
  line,
  ok,
  plushie,
  plushieServerItem,
  product,
  sentItems,
  serverItem,
  settle,
  setupApi,
  totals
} from './cart-test-store';
import { CART_SET_ITEMS, CART_SET_PENDING_COUPON } from '../../../store/mutation-types';

const catalogProduct = (sku: string, extra: Record<string, unknown> = {}) => ({ sku, name: `Catalog ${sku}`, price_incl_tax: 10, ...extra });

const giftCardOption = () => ({
  extension_attributes: {
    am_giftcard_options: {
      am_giftcard_amount: 0,
      am_giftcard_amount_custom: 155,
      am_giftcard_image: 4,
      am_giftcard_type: 1,
      am_giftcard_recipient_email: 'recipient@example.com'
    }
  }
});

beforeEach(() => setupApi());

describe('authoritative cart read', () => {
  it('replaces the lines with the server ones and keeps the product data of known lines', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('a', 1, 3), serverItem('plushie_bundle-choice', 9, 1, { product_type: 'bundle' })]));
    const { store, state } = createCartStore({
      items: [line('a', 1, { name: 'Known' }), line('b', 2)],
      catalog: [catalogProduct('a'), catalogProduct('plushie_bundle')]
    });
    api.getTotals.mockResolvedValue(ok(totals([{ item_id: 1, qty: 3 }, { item_id: 9, qty: 1 }])));

    await store.dispatch('cart/pullServerCart');

    expect(state.cartItems).toMatchObject([
      { sku: 'a', qty: 3, server_item_id: 1, name: 'Catalog a' },
      { sku: 'plushie_bundle', server_item_id: 9 }
    ]);
    expect(api.updateItem).not.toHaveBeenCalled();

    expect(api.getTotals).toHaveBeenCalledTimes(1);
  });

  it('shows no incomplete line and applies early totals only with the complete lines', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('a', 1, 2), serverItem('new', 5)]));
    const lookup = deferred();
    const { store, state, findProducts } = createCartStore({ items: [line('a', 1)] });
    api.getTotals.mockResolvedValue(ok(totals([{ item_id: 1, qty: 2 }, { item_id: 5, qty: 1 }], 70)));
    findProducts.mockReturnValueOnce(lookup.promise);
    const writes: string[] = [];
    store.subscribe(({ type }) => writes.push(type));

    const pulling = store.dispatch('cart/pullServerCart');
    await settle();

    expect(api.getTotals).toHaveBeenCalledTimes(1);
    expect(state.cartItems).toMatchObject([{ sku: 'a', qty: 1 }]);
    expect(state.platformTotals).toBeNull();
    expect(writes).not.toContain(`cart/${CART_SET_ITEMS}`);
    expect(store.getters['cart/isCartBusy']).toBe(true);

    lookup.resolve({ items: [catalogProduct('a'), catalogProduct('new')] });
    await pulling;

    expect(state.cartItems.map(({ sku }) => sku)).toEqual(['a', 'new']);
    expect(state.platformTotals.base_grand_total).toBe(70);
    expect(store.getters['cart/isCartBusy']).toBe(false);
  });

  it('keeps known lines with server quantities and leaves out new ones when the catalog request fails', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('a', 1, 2), serverItem('new', 5)]));
    const { store, state, findProducts, getProductVariant } = createCartStore({ items: [line('a', 1, { name: 'Known' })] });
    api.getTotals.mockResolvedValue(ok(totals([{ item_id: 1, qty: 2 }, { item_id: 5, qty: 1 }], 70)));
    findProducts.mockRejectedValue(new Error('Catalog is unavailable'));

    await store.dispatch('cart/pullServerCart');
    await settle();

    expect(state.cartItems).toMatchObject([{ sku: 'a', name: 'Known', qty: 2 }]);
    expect(getProductVariant).not.toHaveBeenCalled();
    expect(state.platformTotals.base_grand_total).toBe(70);
    expect(store.getters['cart/isCartBusy']).toBe(false);
  });

  it('changes nothing when the read fails, and clears a missing cart', async () => {
    api.getItems.mockResolvedValueOnce(failure('Unavailable'));
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    await store.dispatch('cart/pullServerCart');

    expect(state.cartItems).toHaveLength(1);
    expect(state.isCartReadDue).toBe(true);
    expect(api.getTotals).not.toHaveBeenCalled();

    api.getItems.mockResolvedValueOnce(cartNotFound);
    api.getCartToken.mockResolvedValue(ok('new-quote'));
    await store.dispatch('cart/pullServerCart');
    await settle();

    expect(state.cartItems).toEqual([]);
  });

  it('corrects the cart once when the totals have other items', async () => {
    api.getItems.mockResolvedValue(ok([serverItem('a', 1)]));
    const { store } = createCartStore({ items: [line('a', 1)] });
    api.getTotals.mockResolvedValue(ok(totals([{ item_id: 1, qty: 1 }, { item_id: 2, qty: 1 }])));

    await store.dispatch('cart/syncTotals', { forceServerSync: true });
    await settle();

    expect(api.getItems).toHaveBeenCalledTimes(1);
    expect(api.getTotals).toHaveBeenCalledTimes(2);
  });
});

describe('recovery after a failed write', () => {
  it('blocks express payment until a read and then its totals succeed', async () => {
    api.updateItem.mockRejectedValueOnce(new Error('Lost'));
    api.getItems.mockResolvedValueOnce(failure('Unavailable'));
    const { store, state } = createCartStore({ items: [line('a', 1)] });
    await store.dispatch('cart/syncTotals', { forceServerSync: true });

    expect(store.getters['cart/canStartExpressCheckout']).toBe(true);

    await expect(store.dispatch('cart/editItem', { product: { ...state.cartItems[0], qty: 2 } }))
      .rejects.toThrow('Something went wrong. Please try again.');
    await settle();

    expect(store.getters['cart/canStartExpressCheckout']).toBe(false);

    // A successful change does not unblock it while the cart still cannot be read
    api.getItems.mockResolvedValue(failure('Unavailable'));
    await store.dispatch('cart/editItem', { product: { ...state.cartItems[0], qty: 3 } });
    await settle();

    expect(store.getters['cart/canStartExpressCheckout']).toBe(false);

    api.getItems.mockResolvedValue(ok([serverItem('a', 1, 2)]));
    api.getTotals.mockRejectedValueOnce(new Error('Totals are unavailable'));
    await store.dispatch('cart/pullServerCart').catch(() => undefined);
    await settle();

    expect(store.getters['cart/canStartExpressCheckout']).toBe(false);

    await store.dispatch('cart/syncTotals', { forceServerSync: true });

    expect(store.getters['cart/canStartExpressCheckout']).toBe(true);
  });
});

describe('rejected write', () => {
  const lost = 'Something went wrong. Please try again.';

  it.each([
    ['a text rejection', () => Promise.resolve(failure('Unavailable')), 'Unavailable'],
    ['a failure without a text', () => Promise.resolve({ resultCode: 500, result: { code: 'ECONNRESET' } }), lost],
    ['a blank message', () => Promise.resolve(failure(' ')), lost],
    ['a missing item', () => Promise.resolve(failure('Cart item not found', 404)), 'Cart item not found'],
    ['a gateway page', () => Promise.reject(new Error('Error with response - bad content-type!')), lost],
    ['an expired login', () => Promise.resolve({ code: 401, resultCode: 401, result: 'Not authorized' }), 'Not authorized']
  ])('of an edit reports %s before the read that follows', async (_, respond, message) => {
    api.updateItem.mockImplementationOnce(respond);
    const read = deferred();
    api.getItems.mockReturnValueOnce(read.promise);
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    await expect(store.dispatch('cart/editItem', { product: { ...state.cartItems[0], qty: 2 } }))
      .rejects.toThrow(message);
    expect(state.cartItems).toMatchObject([{ qty: 1, server_item_id: 1 }]);

    read.resolve(ok([serverItem('a', 1)]));
    await settle();

    expect(api.getItems).toHaveBeenCalledTimes(1);
  });
});

describe('add without a usable answer', () => {
  const lost = 'Something went wrong. Please try again.';
  const loseWrite = () => api.updateItem.mockRejectedValueOnce(new Error('Lost'));
  const add = (store: any, productToAdd: any) => store.dispatch('cart/addItem', { productToAdd });

  it.each([
    ['standard', () => product('a'), (qty: number) => serverItem('a', 1, qty)],
    ['custom', () => plushie('p1'), (qty: number) => plushieServerItem('p1', 1, qty)],
    [
      'gift card',
      () => product('a', { product_option: giftCardOption() }),
      (qty: number) => serverItem('a', 1, qty, { product_option: giftCardOption() })
    ]
  ])('of a %s product succeeds when the one read shows it', async (_, createProduct, saved) => {
    loseWrite();
    const read = deferred();
    api.getItems.mockReturnValueOnce(read.promise);
    const { store, state } = createCartStore({ catalog: [catalogProduct('a'), catalogProduct('plushie_bundle')] });
    let result: any;

    const adding = add(store, createProduct()).then((value: unknown) => { result = value; });
    await settle();

    expect(result).toBeUndefined();

    read.resolve(ok([saved(1)]));
    await adding;
    await settle();

    expect(result.savedItem).toMatchObject({ item_id: 1, qty: 1 });
    expect(result.clientNotifications).toHaveLength(1);
    expect(state.cartItems).toHaveLength(1);
    expect(api.updateItem).toHaveBeenCalledTimes(1);
    expect(api.getItems).toHaveBeenCalledTimes(1);
    expect(api.getTotals).toHaveBeenCalledTimes(1);
  });

  it.each([
    [2, false],
    [3, true],
    [4, true]
  ])('to a line with two units: a read with quantity %s confirms the added unit: %s', async (qty, isConfirmed) => {
    loseWrite();
    api.getItems.mockResolvedValue(ok([serverItem('a', 1, qty)]));
    const { store } = createCartStore({ items: [line('a', 1, { qty: 2 })] });

    const adding = add(store, product('a'));

    if (isConfirmed) {
      await expect(adding).resolves.toMatchObject({ savedItem: { item_id: 1 } });
    } else {
      await expect(adding).rejects.toThrow(lost);
    }
  });

  it.each([
    ['the read fails', () => failure('Unavailable')],
    ['the read has no such line', () => ok([serverItem('b', 2)])]
  ])('fails when %s, and the next click is an ordinary add', async (_, readResult) => {
    loseWrite();
    api.getItems.mockResolvedValueOnce(readResult());
    const { store } = createCartStore({ catalog: [catalogProduct('b'), catalogProduct('plushie_bundle')] });

    await expect(add(store, plushie('p1'))).rejects.toThrow(lost);
    await settle();

    expect(api.getItems).toHaveBeenCalledTimes(1);

    await add(store, plushie('p1'));

    expect(sentItems()[1]).not.toHaveProperty('item_id');
    expect(sentItems()[1]).toMatchObject({ qty: 1 });
    // No read comes before the second write
    const reads = api.getItems.mock.invocationCallOrder;
    const [, secondWrite] = api.updateItem.mock.invocationCallOrder;
    expect(reads.filter((order) => order < secondWrite)).toHaveLength(1);
  });

  it('reports a cart that the read does not find', async () => {
    loseWrite();
    api.getItems.mockResolvedValueOnce(cartNotFound);
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    await expect(add(store, product('a'))).rejects.toThrow('Your cart is no longer available. Please add your items again.');

    expect(state.cartItems).toEqual([]);
  });

  it('applies a pending coupon after a confirmed add', async () => {
    loseWrite();
    api.getItems.mockResolvedValue(ok([serverItem('a', 1)]));
    api.applyCoupon.mockResolvedValue(ok(true));
    const { store } = createCartStore({ catalog: [catalogProduct('a')] });
    store.commit(`cart/${CART_SET_PENDING_COUPON}`, 'SAVE');

    await add(store, product('a'));

    expect(api.applyCoupon).toHaveBeenCalledTimes(1);
  });

  it('confirmed by the read lets several added products continue', async () => {
    loseWrite();
    api.getItems.mockResolvedValue(ok([serverItem('a', 1)]));
    const { store, state } = createCartStore({ catalog: [catalogProduct('a')] });

    await store.dispatch('cart/addItems', { productsToAdd: [product('a'), product('b')] });

    expect(state.cartItems.map((item) => item.sku)).toEqual(['a', 'b']);
    expect(api.updateItem).toHaveBeenCalledTimes(2);
  });
});
