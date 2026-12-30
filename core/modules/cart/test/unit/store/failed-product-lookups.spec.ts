import { createCartHarness, createServerItem } from '../fixtures/cart-harness';
import { CartService } from '@vue-storefront/core/data-resolver';
import { cartHooks } from '../../../hooks';

const bundleOptions = { extension_attributes: { bundle_options: [{ option_id: 1, option_qty: 1, option_selections: [11] }] } };
const sizeOptions = { extension_attributes: { configurable_item_options: [{ option_id: '247', option_value: 13 }] } };

describe('cart lines without product details and rejected changes', () => {
  let cart: ReturnType<typeof createCartHarness>;

  beforeEach(() => {
    jest.clearAllMocks();
    cart = createCartHarness();
  });

  it('keeps the details of known lines when the search of a pull fails', async () => {
    cart.magentoItems = [createServerItem(1, 'simple')];
    await cart.pull();
    // A product list leaves a shortened product in the store
    cart.store.commit('product/loaded', { id: 1, sku: 'simple' });
    cart.magentoItems = [createServerItem(1, 'simple', { qty: 3 }), createServerItem(2, 'other', { name: 'Magento other' })];

    await cart.pullWhileSearchIsDown();

    expect(cart.cartItems()).toMatchObject([
      { sku: 'simple', name: 'Simple', server_item_id: 1, qty: 3 },
      { sku: 'other', name: 'Magento other', server_item_id: 2 }
    ]);
  });

  it.each(['login', 'recovery'])('completes %s with a discontinued product', async flow => {
    cart.store.state.cart.cartItems = [{ sku: 'old', qty: 1 }];
    cart.magentoItems = [createServerItem(1, 'gone', { name: 'Magento gone', product_type: 'bundle', product_option: bundleOptions }), createServerItem(2, 'simple')];
    jest.mocked(CartService.mergeGuestAndCustomer).mockResolvedValue({ resultCode: 200, result: 'customer-quote' } as any);

    if (flow === 'login') await cart.store.dispatch('cart/mergeGuestAndCustomer');
    else await cart.pull();

    expect(cart.cartItems()).toMatchObject([{ sku: 'gone', name: 'Magento gone', server_item_id: 1, product_option: bundleOptions }, { sku: 'simple', name: 'Simple' }]);
  });

  it('shows items whose product search does not find and never deletes them', async () => {
    cart.magentoItems = [
      createServerItem(1, 'gone', { name: 'Magento gone', qty: 2 }),
      createServerItem(2, 'gone-variant', { name: 'Magento sized', product_type: 'configurable', product_option: sizeOptions }),
      createServerItem(3, 'simple')
    ];
    await cart.pull();

    expect(cart.cartItems()).toMatchObject([
      { sku: 'gone', name: 'Magento gone', type_id: 'simple', server_item_id: 1, qty: 2 },
      { sku: 'gone-variant', name: 'Magento sized', type_id: 'configurable', server_item_id: 2, product_option: sizeOptions },
      { sku: 'simple', name: 'Simple' }
    ]);

    await cart.changeQuantity('simple', 3);
    await cart.changeQuantity('gone', 4);
    expect(cart.deletedIds()).toEqual([]);
    expect(cart.store.getters['cart/isTotalsSyncRequired']).toBe(false);
    expect(cart.store.getters['cart/isCartBusy']).toBe(false);
    expect(cart.magentoItems.map(({ qty }) => qty)).toEqual([4, 1, 3]);

    await cart.store.dispatch('cart/removeItem', { product: cart.cartItems()[0] });
    expect(cart.deletedIds()).toEqual([1]);
  });

  it('shows an item from Magento data and fills in its details once search recovers', async () => {
    const extension_attributes = { budsies_quote_item_totals: { regular_price: 9, final_price: 9 } };
    cart.magentoItems = [
      createServerItem(1, 'simple', { name: 'Magento simple', qty: 2 }),
      createServerItem(2, 'bundle', { name: 'Magento bundle', qty: 3, product_type: 'bundle', product_option: bundleOptions, extension_attributes }),
      createServerItem(3, 'variant', { name: 'Magento sized', product_type: 'configurable', product_option: sizeOptions })
    ];
    cart.catalog.bundle.customizations = [{ id: 'photo' }];
    const afterAddToCart = jest.fn();
    cartHooks.afterAddToCart(afterAddToCart);
    cart.isSearchDown = true;
    await cart.pull();

    expect(cart.cartItems()).toMatchObject([
      { sku: 'simple', name: 'Magento simple', server_item_id: 1, qty: 2 },
      { sku: 'bundle', name: 'Magento bundle', server_item_id: 2, qty: 3, product_option: bundleOptions },
      { sku: 'variant', name: 'Magento sized', server_item_id: 3, qty: 1, product_option: sizeOptions }
    ]);

    await cart.changeQuantity('bundle', 4);
    expect(CartService.updateItem).toHaveBeenCalledTimes(1);
    expect(CartService.updateItem).toHaveBeenLastCalledWith('quote', expect.objectContaining({
      item_id: 2,
      qty: 4,
      product_option: { extension_attributes: expect.objectContaining(bundleOptions.extension_attributes) }
    }));

    const onCustomizationsChange = jest.fn();
    cart.store.watch(() => cart.cartItems()[1].customizations, onCustomizationsChange);
    cart.isSearchDown = false;
    await cart.changeQuantity('simple', 3);

    expect(cart.cartItems()).toMatchObject([
      { name: 'Simple', server_item_id: 1, qty: 3 },
      { name: 'Bundle', server_item_id: 2, qty: 4, product_option: bundleOptions, customizations: [{ id: 'photo' }] },
      { name: 'Magento sized', server_item_id: 3 }
    ]);
    expect(onCustomizationsChange).toHaveBeenCalled();
    expect(afterAddToCart).not.toHaveBeenCalled();
    expect(cart.deletedIds()).toEqual([]);
  });

  it('does not read a cart with complete lines again after a change', async () => {
    cart.magentoItems = [createServerItem(1, 'simple')];
    await cart.pull();

    await cart.changeQuantity('simple', 2);

    expect(CartService.getItems).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['simple', {}],
    ['bundle', { product_type: 'bundle', product_option: bundleOptions }]
  ])('adds a %s to its line without product details', async (sku, data) => {
    cart.magentoItems = [createServerItem(1, sku, { qty: 3, ...data })];
    await cart.pullWhileSearchIsDown();

    await cart.add({ ...cart.catalog[sku], product_option: data.product_option, qty: 1 });
    await cart.settle();

    expect(cart.magentoItems).toEqual([createServerItem(1, sku, { qty: 4, ...data })]);
    expect(cart.cartItems()).toMatchObject([{ sku, name: cart.catalog[sku].name, server_item_id: 1, qty: 4 }]);
    expect(CartService.updateItem).toHaveBeenCalledTimes(1);
  });

  describe.each([['with', false], ['without', true]])('a line %s product details', (_, isSearchDown) => {
    const rejectNextUpdate = () => jest.mocked(CartService.updateItem).mockResolvedValueOnce({ resultCode: 400, result: 'Rejected' } as any);

    beforeEach(() => {
      cart.isSearchDown = isSearchDown;
    });

    it('returns to its quantity when Magento rejects the first change', async () => {
      cart.magentoItems = [createServerItem(1, 'simple', { qty: 3 }), createServerItem(2, 'other')];
      await cart.pull();

      rejectNextUpdate();
      await expect(cart.changeQuantity('simple', 9)).rejects.toThrow('Rejected');
      expect(cart.cartItems()).toMatchObject([{ sku: 'simple', server_item_id: 1, qty: 3 }, { sku: 'other' }]);

      await cart.changeQuantity('simple', 4);
      expect(cart.magentoItems[0].qty).toBe(4);
      expect(cart.deletedIds()).toEqual([]);
    });

    it('returns to its choices when Magento rejects an edit', async () => {
      const newOptions = { extension_attributes: { bundle_options: [{ option_id: 1, option_qty: 1, option_selections: [12] }] } };
      cart.magentoItems = [createServerItem(1, 'bundle', { product_type: 'bundle', product_option: bundleOptions })];
      await cart.pull();

      rejectNextUpdate();
      await expect(cart.store.dispatch('cart/editItem', {
        product: { ...cart.cartItems()[0], qty: 2, product_option: newOptions }
      })).rejects.toThrow('Rejected');
      expect(cart.cartItems()).toMatchObject([{ sku: 'bundle', server_item_id: 1, qty: 1, product_option: bundleOptions }]);

      await cart.changeQuantity('bundle', 3);
      expect(CartService.updateItem).toHaveBeenLastCalledWith('quote', expect.objectContaining({
        qty: 3,
        product_option: { extension_attributes: expect.objectContaining(bundleOptions.extension_attributes) }
      }));
    });
  });

  it('deletes only the item the customer removes', async () => {
    cart.magentoItems = [createServerItem(1, 'simple'), createServerItem(2, 'other')];
    cart.isSearchDown = true;
    await cart.pull();

    await cart.store.dispatch('cart/removeItem', { product: cart.cartItems()[0] });

    expect(cart.deletedIds()).toEqual([1]);
    expect(cart.cartItems()).toMatchObject([{ sku: 'other', server_item_id: 2 }]);
  });
});
