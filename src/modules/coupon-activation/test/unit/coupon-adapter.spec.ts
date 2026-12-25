import { registerCouponActivation } from '../../helpers/register-coupon-activation';

jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $on: jest.fn(), $off: jest.fn() }
}));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({ notifications: { createNotification: (value: unknown) => value } }));
jest.mock('@vue-storefront/core/modules/cart/store/getter-types', () => ({ IS_COUPON_INTERACTION_BLOCKED: 'blocked' }));
jest.mock('@vue-storefront/core/modules/cart/store/mutation-types', () => ({ CART_SET_PENDING_COUPON: 'pending', SN_CART: 'cart' }));
jest.mock('src/modules/vsf-storyblok-module', () => ({ isStoryblokPreview: () => false }));

function createStore (getters: Record<string, unknown> = {}) {
  return {
    commit: jest.fn(),
    dispatch: jest.fn(async (action: string) => action === 'cart/applyCoupon' ? { code: 200 } : undefined),
    getters: {
      'user/getIsSessionStarted': true,
      'cart/getCartToken': 'quote',
      'cart/getCartItems': [{}],
      'cart/getLastTotalsSyncDate': 1,
      'cart/isTotalsSyncRequired': false,
      'cart/getCoupon': false,
      ...getters
    }
  };
}

function apply (store: ReturnType<typeof createStore>): Promise<unknown> {
  registerCouponActivation(store as any, { onReady: jest.fn() } as any);

  return (window as any).budsies.applyCoupon('SAVE');
}

describe('coupon applied from outside the store', () => {
  beforeEach(() => { (window as any).budsies = undefined; });

  it('waits for the cart and is applied after a successful refresh', async () => {
    const store = createStore();

    await expect(apply(store)).resolves.toEqual({ status: 'applied' });
    expect(store.dispatch.mock.calls[0]).toEqual(['cart/waitForIdle']);
    expect(store.dispatch).toHaveBeenCalledWith('cart/applyCoupon', { couponCode: 'SAVE' });
  });

  it.each([
    ['there was no successful refresh', { 'cart/getLastTotalsSyncDate': 0 }],
    ['a refresh is still required', { 'cart/isTotalsSyncRequired': true }]
  ])('is rejected while %s', async (_, getters) => {
    const store = createStore(getters);

    await expect(apply(store)).resolves.toEqual({ status: 'rejected' });
    expect(store.dispatch).not.toHaveBeenCalledWith('cart/applyCoupon', expect.anything());
  });

  it('is saved for later while the cart is empty', async () => {
    const store = createStore({ 'cart/getCartItems': [] });

    await expect(apply(store)).resolves.toEqual({ status: 'saved' });
    expect(store.commit).toHaveBeenCalledWith('cart/pending', 'SAVE');
  });
});
