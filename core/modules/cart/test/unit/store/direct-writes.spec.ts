import {
  api,
  cartNotFound,
  createCartStore,
  failure,
  deferred,
  line,
  NEW_CART_ID,
  ok,
  plushie,
  product,
  sentItems,
  serverItem,
  settle,
  setupApi
} from './cart-test-store';
import fillProductWithAdditionalFields from 'src/modules/budsies/helpers/fill-product-with-additional-fields.function';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { cartHooks } from '../../../hooks';
import { CART_LOAD_CART_SERVER_TOKEN } from '../../../store/mutation-types';

const addedMessage = 'Product has been added to the cart!';
const messages = (result: any) => result.clientNotifications.map(({ message }) => message);

beforeEach(() => setupApi());

describe('direct add', () => {
  it('changes the cart only after the server saved the item, with one request per add', async () => {
    const write = deferred();
    api.updateItem.mockReturnValueOnce(write.promise);
    const { store, state } = createCartStore();

    const adding = store.dispatch('cart/addItem', { productToAdd: product('mug') });
    await settle();

    expect(state.cartItems).toEqual([]);
    expect(store.getters['cart/IS_CART_SYNCING']).toBe(true);

    write.resolve(ok(serverItem('mug', 7)));

    expect(messages(await adding)).toEqual([addedMessage]);
    expect(state.cartItems).toMatchObject([{ sku: 'mug', qty: 1, server_item_id: 7 }]);
    expect(api.updateItem).toHaveBeenCalledTimes(1);
    expect(api.getItems).not.toHaveBeenCalled();
    expect(api.getCartToken).not.toHaveBeenCalled();
  });

  it('creates the first cart without reading it', async () => {
    const { store, state } = createCartStore({ token: '' });

    await store.dispatch('cart/addItem', { productToAdd: product('mug') });

    expect(api.getCartToken).toHaveBeenCalledTimes(1);
    expect(api.getItems).not.toHaveBeenCalled();
    expect(state.cartItems).toHaveLength(1);
  });

  it('sends no item when the cart cannot be created', async () => {
    api.getCartToken.mockResolvedValue(failure('Cart service is unavailable'));
    const { store, state } = createCartStore({ token: '' });

    await expect(store.dispatch('cart/addItem', { productToAdd: product('mug') }))
      .rejects.toThrow('Cart service is unavailable');
    expect(api.updateItem).not.toHaveBeenCalled();
    expect(api.getItems).not.toHaveBeenCalled();
    expect(state.cartItems).toEqual([]);
  });

  it('leaves joining equal standard products to the server', async () => {
    api.updateItem.mockResolvedValue(ok(serverItem('mug', 7, 3)));
    const { store, state } = createCartStore({ items: [line('mug', 7, { qty: 2 })] });

    const result = await store.dispatch('cart/addItem', { productToAdd: product('mug') });

    expect(sentItems()).toMatchObject([{ sku: 'mug', qty: 1 }]);
    expect(sentItems()[0]).not.toHaveProperty('item_id');
    expect(state.cartItems).toMatchObject([{ server_item_id: 7, qty: 3 }]);
    expect(messages(result)).toEqual([addedMessage]);
  });

  it('adds to the quantity of an equal line with options and keeps different options apart', async () => {
    const withOption = (value: string) => ({
      product_option: { extension_attributes: { custom_options: [{ option_id: 1, option_value: value }] } }
    });
    const { store, state } = createCartStore();

    await store.dispatch('cart/addItem', { productToAdd: product('shirt', { ...withOption('red'), qty: 2 }) });
    await store.dispatch('cart/addItem', { productToAdd: product('shirt', withOption('red')) });
    await store.dispatch('cart/addItem', { productToAdd: product('shirt', withOption('blue')) });

    expect(sentItems().map(({ qty, item_id: id }) => [qty, id])).toEqual([[2, undefined], [3, 100], [1, undefined]]);
    expect(state.cartItems.map(({ qty }) => qty)).toEqual([3, 1]);
  });

  it('adds several products one after another and stops at the first failure', async () => {
    api.updateItem
      .mockResolvedValueOnce(ok(serverItem('first', 1)))
      .mockResolvedValueOnce(failure('Out of stock'));
    api.getItems.mockResolvedValue(ok([serverItem('first', 1)]));
    const { store, state } = createCartStore();

    await expect(store.dispatch('cart/addItems', { productsToAdd: ['first', 'second', 'third'].map(sku => product(sku)) }))
      .rejects.toThrow('Out of stock');

    expect(sentItems().map(({ sku }) => sku)).toEqual(['first', 'second']);
    expect(state.cartItems.map(({ sku }) => sku)).toEqual(['first']);
  });

  it('reports a rejected product without a request', async () => {
    const { store } = createCartStore();

    const result = await store.dispatch('cart/addItem', { productToAdd: product('mug', { errors: { size: 'Choose a size' } }) });

    expect(messages(result)).toEqual(['Choose a size']);
    expect(api.updateItem).not.toHaveBeenCalled();
  });

  it('passes the confirmed item and the requested product to the hook, only on success', async () => {
    const hook = jest.fn();
    cartHooks.afterAddToCart(hook);
    api.updateItem.mockResolvedValueOnce(ok(serverItem('mug', 7, 3))).mockResolvedValueOnce(failure('Rejected'));
    const { store } = createCartStore();

    await store.dispatch('cart/addItem', { productToAdd: product('mug') });
    await expect(store.dispatch('cart/addItem', { productToAdd: product('mug') })).rejects.toThrow('Rejected');

    expect(hook).toHaveBeenCalledTimes(1);
    expect(hook).toHaveBeenCalledWith(expect.objectContaining({
      cartItem: expect.objectContaining({ sku: 'mug', qty: 1 }),
      savedItem: expect.objectContaining({ item_id: 7, qty: 3 })
    }));
  });

  it('keeps the sent customization when the response has no plushie attributes', async () => {
    // The enrichment of the application, which sets every attribute, also the ones that the server left out
    jest.mocked(EventBus.$emit).mockImplementation((event: any, payload: any) => {
      if (event === 'cart-prepare-item-product') fillProductWithAdditionalFields(payload);

      return EventBus;
    });
    api.updateItem.mockResolvedValueOnce(ok(serverItem('plushie_bundle-choice', 7, 1, {
      product_type: 'bundle',
      extension_attributes: {}
    })));
    const { store, state } = createCartStore();
    const extensionAttributes = { plushie_id: 'p1', customization_state: [], estimated_shipment: '2027-01-15' };

    await store.dispatch('cart/addItem', { productToAdd: plushie('p1', { extension_attributes: extensionAttributes }) });

    expect(state.cartItems).toMatchObject([{ sku: 'plushie_bundle', extension_attributes: extensionAttributes }]);
  });
});

