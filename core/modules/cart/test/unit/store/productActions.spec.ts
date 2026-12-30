import cartActions from '@vue-storefront/core/modules/cart/store/actions';
import { ProductService } from '@vue-storefront/core/data-resolver/ProductService';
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
    getShippingMethods: jest.fn()
  }
}));
jest.mock('@vue-storefront/core/data-resolver/ProductService', () => ({ ProductService: { getProducts: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({
  StorageManager: {
    get: jest.fn()
  }
}));
jest.mock('@vue-storefront/core/app', () => ({ router: jest.fn() }));
jest.mock('@vue-storefront/core/modules/catalog/helpers', () => ({
  configureProductAsync: jest.fn()
}));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  prepareProductsToAdd: jest.fn(),
  productsEquals: jest.fn(),
  validateProduct: jest.fn(),
  notifications: {
    createNotifications: jest.fn()
  },
  createCartItemForUpdate: jest.fn(),
  createDiffLog: jest.fn(() => ({
    pushNotifications: jest.fn(),
    pushServerResponse: jest.fn(),
    pushServerParty: jest.fn(),
    pushClientParty: jest.fn(),
    merge: jest.fn(),
    isEmpty: jest.fn()
  })),
  preparePaymentMethodsToSync: jest.fn()
}));
jest.mock('@vue-storefront/core/helpers', () => ({
  get isServer () {
    return true;
  },
  onlineHelper: {
    get isOnline () {
      return true;
    }
  },
  processLocalizedURLAddress: url => url
}));
jest.mock('src/modules/customization-system', () => ({}));
jest.mock('src/modules/shared', () => ({}));

describe('Cart productActions', () => {
  it('finds configurable children without putting the parent into the product store', async () => {
    const serverItem = { sku: 1, name: 'product1', product_type: 'configurable' }
    const contextMock = createContextMock();

    jest.mocked(ProductService.getProducts).mockResolvedValueOnce({ items: [serverItem] } as any);
    const result = await (cartActions as any).findProductOption(contextMock, { serverItem });
    expect(ProductService.getProducts).toHaveBeenCalledWith({ query: expect.objectContaining({ _appliedFilters: [{ attribute: 'configurable_children.sku', options: Object, scope: 'default', value: { eq: 1 } }] }), size: 1, start: 0, options: { prefetchGroupProducts: false, separateSelectedVariant: true } })
    expect(contextMock.dispatch).not.toHaveBeenCalled()
    expect(result).toEqual({ childSku: 1, sku: 1 })
  });

  it('finds product variant', async () => {
    const serverItem = { sku: 1, product_type: 'configurable' }
    const options = { sku: 2, childSku: 1 }
    const product = { sku: 1, name: 'product1', parentSku: 2 }
    const contextMock = createContextMock();

    (contextMock.dispatch as jest.Mock).mockResolvedValueOnce(options).mockResolvedValueOnce(product).mockResolvedValueOnce(product);

    const result = await (cartActions as any).getProductVariant(contextMock, { serverItem });
    expect(contextMock.dispatch).toHaveBeenNthCalledWith(1, 'findProductOption', { serverItem })
    expect(contextMock.dispatch).toHaveBeenNthCalledWith(2, 'product/single', { options }, { root: true })
    expect(contextMock.dispatch).toHaveBeenNthCalledWith(3, 'addVariantData', { product })
    expect(result).toEqual(product)
  });

  it.each([
    ['is not found', () => Promise.resolve(null)],
    ['cannot be looked up', () => Promise.reject(new Error('search failed'))]
  ])('finds nothing when the variant %s', async (_, findProductOption) => {
    const contextMock = createContextMock();

    (contextMock.dispatch as jest.Mock).mockImplementationOnce(findProductOption);

    expect(await (cartActions as any).getProductVariant(contextMock, { serverItem: { sku: 1 } })).toBeFalsy()
    expect(contextMock.dispatch).toHaveBeenCalledTimes(1)
  });
});
