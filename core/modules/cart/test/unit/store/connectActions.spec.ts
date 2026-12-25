import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import config from 'config';
import { CartService } from '@vue-storefront/core/data-resolver'
import cartActions from '@vue-storefront/core/modules/cart/store/actions/connectActions';
import { createContextMock } from '@vue-storefront/unit-tests/utils';

jest.mock('@vue-storefront/core/store', () => ({
  dispatch: jest.fn(),
  state: {}
}));
jest.mock('js-sha3', () => ({ sha3_224: jest.fn() }));
jest.mock('@vue-storefront/i18n', () => ({ t: jest.fn(str => str) }));
jest.mock('config', () => ({}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({
  currentStoreView: jest.fn(),
  localizedRoute: jest.fn()
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: {
    log: jest.fn(() => () => {}),
    debug: jest.fn(() => () => {}),
    warn: jest.fn(() => () => {}),
    error: jest.fn(() => () => {}),
    info: jest.fn(() => () => {})
  }
}));
jest.mock('@vue-storefront/core/data-resolver', () => ({ CartService: {
  getCartToken: jest.fn()
} }));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({
  StorageManager: {
    get: jest.fn()
  }
}));
jest.mock('@vue-storefront/core/app', () => ({ router: jest.fn() }));
jest.mock('@vue-storefront/core/helpers', () => ({
  get isServer () {
    return true
  },
  once: jest.fn((_, callback) => callback()),
  onlineHelper: {
    get isOnline () {
      return true
    }
  },
  processLocalizedURLAddress: (url) => url
}));

describe('Cart connectActions', () => {
  it('clear empties the cart, drops its token and reconnects', async () => {
    const contextMock = { commit: jest.fn(), dispatch: jest.fn() };

    await (cartActions as any).clear(contextMock);

    expect(contextMock.commit).toHaveBeenNthCalledWith(1, types.CART_RESET_TOTALS_SYNC);
    expect(contextMock.commit).toHaveBeenNthCalledWith(2, types.CART_LOAD_CART, []);
    expect(contextMock.commit).toHaveBeenNthCalledWith(3, types.CART_SET_PENDING_COUPON, null);
    expect(contextMock.dispatch.mock.calls).toEqual([['disconnect'], ['synchronizeCart']]);
  });

  it('clear keeps the token when asked to', async () => {
    const contextMock = { commit: jest.fn(), dispatch: jest.fn() };

    await (cartActions as any).clear(contextMock, { disconnect: false });

    expect(contextMock.dispatch).not.toHaveBeenCalled();
  });

  it('disconnects cart', async () => {
    const contextMock = createContextMock()
    await (cartActions as any).disconnect(contextMock)
    expect(contextMock.commit).toBeCalledWith(types.CART_LOAD_CART_SERVER_TOKEN, null);
  })

  it('creates cart token without reading the cart', async () => {
    (CartService.getCartToken as jest.Mock).mockImplementation(async () =>
      ({ resultCode: 200, result: 'server-cart-token' })
    );

    const contextMock = createContextMock({ rootGetters: { 'user/getToken': null } })

    await (cartActions as any).createCartToken(contextMock)

    expect(contextMock.commit).toBeCalledWith(types.CART_LOAD_CART_SERVER_TOKEN, 'server-cart-token')
    expect(contextMock.dispatch).not.toHaveBeenCalled()
  })

  it('attempts bypassing guest cart', async () => {
    (CartService.getCartToken as jest.Mock).mockImplementation(async () =>
      ({ resultCode: 401, result: null })
    );

    const contextMock = createContextMock({
      getters: {
        bypassCounter: 0
      },
      rootGetters: {
        'user/getToken': null
      }
    })

    config.queues = {
      maxCartBypassAttempts: 4
    }

    await (cartActions as any).createCartToken(contextMock)
    expect(contextMock.commit).toBeCalledWith(types.CART_UPDATE_BYPASS_COUNTER, { counter: 1 })
    expect(contextMock.dispatch).toBeCalledWith('createCartToken', { guestCart: true })
  })
  it('Create cart token when there are products in cart and we don\'t have token already', async () => {
    const contextMock = {
      commit: jest.fn(),
      dispatch: jest.fn(),
      getters: { getCartItems: [{ id: 1 }], getCartToken: '' }
    };

    const wrapper = (actions: any) => actions.create(contextMock);

    await wrapper(cartActions);

    expect(contextMock.dispatch).toBeCalledWith('createCartToken', { guestCart: false });
  })
  it('doesn\'t create cart token when there are NO products in cart', async () => {
    const contextMock = {
      commit: jest.fn(),
      dispatch: jest.fn(),
      getters: { getCartItems: [], getCartToken: '' }
    };

    const wrapper = (actions: any) => actions.create(contextMock);

    await wrapper(cartActions);

    expect(contextMock.dispatch).toHaveBeenCalledTimes(0);
  })
  it('doesn\'t create cart token when there are products in cart but we have token already', async () => {
    const contextMock = {
      commit: jest.fn(),
      dispatch: jest.fn(),
      getters: { getCartItems: [{ id: 1 }], getCartToken: 'xyz' }
    };

    const wrapper = (actions: any) => actions.create(contextMock);

    await wrapper(cartActions);

    expect(contextMock.dispatch).toHaveBeenCalledTimes(0);
  })
})
