import Vuex, { Store } from 'vuex';
import Vue from 'vue';

import { CampaignContent } from '../../types/CampaignContent.interface';

Vue.use(Vuex);

const PRODUCT_DISCOUNTS_MUTATION = 'product/SET_PRODUCT_DISCOUNTED_PRICE';
const CART_DISCOUNTS_MUTATION = 'cart/CART_SET_PRODUCT_DISCOUNTED_PRICE';
const CONTENT_KEY = 'shop/promotionPlatform/campaign-content';
const CONTENT_MUTATION = 'promotionPlatform/promotionPlatform/SET_CAMPAIGN_CONTENT';

const mockStorage = {
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn((key: string, value: any) => {
    localStorage.setItem(`shop/promotionPlatform/${key}`, JSON.stringify(value));
    return Promise.resolve();
  }),
  removeItem: jest.fn((key: string) => {
    localStorage.removeItem(`shop/promotionPlatform/${key}`);
    return Promise.resolve();
  })
};
const mockService = {
  fetchActiveCampaign: jest.fn(),
  updateActiveCampaign: jest.fn(),
  fetchDefaultActiveCampaignData: jest.fn()
};
let mockRootStore: Store<any>;

jest.mock('@vue-storefront/core/store', () => ({
  __esModule: true,
  get default () { return mockRootStore; }
}));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({
  StorageManager: { init: jest.fn(), get: () => mockStorage }
}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({
  currentStoreView: () => ({ storeCode: '' })
}));
jest.mock('@vue-storefront/core/modules/cart', () => ({
  CART_SET_PRODUCT_DISCOUNTED_PRICE_MUTATION: 'cart/CART_SET_PRODUCT_DISCOUNTED_PRICE'
}));
jest.mock('@vue-storefront/core/modules/catalog', () => ({
  SET_PRODUCT_DISCOUNTED_PRICE_MUTATION: 'product/SET_PRODUCT_DISCOUNTED_PRICE'
}));
jest.mock('@vue-storefront/core/modules/cart/store/mutation-types', () => ({
  CART_ADD_ITEM: 'ADD'
}));
jest.mock('../../promotion-platform.service', () => ({
  PromotionPlatformService: mockService
}));
jest.mock('config', () => ({ storeViews: { multistore: false, commonCache: true } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { info: () => () => undefined, error: () => () => undefined }
}));
jest.mock('src/modules/shared', () => ({
  parseLocalStorageValue: (value: string) => value ? JSON.parse(value) : undefined,
  localStorageSynchronizationFactory: jest.requireActual('../../../shared/helpers/local-storage-synchronization.factory').localStorageSynchronizationFactory
}));

function campaign (title: string, discounts?: CampaignContent['discounts']): CampaignContent {
  return { image_banner: { title }, discounts } as any;
}

const discounts = { 1: { regular: 10, special: 5 } } as any;
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