describe('direct edit and removal', () => {
  it('sends the edited line alone and applies the saved options after the response', async () => {
    const write = deferred();
    api.updateItem.mockReturnValueOnce(write.promise);
    const custom = (id: string, value: string) => line('plushie_bundle', Number(id.slice(1)), {
      is_custom_product: true,
      extension_attributes: { plushie_id: id, customization_state: [{ customization_id: 'c', value }] }
    });
    const { store, state } = createCartStore({ items: [custom('p1', 'old'), custom('p2', 'old')] });

    const editing = store.dispatch('cart/editItem', { product: custom('p2', 'new') });
    await settle();

    expect(state.cartItems[1].extension_attributes.customization_state[0].value).toBe('old');

    write.resolve(ok(serverItem('plushie_bundle', 9, 1, {
      extension_attributes: { plushie_id: 'p2', customization_state: [{ customization_id: 'c', value: 'new' }] }
    })));

    await editing;
    expect(sentItems()).toMatchObject([{ item_id: 2, extension_attributes: { plushie_id: 'p2' } }]);
    expect(state.cartItems).toMatchObject([
      { server_item_id: 1 },
      { server_item_id: 9, extension_attributes: { customization_state: [{ value: 'new' }] } }
    ]);
    expect(api.getItems).not.toHaveBeenCalled();
  });

  it('keeps a line until the server confirms its deletion', async () => {
    const deletion = deferred();
    api.deleteItem.mockReturnValueOnce(deletion.promise);
    const { store, state } = createCartStore({ items: [line('a', 1), line('b', 2)] });

    const removing = store.dispatch('cart/removeItem', { product: state.cartItems[0] });
    await settle();

    expect(state.cartItems).toHaveLength(2);

    deletion.resolve(ok(true));

    await removing;
    expect(api.deleteItem).toHaveBeenCalledWith('quote', { sku: 'a', item_id: 1 });
    expect(state.cartItems.map(({ sku }) => sku)).toEqual(['b']);
  });

  it('keeps the line and reports the server message when the deletion is rejected', async () => {
    api.deleteItem.mockResolvedValueOnce(failure('Cannot remove this item'));
    api.getItems.mockResolvedValue({ resultCode: 500 });
    const hook = jest.fn();
    cartHooks.afterRemoveFromCart(hook);
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    await expect(store.dispatch('cart/removeItem', { product: state.cartItems[0] })).rejects.toThrow('Cannot remove this item');

    expect(state.cartItems).toHaveLength(1);
    expect(hook).not.toHaveBeenCalled();
  });

  it('clears the totals without a request after the last line is removed', async () => {
    const { store, state } = createCartStore({ items: [line('a', 1)] });
    state.platformTotals = { base_grand_total: 10 };

    await store.dispatch('cart/removeItem', { product: state.cartItems[0] });
    await settle();

    expect(state.platformTotals).toBeNull();
    expect(api.getTotals).not.toHaveBeenCalled();
    expect(EventBus.$emit).toHaveBeenCalledWith('cart-after-delete', { items: [] });
  });
});

