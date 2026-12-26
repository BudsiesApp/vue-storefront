import { createCartHarness, createServerItem } from '@vue-storefront/core/modules/cart/test/unit/fixtures/cart-harness';
import { CartService } from '@vue-storefront/core/data-resolver';

import { BudsiesModule } from '../../index';

jest.mock('uuid', () => ({ v4: jest.fn() }));
jest.mock('../../components/BaseImage.vue', () => ({}));
jest.mock('../../components/ProductStructuredData.vue', () => ({}));

const select = (id: number, plushieId: string | number = '5') => ({
  product_option: { extension_attributes: { bundle_options: [{ option_id: 1, option_qty: 1, option_selections: [id] }] } },
  extension_attributes: { plushie_id: plushieId, customization_state: [{ customization_id: 'fee', value: `value-${id}` }] }
});

const withOptions = (id: number) => expect.objectContaining({
  extension_attributes: expect.objectContaining(select(id).product_option.extension_attributes)
});

describe('adding an item for a plushie whose Magento item failed to import', () => {
  let cart: ReturnType<typeof createCartHarness>;

  beforeAll(() => {
    BudsiesModule({ store: { registerModule: jest.fn() } } as any);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    cart = createCartHarness();
    cart.catalog.charge = { sku: 'charge', type_id: 'bundle' };
    cart.catalog.upgrade = { sku: 'upgrade', type_id: 'bundle' };
  });

  it.each([
    ['repeated', 1, 11],
    ['revised', 1, 12],
    ['revised', 2, 12]
  ])('replaces an extra charge with a %s link of quantity %i', async (_, qty, selection) => {
    cart.magentoItems = [createServerItem(1, 'charge', { product_type: 'bundle', ...select(11, 5) })];
    await cart.pullWhileSearchIsDown();

    await cart.add({ ...cart.catalog.charge, qty, ...select(selection) });
    await cart.forceSync();

    expect(jest.mocked(CartService.updateItem).mock.calls.map(([, item]) => item)).toEqual([
      expect.objectContaining({ item_id: 1, qty, product_option: withOptions(selection) })
    ]);
    expect(cart.magentoItems).toMatchObject([{ item_id: 1, qty }]);
    expect(cart.cartItems()).toMatchObject([{ sku: 'charge', server_item_id: 1, qty }]);
    expect(cart.failedIds()).toEqual([]);
    expect(cart.deletedIds()).toEqual([]);
  });

  it.each([1, 2])('shows the original extra charge when Magento rejects a revised link of quantity %i', async qty => {
    cart.magentoItems = [createServerItem(1, 'charge', { product_type: 'bundle', ...select(11) })];
    await cart.pullWhileSearchIsDown();
    const add = () => cart.add({ ...cart.catalog.charge, qty, ...select(12) });

    jest.mocked(CartService.updateItem).mockResolvedValueOnce({ resultCode: 400, result: 'rejected' } as any);
    await expect(add()).rejects.toThrow();

    expect(cart.cartItems()).toMatchObject([{ server_item_id: 1, qty: 1, ...select(11) }]);
    await cart.forceSync();
    expect(CartService.updateItem).toHaveBeenCalledTimes(1);
    expect(cart.deletedIds()).toEqual([]);

    // The link page removes the visible charge before adding the new one
    await cart.store.dispatch('cart/removeItem', { product: cart.cartItems()[0] });
    await add();
    expect(CartService.updateItem).toHaveBeenCalledTimes(2);
    expect(CartService.updateItem).toHaveBeenLastCalledWith('quote', expect.objectContaining({ qty, product_option: withOptions(12) }));
    expect(cart.magentoItems).toMatchObject([{ sku: 'charge', qty }]);
  });

  it('leaves a different product for the same plushie to the usual merge', async () => {
    cart.magentoItems = [createServerItem(1, 'upgrade', { qty: 3, product_type: 'bundle', ...select(11) })];
    await cart.pullWhileSearchIsDown();

    await cart.add({ ...cart.catalog.charge, qty: 3, ...select(12) });

    // Neither added to the quantity nor sent as a replacement
    expect(CartService.updateItem).not.toHaveBeenCalled();
    expect(cart.magentoItems).toMatchObject([{ sku: 'upgrade', qty: 3 }]);
  });

  it('adds an ordinary product to its Magento item', async () => {
    cart.magentoItems = [createServerItem(1, 'simple', { qty: 3 })];
    await cart.pullWhileSearchIsDown();

    await cart.add({ ...cart.catalog.simple, qty: 1 });

    expect(cart.magentoItems).toMatchObject([{ item_id: 1, qty: 4 }]);
  });
});
