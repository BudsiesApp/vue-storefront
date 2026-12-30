import * as types from '@vue-storefront/core/modules/cart/store/mutation-types';
import config from 'config';
import { StorageManager } from '@vue-storefront/core/lib/storage-manager';
import { CartService } from '@vue-storefront/core/data-resolver';
import cartActions from '@vue-storefront/core/modules/cart/store/actions/pullActions';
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
jest.mock('@vue-storefront/core/data-resolver', () => ({
  CartService: {
    applyCoupon: async () => ({ result: true }),
    removeCoupon: async () => ({ result: true }),
    getPaymentMethods: jest.fn(),
    updateItem: jest.fn(),
    getShippingMethods: jest.fn(),
    getItems: jest.fn()
  }
}));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({
  StorageManager: {
    get: jest.fn()
  }
}));
jest.mock('@vue-storefront/core/app', () => ({ router: jest.fn() }));
jest.mock('@vue-storefront/core/modules/catalog/helpers', () => ({
  configureProductAsync: jest.fn()
}));
jest.mock('src/modules/customization-system', () => ({}));
jest.mock('src/modules/shared', () => ({}));
jest.mock('@vue-storefront/core/helpers', () => ({
  get isServer () {
    return false;
  },
  once: jest.fn((_, callback) => callback()),
  onlineHelper: {
    get isOnline () {
      return true;
    }
  },
  processLocalizedURLAddress: url => url
}));

describe('Cart pullActions', () => {
  it('loads current cart', async () => {
    const contextMock = createContextMock();

    (StorageManager.get as jest.Mock).mockImplementation(() => ({
      getItem: async () => ({})
    }))
    await (cartActions as any).load(contextMock, {});
    expect(contextMock.dispatch).toHaveBeenNthCalledWith(1, 'setDefaultCheckoutMethods')
    expect(contextMock.commit).toBeCalledWith(types.CART_LOAD_CART, {})
    expect(contextMock.dispatch).toHaveBeenNthCalledWith(2, 'loadCartDataFromLocalStorage')
  });

  it('connects the customer cart for an authorized user', async () => {
    const contextMock = createContextMock({
      rootGetters: {
        'user/getUserToken': 'user-token'
      }
    });

    await (cartActions as any).loadServerCart(contextMock);

    expect(contextMock.dispatch).toBeCalledWith('connect')
  })

  it('pulls and creates a guest cart when needed', async () => {
    const contextMock = createContextMock({
      rootGetters: {
        'user/getUserToken': null
      }
    });

    await (cartActions as any).loadServerCart(contextMock);

    expect(contextMock.dispatch).toHaveBeenNthCalledWith(1, 'pullServerCart')
    expect(contextMock.dispatch).toBeCalledWith('create')
  })

  it('triggers an error when there is out of stock', async () => {
    const product = { sku: 1, name: 'product1' }
    const stockTask = { sku: 1, product_sku: 1, result: { is_in_stock: false, code: 'ok' } }
    config.stock = {
      allowOutOfStockInCart: true
    }
    const contextMock = createContextMock();

    (contextMock.dispatch as jest.Mock).mockImplementationOnce(() => product)

    await (cartActions as any).stockSync(contextMock, stockTask);
    expect(contextMock.dispatch).toHaveBeenNthCalledWith(1, 'getItem', { product: { sku: 1 } })
    expect(contextMock.commit).toHaveBeenCalledWith(types.CART_UPD_ITEM_PROPS, {
      product: {
        errors: { stock: 'Out of the stock!' },
        is_in_stock: false,
        sku: 1
      }
    })
  })
  it('shows that product is in stock', async () => {
    const product = { sku: 1, name: 'product1' }
    const stockTask = { sku: 1, product_sku: 1, result: { is_in_stock: true, code: 'ok' } }
    config.stock = {
      allowOutOfStockInCart: true
    }
    const contextMock = createContextMock();

    (contextMock.dispatch as jest.Mock).mockImplementationOnce(() => product)

    await (cartActions as any).stockSync(contextMock, stockTask);
    expect(contextMock.dispatch).toHaveBeenNthCalledWith(1, 'getItem', { product: { sku: 1 } })
    expect(contextMock.commit).toHaveBeenCalledWith(types.CART_UPD_ITEM_PROPS, {
      product: {
        info: { stock: 'In stock!' },
        is_in_stock: true,
        sku: 1
      }
    })
  })

  it.each([
    ['keeps the current cart when a replaced cart is not found', 'current-cart', 0],
    ['clears the current cart when it is not found', 'requested-cart', 1]
  ])('%s while estimated shipments load', async (_, cartToken, clearCount) => {
    let respond: (task: unknown) => void = () => undefined;
    (CartService.getItems as jest.Mock).mockReturnValueOnce(new Promise((resolve) => { respond = resolve; }));
    const getters = { getCartToken: 'requested-cart' };
    const contextMock = createContextMock({ getters });

    const pull = (cartActions as any).pullEstimatedShipments(contextMock);
    contextMock.getters.getCartToken = cartToken;
    respond({ resultCode: 404, result: 'No such entity with cartId = requested-cart' });
    await pull;

    expect((contextMock.dispatch as jest.Mock).mock.calls.filter(([action]) => action === 'clear')).toHaveLength(clearCount);
  });
});