describe('promotion campaign application after app mount', () => {
  let store: Store<any>;
  let eventBus: any;
  let mountApp: () => void;
  let productDiscounts: any[];
  let cartDiscounts: any[];

  const storageListeners: EventListener[] = [];
  const addEventListener = window.addEventListener.bind(window);

  beforeAll(() => {
    jest.spyOn(window, 'addEventListener').mockImplementation((type: string, listener: any, options?: any) => {
      if (type === 'storage') {
        storageListeners.push(listener);
      }
      addEventListener(type, listener, options);
    });
  });

  afterEach(() => {
    storageListeners.splice(0).forEach(listener => window.removeEventListener('storage', listener));
  });

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    localStorage.clear();
    productDiscounts = [];
    cartDiscounts = [];

    const { PromotionPlatformModule } = require('../../index');
    eventBus = require('@vue-storefront/core/compatibility/plugins/event-bus').default;
    eventBus.$off();
    mountApp = () => require('@vue-storefront/core/hooks').coreHooksExecutors.afterAppMounted();

    store = new Store({
      mutations: {
        [PRODUCT_DISCOUNTS_MUTATION]: (_: any, payload: any) => { productDiscounts.push(payload); },
        [CART_DISCOUNTS_MUTATION]: (_: any, payload: any) => { cartDiscounts.push(payload); }
      },
      getters: { 'cart/getCartToken': () => 'cart-1' }
    });
    mockRootStore = store;

    PromotionPlatformModule({
      app: { $isServer: false, $route: { query: {} } },
      store
    });
  });

  const content = () => store.state.promotionPlatform.campaignContent;
  const contentWrites = () => mockStorage.setItem.mock.calls.filter(call => (call as any[])[0] === 'campaign-content');
  const storedTitle = () => {
    const stored = localStorage.getItem(CONTENT_KEY);
    return stored ? JSON.parse(stored).image_banner.title : undefined;
  };
  const lastDiscounts = () => [productDiscounts[productDiscounts.length - 1], cartDiscounts[cartDiscounts.length - 1]];
  const storageChange = (key: string | null, value?: CampaignContent) => {
    if (key && value) {
      localStorage.setItem(key, JSON.stringify(value));
    }
    if (!key) {
      localStorage.clear();
    }
    window.dispatchEvent(new StorageEvent('storage', { key }));
  };

  it('keeps the token available and the content pending until mount', async () => {
    mockService.fetchActiveCampaign.mockResolvedValue({ campaignContent: campaign('early', discounts), campaignToken: 'token-1' });

    const response = await store.dispatch('promotionPlatform/fetchActiveCampaign', { cartId: 'cart-1' });

    expect(response.campaignToken).toBe('token-1');
    expect(store.getters['promotionPlatform/campaignToken']).toBe('token-1');
    expect(content()).toBeUndefined();
    expect(productDiscounts).toEqual([]);
    expect(cartDiscounts).toEqual([]);

    mountApp();

    expect(content().image_banner.title).toBe('early');
    expect(lastDiscounts()).toEqual([discounts, discounts]);
    expect(storedTitle()).toBe('early');
  });

  it('applies responses immediately after mount', async () => {
    mountApp();
    mockService.updateActiveCampaign.mockResolvedValue({ campaignContent: campaign('late'), campaignToken: 'token-2' });

    await store.dispatch('promotionPlatform/updateActiveCampaign', {});

    expect(content().image_banner.title).toBe('late');
  });

  it('applies the default campaign without a mount', async () => {
    mockService.fetchDefaultActiveCampaignData.mockResolvedValue({ campaignContent: campaign('default', discounts) });

    await store.dispatch('promotionPlatform/fetchDefaultActiveCampaignData');

    expect(content().image_banner.title).toBe('default');
    expect(lastDiscounts()).toEqual([discounts, discounts]);
  });

  it('starts the follow-up update before mount and lets its result win', async () => {
    mockService.fetchActiveCampaign.mockResolvedValue({ campaignContent: {}, campaignToken: 'token-1' });
    mockService.updateActiveCampaign.mockResolvedValue({ campaignContent: campaign('customer'), campaignToken: 'token-2' });

    eventBus.$emit('session-after-started', 'user-token');
    await flush();

    expect(mockService.updateActiveCampaign).toHaveBeenCalledTimes(1);
    expect(content()).toBeUndefined();

    mountApp();

    expect(content().image_banner.title).toBe('customer');
  });

  it('uses the latest change when a request follows a storage change', async () => {
    storageChange(CONTENT_KEY, campaign('other tab', discounts));
    mockService.updateActiveCampaign.mockResolvedValue({ campaignContent: campaign('request'), campaignToken: 't' });
    await store.dispatch('promotionPlatform/updateActiveCampaign', {});

    mountApp();

    expect(content().image_banner.title).toBe('request');
    expect(lastDiscounts()).toEqual([{}, {}]);
    expect(storedTitle()).toBe('request');
  });

  it('reads the latest stored campaign at mount and does not overwrite it with an earlier response', async () => {
    mockService.updateActiveCampaign.mockResolvedValue({ campaignContent: campaign('request'), campaignToken: 't' });
    await store.dispatch('promotionPlatform/updateActiveCampaign', {});
    storageChange(CONTENT_KEY, campaign('first'));
    localStorage.setItem(CONTENT_KEY, JSON.stringify(campaign('second', discounts)));

    mountApp();

    expect(content().image_banner.title).toBe('second');
    expect(lastDiscounts()).toEqual([discounts, discounts]);
    expect(storedTitle()).toBe('second');
  });

  it('keeps another tab\'s newer campaign when its storage event arrives after mount', async () => {
    mockService.updateActiveCampaign.mockResolvedValue({ campaignContent: campaign('request', { 1: { regular: 10, special: 39 } } as any), campaignToken: 't' });
    await store.dispatch('promotionPlatform/updateActiveCampaign', {});
    localStorage.setItem(CONTENT_KEY, JSON.stringify(campaign('other tab', discounts)));

    mountApp();
    storageChange(CONTENT_KEY);

    expect(content().image_banner.title).toBe('other tab');
    expect(lastDiscounts()).toEqual([discounts, discounts]);
    expect(storedTitle()).toBe('other tab');
  });

  it('commits post-mount storage changes synchronously without writing back', () => {
    mountApp();

    storageChange(CONTENT_KEY, campaign('other tab', discounts));

    expect(content().image_banner.title).toBe('other tab');
    expect(lastDiscounts()).toEqual([discounts, discounts]);
    expect(contentWrites()).toEqual([]);
  });

  it('removes content on a pending clear without restoring a pending request', async () => {
    mockService.updateActiveCampaign.mockResolvedValue({ campaignContent: campaign('request', discounts), campaignToken: 't' });
    await store.dispatch('promotionPlatform/updateActiveCampaign', {});

    storageChange(null);

    expect(store.getters['promotionPlatform/campaignToken']).toBeUndefined();
    expect(content()).toBeUndefined();

    mountApp();

    expect(content()).toBeUndefined();
    expect(lastDiscounts()).toEqual([{}, {}]);
    expect(storedTitle()).toBeUndefined();
  });

  it.each(['before', 'after'])('keeps a newer campaign when a delayed clear arrives %s mount', async (arrival) => {
    if (arrival === 'after') {
      mountApp();
    }
    store.commit('promotionPlatform/promotionPlatform/SET_LAST_BANNER_VERSION_CLOSED_BY_USER', 'v1');
    localStorage.clear();
    mockService.updateActiveCampaign.mockResolvedValue({ campaignContent: campaign('newer', discounts), campaignToken: 'newer-token' });
    await store.dispatch('promotionPlatform/updateActiveCampaign', {});

    window.dispatchEvent(new StorageEvent('storage', { key: null }));

    if (arrival === 'before') {
      expect(content()).toBeUndefined();
      mountApp();
    }

    expect(content().image_banner.title).toBe('newer');
    expect(storedTitle()).toBe('newer');
    expect(lastDiscounts()).toEqual([discounts, discounts]);
    expect(store.getters['promotionPlatform/campaignToken']).toBe('newer-token');
    expect(JSON.parse(localStorage['shop/promotionPlatform/campaign-token'])).toBe('newer-token');
    expect(store.state.promotionPlatform.lastClosedBannerVersionByUser).toBeUndefined();
  });

  it('clears a mounted tab completely and keeps persisting later changes', async () => {
    mountApp();
    store.commit(CONTENT_MUTATION, campaign('old', discounts));
    expect(lastDiscounts()).toEqual([discounts, discounts]);
    store.commit('promotionPlatform/promotionPlatform/SET_LAST_BANNER_VERSION_CLOSED_BY_USER', 'v1');
    store.commit('promotionPlatform/promotionPlatform/SET_PRODUCTION_SPOT_COUNTDOWN_EXPIRATION_DATE', 123);
    mockStorage.setItem.mockClear();

    expect(() => storageChange(null)).not.toThrow();

    const state = store.state.promotionPlatform;
    expect(state.campaignContent).toBeUndefined();
    expect(state.campaignToken).toBeUndefined();
    expect(state.lastClosedBannerVersionByUser).toBeUndefined();
    expect(state.productionSpotCountdownExpirationDate).toBeUndefined();
    expect(lastDiscounts()).toEqual([{}, {}]);

    mockService.updateActiveCampaign.mockResolvedValue({ campaignContent: campaign('new'), campaignToken: 't' });
    await store.dispatch('promotionPlatform/updateActiveCampaign', {});
    store.commit('promotionPlatform/promotionPlatform/SET_LAST_BANNER_VERSION_CLOSED_BY_USER', 'v2');

    expect(storedTitle()).toBe('new');
    expect(mockStorage.setItem).toHaveBeenCalledWith('last-closed-by-user-version', 'v2');
  });
});
