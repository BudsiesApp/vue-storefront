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
  const clearContext = () => ({
    commit: jest.fn(),
    dispatch: jest.fn(),
    state: { syncPromise: null }
  });

  it('clear deletes all cart products and token', async () => {
    const contextMock = clearContext();

    await (cartActions as any).clear(contextMock);

    expect(contextMock.commit).toHaveBeenNthCalledWith(1, types.CART_RESET_TOTALS_SYNC);
    expect(contextMock.commit).toHaveBeenNthCalledWith(2, types.CART_LOAD_CART, []);
    expect(contextMock.commit).toHaveBeenNthCalledWith(3, types.CART_SET_PENDING_COUPON, null);
    expect(contextMock.dispatch.mock.calls).toEqual([['disconnect'], ['synchronizeCart']]);
  });

  it('clear deletes all cart products but keep token', async () => {
    const contextMock = clearContext();

    await (cartActions as any).clear(contextMock, { disconnect: false });

    expect(contextMock.commit).toHaveBeenNthCalledWith(2, types.CART_LOAD_CART, []);
    expect(contextMock.dispatch).not.toHaveBeenCalled();
  });

  it('disconnects cart', async () => {
    const contextMock = createContextMock()
    await (cartActions as any).disconnect(contextMock)
    expect(contextMock.commit).toBeCalledWith(types.CART_LOAD_CART_SERVER_TOKEN, null);
  })

  it('attempts bypassing guest cart', async () => {
    (CartService.getCartToken as jest.Mock).mockResolvedValue({ resultCode: 401, result: null });
    const contextMock = createContextMock({
      state: { cartGeneration: 0 },
      getters: { bypassCounter: 0 },
      rootGetters: { 'user/getToken': null }
    })
    contextMock.dispatch.mockImplementationOnce((_, operation) => operation())
    config.queues = { maxCartBypassAttempts: 4 }

    await (cartActions as any).createCartToken(contextMock)

    expect(contextMock.commit).toBeCalledWith(types.CART_UPDATE_BYPASS_COUNTER, { counter: 1 })
    expect(contextMock.dispatch).toBeCalledWith('createCartToken', { guestCart: true })
  })
})