describe('failed writes', () => {
  it.each([
    ['an item that is gone', failure('No such item with id 7', 404), 'No such item with id 7'],
    ['a rejected customization', failure('Customization is not valid', 400), 'Customization is not valid'],
    ['an unauthorized request without a result code', { code: 401, result: 'Not authorized' }, 'Not authorized']
  ])('reads the cart after %s and keeps it', async (_, response, message) => {
    api.updateItem.mockResolvedValueOnce(response);
    api.getItems.mockResolvedValue(ok([serverItem('a', 1)]));
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    await expect(store.dispatch('cart/addItem', { productToAdd: product('b') })).rejects.toThrow(message);
    await settle();

    expect(api.getItems).toHaveBeenCalledTimes(1);
    expect(state.cartServerToken).toBe('quote');
    expect(state.cartItems.map(({ sku }) => sku)).toEqual(['a']);
  });

  it('hides request details of an unreadable response', async () => {
    api.updateItem.mockRejectedValueOnce(new Error('Error with response - bad content-type! https://api/cart/update?token=secret'));
    const { store } = createCartStore();

    await expect(store.dispatch('cart/addItem', { productToAdd: product('a') }))
      .rejects.toThrow(/^Something went wrong\. Please try again\.$/);
  });

  it('clears a missing cart and creates a new one', async () => {
    api.updateItem.mockResolvedValueOnce(cartNotFound);
    api.getCartToken.mockResolvedValue(ok(NEW_CART_ID));
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    await expect(store.dispatch('cart/addItem', { productToAdd: product('b') }))
      .rejects.toThrow('Your cart is no longer available. Please add your items again.');
    await settle();

    expect(state.cartItems).toEqual([]);
    await store.dispatch('cart/addItem', { productToAdd: product('b') });
    expect(api.updateItem.mock.calls[1][0]).toBe(NEW_CART_ID);
  });

  it.each([
    ['succeeds', ok(serverItem('b', 9))],
    ['fails', failure('Rejected')]
  ])('leaves the next cart alone when a write of the previous one %s late', async (_, response) => {
    const write = deferred();
    api.updateItem.mockReturnValueOnce(write.promise);
    const { store, state } = createCartStore({ items: [line('a', 1)] });

    const adding = store.dispatch('cart/addItem', { productToAdd: product('b') });
    const outcome = adding.then(result => ({ result }), error => ({ error }));
    await settle();
    store.commit(`cart/${CART_LOAD_CART_SERVER_TOKEN}`, NEW_CART_ID);
    write.resolve(response);
    const settled: any = await outcome;
    await settle();

    expect(state.cartItems).toEqual([]);
    expect(state.cartServerToken).toBe(NEW_CART_ID);
    expect(api.getItems).not.toHaveBeenCalled();
    expect(settled.error).toBeDefined();
  });
});
