import { cartHooksExecutors } from '@vue-storefront/core/modules/cart/hooks';
import { PromotionPlatformModule } from '../../index';

jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: { init: jest.fn() } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $once: jest.fn(), $on: jest.fn() }
}));
jest.mock('@vue-storefront/core/modules/cart', () => ({ CART_SET_PRODUCT_DISCOUNTED_PRICE_MUTATION: 'cart-price' }));
jest.mock('@vue-storefront/core/modules/catalog', () => ({ SET_PRODUCT_DISCOUNTED_PRICE_MUTATION: 'catalog-price' }));
jest.mock('../../helpers/cacheHandler.factory', () => ({ cacheHandlerFactory: jest.fn() }));
jest.mock('../../helpers/initEventBusListeners', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../../helpers/is-campaign-empty.function', () => ({ isCampaignEmpty: jest.fn() }));
jest.mock('../../helpers/get-local-storage-items.function', () => ({ getItemsFromStorage: jest.fn() }));
jest.mock('../../helpers/mouse-event-handler.factory', () => ({
  mouseEventHandlerFactory: () => ({ mouseEnterHandler: jest.fn(), mouseLeaveHandler: jest.fn() })
}));
jest.mock('../../store', () => ({ module: {} }));
jest.mock('../../../shared', () => ({ localStorageSynchronizationFactory: () => ({ setItems: jest.fn() }) }));

function setup () {
  const store = {
    registerModule: jest.fn(),
    subscribe: jest.fn(),
    commit: jest.fn(),
    dispatch: jest.fn(),
    getters: { 'promotionPlatform/productionSpotCountdownExpirationDate': Date.now() + 60000 }
  };
  PromotionPlatformModule({ app: { $isServer: false } as any, store: store as any } as any);

  return { store };
}

describe('production spot countdown', () => {
  it.each([
    ['ends when a custom product is added', true, 1],
    ['continues when a standard product is added', false, 0]
  ])('%s', (_, isCustomProduct, clearCount) => {
    const { store } = setup();

    cartHooksExecutors.afterAddToCart({ cartItem: { is_custom_product: isCustomProduct } as any, savedItem: {} as any });

    expect(store.commit).toHaveBeenCalledTimes(clearCount);
  });
});
