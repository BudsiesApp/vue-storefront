import { createCartHarness, createServerItem } from '../fixtures/cart-harness';
import { CartService } from '@vue-storefront/core/data-resolver';

describe('totals around several cart writes', () => {
  let cart: ReturnType<typeof createCartHarness>;

  beforeEach(() => {
    jest.resetAllMocks();
    cart = createCartHarness();
  });

  function holdNextTotals () {
    let respond!: () => void;
    const olderTotals = cart.getTotals();
    jest.mocked(CartService.getTotals).mockReturnValueOnce(new Promise(resolve => { respond = () => resolve(olderTotals); }));
    return { respond };
  }

  it('ignores totals requested before an accepted change while another line is still being sent', async () => {
    cart.magentoItems = [createServerItem(1, 'simple'), createServerItem(2, 'other')];
    await cart.pull();
    const older = holdNextTotals();
    const totals = cart.store.dispatch('cart/syncTotals', { forceServerSync: true });
    const updateItem = jest.mocked(CartService.updateItem).getMockImplementation() as (...args: any[]) => Promise<any>;
    let acceptOther!: () => void;
    const otherStarted = new Promise<void>(resolve => {
      jest.mocked(CartService.updateItem).mockImplementation((token, item) => {
        if (item.sku !== 'other') return updateItem(token, item);
        resolve();
        return new Promise(resolve => { acceptOther = () => resolve(updateItem(token, item)); });
      });
    });
    cart.cartItems().forEach(product => cart.store.dispatch('cart/updateQuantity', { product, qty: 2 }));
    const sending = cart.store.dispatch('cart/flushPendingQuantities');
    await otherStarted;

    older.respond();
    await totals;
    expect(cart.cartItems()[0]).toMatchObject({ sku: 'simple', qty: 2 });

    acceptOther();
    await sending;
    await cart.add({ ...cart.catalog.simple, qty: 1 });
    await cart.settle();

    expect(jest.mocked(CartService.updateItem).mock.calls.map(([, { sku, qty }]) => [sku, qty])).toEqual([['simple', 2], ['other', 2], ['simple', 3]]);
    expect(cart.cartItems()).toMatchObject([{ sku: 'simple', qty: 3 }, { sku: 'other', qty: 2 }]);
    expect(cart.store.state.cart.itemsAfterPlatformTotals).toMatchObject({ 1: { qty: 3 }, 2: { qty: 2 } });
  });

  it('refreshes the totals of a saved product when the next one of the same add is rejected', async () => {
    const updateItem = jest.mocked(CartService.updateItem).getMockImplementation() as (...args: any[]) => Promise<any>;
    jest.mocked(CartService.updateItem).mockImplementation(async (token, item) =>
      item.sku === 'other' ? { resultCode: 400, result: 'Rejected' } as any : updateItem(token, item));

    await expect(cart.store.dispatch('cart/addItems', { productsToAdd: [cart.catalog.simple, cart.catalog.other] })).rejects.toThrow('Rejected');
    await cart.settle();

    expect(cart.cartItems()).toMatchObject([{ sku: 'simple', server_item_id: 100 }]);
    expect(cart.store.state.cart.itemsAfterPlatformTotals).toMatchObject({ 100: { qty: 1 } });
    expect(cart.store.getters['cart/isTotalsSyncRequired']).toBe(false);
  });
});
