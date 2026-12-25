import { PromotionPlatformModule } from '../../index';

jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: { init: jest.fn() } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $once: jest.fn(), $on: jest.fn() }
}));
jest.mock('@vue-storefront/core/modules/cart', () => ({ CART_SET_PRODUCT_DISCOUNTED_PRICE_MUTATION: 'cart-price' }));
jest.mock('@vue-storefront/core/modules/catalog', () => ({ SET_PRODUCT_DISCOUNTED_PRICE_MUTATION: 'catalog-price' }));
jest.mock('@vue-storefront/core/modules/cart/store/mutation-types', () => ({ CART_ADD_ITEM: 'add', CART_SET_ITEMS: 'set' }));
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
  const notify = (type: string, payload: unknown) => store.subscribe.mock.calls
    .forEach(([listener]) => listener({ type, payload }, {}));

  return { store, notify };
}

const custom = { is_custom_product: true };

describe('production spot countdown', () => {
  it.each([
    ['a custom product is added', 'cart/add', { product: custom }],
    ['a cart read brings a custom product', 'cart/set', { items: [custom], addedItems: [custom] }]
  ])('ends when %s', (_, type, payload) => {
    const { store, notify } = setup();

    notify(type, payload);

    expect(store.commit).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a standard product is added', 'cart/add', { product: {} }],
    ['a cart read brings no new lines', 'cart/set', { items: [custom], addedItems: [] }]
  ])('continues when %s', (_, type, payload) => {
    const { store, notify } = setup();

    notify(type, payload);

    expect(store.commit).not.toHaveBeenCalled();
  });
});
