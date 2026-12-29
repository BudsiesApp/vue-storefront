import Vue from 'vue';
import VueRouter from 'vue-router';
import Vuex, { Store } from 'vuex';
import { createRenderer } from 'vue-server-renderer';

import { coreHooksExecutors } from '@vue-storefront/core/hooks';

import Banner from '../../components/Banner.vue';
import { PromotionPlatformModule } from '../../index';

Vue.use(Vuex);
Vue.use(VueRouter);

let mockStore: Store<any>;
const mockServerCampaign = {
  countdown: { title: 'Server title', description: 'Server description', version: 'server', is_timer_enabled: false }
};
const mockBrowserCampaign = {
  countdown: {
    description: 'Browser description',
    version: 'browser',
    is_timer_enabled: true,
    date: '2100-01-01T00:00:00Z'
  }
};

jest.mock('config', () => ({ storeViews: { multistore: false, commonCache: true } }));
jest.mock('@vue-storefront/core/store', () => ({ __esModule: true, default: {} }));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({
  StorageManager: { init: jest.fn(), get: () => ({ setItem: () => Promise.resolve() }) }
}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ currentStoreView: () => ({ storeCode: '' }) }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: {} }));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false, PriceHelper: {} }));
jest.mock('@vue-storefront/core/application-services', () => ({ useStore: () => mockStore }));
jest.mock('@vue-storefront/core/modules/cart', () => ({
  CART_SET_PRODUCT_DISCOUNTED_PRICE_MUTATION: 'setCartDiscounts'
}));
jest.mock('@vue-storefront/core/modules/cart/store/mutation-types', () => ({ CART_ADD_ITEM: 'ADD' }));
jest.mock('@vue-storefront/core/modules/catalog', () => ({
  PRODUCT_LOCALIZED_PRICE_DICTIONARY: 'prices',
  SET_PRODUCT_DISCOUNTED_PRICE_MUTATION: 'setProductDiscounts'
}));
jest.mock('src/modules/currency', () => ({
  DEFAULT_CURRENCY: { code: 'USD', symbol: '$' },
  GET_ACTIVE_CURRENCY: 'currency',
  GET_CURRENCY_EXCHANGE_RATE: 'exchangeRate'
}));
jest.mock('src/modules/shared', () => ({
  parseLocalStorageValue: jest.fn(),
  localStorageSynchronizationFactory: () => ({ setItems: jest.fn() })
}));
jest.mock('../../composables/use-banner-coupon-shortcut', () => ({
  useBannerCouponShortcut: () => ({
    onCouponShortcutClick: jest.fn(),
    resetDirectiveCouponCode: jest.fn(),
    syncCouponShortcutState: jest.fn()
  })
}));
jest.mock('../../promotion-platform.service', () => ({
  PromotionPlatformService: {
    fetchDefaultActiveCampaignData: () => Promise.resolve({ campaignContent: mockServerCampaign }),
    updateActiveCampaign: () => Promise.resolve({ campaignContent: mockBrowserCampaign, campaignToken: 'token' })
  }
}));

function createStore (isServer: boolean): Store<any> {
  const store = new Store<any>({
    getters: { prices: () => ({}), 'product/getProductBySkuDictionary': () => ({}) },
    mutations: { setProductDiscounts: jest.fn(), setCartDiscounts: jest.fn() }
  });
  PromotionPlatformModule({ app: { $isServer: isServer, $route: { query: {} } }, store } as any);
  return store;
}

function createApp (store: Store<any>): Vue {
  mockStore = store;
  return new Vue({ store, router: new VueRouter({ mode: 'abstract' }), render: h => h(Banner) });
}

describe('promotion banner hydration', () => {
  beforeAll(() => { (Vue.prototype as any).$t = (key: string) => key; });
  afterAll(() => { delete (Vue.prototype as any).$t; });

  it('hydrates the server campaign and shows the waiting campaign after mount', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation();
    const warn = jest.spyOn(console, 'warn').mockImplementation();

    const serverStore = createStore(true);
    await serverStore.dispatch('promotionPlatform/fetchDefaultActiveCampaignData');
    const container = document.createElement('div');
    container.innerHTML = await createRenderer().renderToString(createApp(serverStore));
    const root = container.firstElementChild as Element;
    const serverNodes = Array.from(root.querySelectorAll('*'));

    const clientStore = createStore(false);
    clientStore.replaceState(JSON.parse(JSON.stringify(serverStore.state)));
    await clientStore.dispatch('promotionPlatform/updateActiveCampaign', {});
    const client = createApp(clientStore).$mount(root);

    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.firstElementChild).toBe(root);
    const hydratedNodes = Array.from(root.querySelectorAll('*'));
    expect(hydratedNodes).toHaveLength(serverNodes.length);
    serverNodes.forEach((node, index) => expect(hydratedNodes[index]).toBe(node));
    expect(root.querySelector('._title')?.textContent).toBe('Server title');
    expect(root.querySelector('._content')?.textContent).toBe('Server description');
    expect(root.querySelector('._timer')).toBeNull();

    coreHooksExecutors.afterAppMounted();
    await Vue.nextTick();
    await Vue.nextTick();

    expect(root.querySelector('._title')).toBeNull();
    expect(root.querySelector('._content')?.textContent).toBe('Browser description');
    expect(root.querySelector('._timer')).not.toBeNull();
    expect((root.querySelector('.promotion-platform-countdown-banner-container') as HTMLElement).style.display).toBe('');

    client.$destroy();
    error.mockRestore();
    warn.mockRestore();
  });
});
