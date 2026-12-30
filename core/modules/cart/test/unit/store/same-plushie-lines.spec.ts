import { createCartHarness, createServerItem } from '../fixtures/cart-harness';
import { CartService } from '@vue-storefront/core/data-resolver';
import { CART_SET_ITEMS } from '../../../store/mutation-types';

describe('an upgrade and an extra charge for one ordered plushie', () => {
  const plushie = { extension_attributes: { plushie_id: '5' } };
  let cart: ReturnType<typeof createCartHarness>;

  const setLines = (...lines: any[]) => cart.store.commit(`cart/${CART_SET_ITEMS}`, { items: lines });
  const createLine = (sku: string, id: number, qty = 1) => ({ ...cart.catalog[sku], qty, server_item_id: id, ...plushie });

  beforeEach(() => {
    jest.resetAllMocks();
    cart = createCartHarness();
  });

  it('adds the one that is missing instead of raising the quantity of the other', async () => {
    cart.magentoItems = [createServerItem(3, 'bundle')];
    setLines(createLine('bundle', 3));

    await cart.add({ ...cart.catalog.simple, qty: 1, ...plushie });

    expect(jest.mocked(CartService.updateItem).mock.calls[0][1]).toMatchObject({ sku: 'simple', qty: 1 });
    expect(cart.cartItems()).toMatchObject([{ sku: 'bundle', server_item_id: 3, qty: 1 }, { sku: 'simple', server_item_id: 100, qty: 1 }]);
  });

  it('keeps the item ID and the quantity of each when the totals are applied', async () => {
    const getTotals = cart.getTotals;
    cart.getTotals = () => {
      const response = getTotals();
      response.result.items.forEach((item) => { item.extension_attributes = { budsies_quote_item_totals: { id: item.item_id } }; });
      return response;
    };
    cart.magentoItems = [createServerItem(1, 'simple'), createServerItem(3, 'bundle', { qty: 2 })];
    setLines(createLine('simple', 1), createLine('bundle', 3));

    await cart.store.dispatch('cart/overrideServerTotals', {});

    expect(cart.cartItems()).toMatchObject([
      { sku: 'simple', server_item_id: 1, qty: 1, extension_attributes: { budsies_quote_item_totals: { id: 1 } } },
      { sku: 'bundle', server_item_id: 3, qty: 2, extension_attributes: { budsies_quote_item_totals: { id: 3 } } }
    ]);
  });
});
