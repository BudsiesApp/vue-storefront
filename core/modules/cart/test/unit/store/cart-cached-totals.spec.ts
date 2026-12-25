import { CART_ID, createCartStore, line, setupApi, totals } from './cart-test-store';
import { StorageManager } from '@vue-storefront/core/lib/storage-manager';

beforeEach(() => setupApi());

async function restore (cartId: string, items: { item_id: number, qty: number }[]) {
  const stored: Record<string, unknown> = {
    'current-cart-token': CART_ID,
    'current-totals': {
      cartId,
      platformTotals: { ...totals(items, 150), coupon_code: 'SAVE' },
      platformTotalSegments: [{ code: 'cached' }],
      itemsAfterPlatformTotals: Object.fromEntries(items.map(item => [item.item_id, item]))
    }
  };
  jest.mocked(StorageManager.get).mockReturnValue({ getItem: async (key: string) => stored[key] } as any);
  const { store } = createCartStore({ items: [line('mug', 1)], token: null });
  await store.dispatch('cart/loadCartDataFromLocalStorage');

  return store;
}

describe('totals restored from the browser storage', () => {
  it('are only shown while they describe the restored cart', async () => {
    const store = await restore(CART_ID, [{ item_id: 1, qty: 1 }]);

    expect(store.getters['cart/getTotals']).toEqual([{ code: 'cached' }]);
    expect(store.state.cart.platformTotals).toBeNull();
    expect(store.getters['cart/getPaymentTotals']).toBeNull();
    expect(store.getters['cart/getCoupon']).toBe(false);
    expect(store.getters['cart/isTotalsSyncRequired']).toBe(true);
  });

  it.each([
    ['another cart', 'other-quote', [{ item_id: 1, qty: 1 }]],
    ['another quantity', CART_ID, [{ item_id: 1, qty: 2 }]],
    ['other items', CART_ID, [{ item_id: 2, qty: 1 }]]
  ])('are not shown when they belong to %s', async (_, cartId, items) => {
    const store = await restore(cartId, items);

    expect(store.getters['cart/getTotals']).toEqual([{ code: 'calculated' }]);
  });
});
