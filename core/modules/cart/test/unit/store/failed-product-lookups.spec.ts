import { createCartHarness, createServerItem } from '../fixtures/cart-harness';
import { CartService } from '@vue-storefront/core/data-resolver';
import { cartHooks } from '../../../hooks';

const bundleOptions = { extension_attributes: { bundle_options: [{ option_id: 1, option_qty: 1, option_selections: [11] }] } };

describe('cart with failed product lookups', () => {
  let cart: ReturnType<typeof createCartHarness>;

  beforeEach(() => {
    jest.clearAllMocks();
    cart = createCartHarness();
  });

  it('completes an accepted change when the product refresh fails', async () => {
    cart.magentoItems = [createServerItem(1, 'simple')];
    await cart.pull();
    cart.store.state.cart.cartItems.push({ sku: 'unknown', name: 'Kept', qty: 1, server_item_id: 2, server_cart_id: 'quote' });
    cart.magentoItems.push(createServerItem(2, 'unknown'));
    cart.isSearchDown = true;

    await expect(cart.changeQuantity('simple', 3)).resolves.toBeUndefined();

    expect(cart.magentoItems[0].qty).toBe(3);
    expect(cart.cartItems()).toMatchObject([{ sku: 'simple', name: 'Simple', qty: 3 }, { sku: 'unknown', name: 'Kept' }]);
  });

  it.each(['login', 'recovery'])('completes %s with a discontinued product and refreshes the others', async flow => {
    cart.store.state.cart.cartItems = [{ sku: 'old', qty: 1 }];
    cart.magentoItems = [createServerItem(1, 'gone', { product_type: 'bundle', product_option: bundleOptions }), createServerItem(2, 'simple')];
    jest.mocked(CartService.mergeGuestAndCustomer).mockResolvedValue({ resultCode: 200, result: 'customer-quote' } as any);

    if (flow === 'login') await cart.store.dispatch('cart/mergeGuestAndCustomer');
    else await cart.pull();

    expect(cart.cartItems()).toMatchObject([{ sku: 'gone', server_item_id: 1, product_option: bundleOptions }, { sku: 'simple', name: 'Simple' }]);
    expect(cart.failedIds()).toEqual([]);

    cart.catalog.simple.name = 'Renamed';
    await cart.changeQuantity('simple', 2);
    expect(cart.cartItems()[1].name).toBe('Renamed');
  });

  it('drops an absent product that Magento returns without options', async () => {
    cart.magentoItems = [createServerItem(1, 'gone'), createServerItem(2, 'gone-variant', { product_type: 'configurable' })];
    await cart.pull();
    expect(cart.cartItems()).toEqual([]);
    expect(cart.failedIds()).toEqual([]);
  });

  it('still reports write and totals failures while products are unavailable', async () => {
    cart.magentoItems = [createServerItem(1, 'simple')];
    await cart.pull();
    cart.isSearchDown = true;

    cart.syncTotals.mockRejectedValueOnce(new Error('totals failed'));
    await expect(cart.changeQuantity('simple', 2)).rejects.toThrow('totals failed');

    jest.mocked(CartService.updateItem).mockResolvedValueOnce({ resultCode: 500, result: 'write failed' } as any);
    await expect(cart.store.dispatch('cart/updateClientAndServerItem', {
      product: { sku: 'simple', qty: 5 }, forceClientState: true, waitForTotalsUpdate: true
    })).rejects.toThrow('Something went wrong');
  });

  it('keeps skipped items through repeated failures and restores each once', async () => {
    cart.magentoItems = [
      createServerItem(1, 'simple', { qty: 2 }),
      createServerItem(2, 'bundle', { qty: 3, product_type: 'bundle', product_option: bundleOptions })
    ];
    const afterAddToCart = jest.fn();
    cartHooks.afterAddToCart(afterAddToCart);
    cart.isSearchDown = true;
    await cart.pull();
    expect(cart.cartItems()).toEqual([]);

    // The customer adds another product from a page that was already open
    await cart.add({ ...cart.catalog.other, qty: 1 });
    await cart.changeQuantity('other', 2);
    expect(cart.magentoItems.map(({ item_id }) => item_id)).toEqual([1, 2, 100]);
    expect(cart.cartItems()).toMatchObject([{ sku: 'other', qty: 2 }]);

    cart.isSearchDown = false;
    afterAddToCart.mockClear();
    jest.mocked(CartService.updateItem).mockClear();
    await cart.changeQuantity('other', 3);

    expect(cart.cartItems()).toHaveLength(3);
    expect(cart.cartItems()).toEqual(expect.arrayContaining([
      expect.objectContaining({ sku: 'simple', server_item_id: 1, qty: 2 }),
      expect.objectContaining({ sku: 'bundle', server_item_id: 2, qty: 3, product_option: bundleOptions })
    ]));
    expect(cart.failedIds()).toEqual([]);
    expect(CartService.updateItem).toHaveBeenCalledTimes(1);
    expect(afterAddToCart.mock.calls.map(([{ source }]) => source)).toEqual(['server-import', 'server-import']);
    expect(cart.deletedIds()).toEqual([]);

    await cart.changeQuantity('other', 4);
    expect(cart.cartItems()).toHaveLength(3);
  });

  it.each([
    ['simple', 1, {}],
    ['simple', 3, {}],
    ['bundle', 3, { product_type: 'bundle', product_option: bundleOptions }]
  ])('adds a %s to its skipped line of %i', async (sku, qty, data) => {
    cart.magentoItems = [createServerItem(1, sku, { qty, ...data })];
    await cart.pullWhileSearchIsDown();

    await cart.add({ ...cart.catalog[sku], product_option: data.product_option, qty: 1 });

    expect(cart.magentoItems).toEqual([createServerItem(1, sku, { qty: qty + 1, ...data })]);
    expect(cart.cartItems()).toMatchObject([{ sku, server_item_id: 1, qty: qty + 1 }]);
    expect(cart.failedIds()).toEqual([]);

    await cart.forceSync();
    expect(cart.magentoItems[0].qty).toBe(qty + 1);
    expect(CartService.updateItem).toHaveBeenCalledTimes(1);

    await cart.store.dispatch('cart/removeItem', { product: cart.cartItems()[0] });
    expect(cart.magentoItems).toEqual([]);
  });

  it('shows the skipped line unchanged when Magento rejects the addition', async () => {
    cart.magentoItems = [createServerItem(1, 'simple', { qty: 3 })];
    await cart.pullWhileSearchIsDown();
    const add = () => cart.add({ ...cart.catalog.simple, qty: 1 });

    jest.mocked(CartService.updateItem).mockResolvedValueOnce({ resultCode: 500, result: 'write failed' } as any);
    await expect(add()).rejects.toThrow();
    expect(cart.cartItems()).toMatchObject([{ sku: 'simple', server_item_id: 1, qty: 3 }]);

    await add();
    expect(cart.magentoItems).toMatchObject([{ item_id: 1, qty: 4 }]);
  });

  it('deletes only the item the customer removes', async () => {
    cart.magentoItems = [createServerItem(1, 'simple'), createServerItem(2, 'late'), createServerItem(3, 'other')];
    await cart.pullWhileSearchIsDown();
    cart.failingSkus = ['late'];
    await cart.forceSync();
    expect(cart.cartItems().map(({ sku }) => sku)).toEqual(['simple', 'other']);

    await cart.store.dispatch('cart/removeItem', { product: cart.cartItems()[0] });

    expect(cart.deletedIds()).toEqual([1]);
    expect(cart.magentoItems.map(({ item_id }) => item_id)).toEqual([2, 3]);
  });

  it('keeps protecting an item that search finds but the cart cannot add', async () => {
    cart.magentoItems = [createServerItem(1, 'simple'), createServerItem(2, 'other')];
    await cart.pullWhileSearchIsDown();

    cart.checkStock.mockImplementation(() => { throw new Error('stock failed'); });
    await cart.forceSync();
    cart.checkStock.mockImplementation(() => ({ status: 'ok' }));
    await cart.forceSync();

    expect(cart.deletedIds()).toEqual([]);
    expect(cart.cartItems().map(({ sku }) => sku)).toEqual(['simple', 'other']);
  });
});
