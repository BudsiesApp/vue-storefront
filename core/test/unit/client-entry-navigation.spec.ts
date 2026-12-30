import Vue from 'vue';
import VueRouter from 'vue-router';

const mockCreateApp = jest.fn();
const mockStore = { state: {}, replaceState: jest.fn(), dispatch: jest.fn(async () => {}) };

jest.mock('config', () => ({ storeViews: {}, ssr: {} }));
jest.mock('@vue-storefront/core/app', () => ({ createApp: (...args) => mockCreateApp(...args) }));
jest.mock('@vue-storefront/core/store', () => ({ dispatch: jest.fn() }));
jest.mock('@vue-storefront/core/lib/sync/task', () => ({ registerSyncTaskProcessor: jest.fn() }));
jest.mock('@vue-storefront/i18n', () => ({ t: text => text }));
jest.mock('@vue-storefront/core/lib/storeCodeFromRoute', () => jest.fn());
jest.mock('@vue-storefront/core/lib/multistore', () => ({}));
jest.mock('@vue-storefront/core/modules/offline-order/helpers/onNetworkStatusChange', () => ({}));
jest.mock('@vue-storefront/core/service-worker/registration', () => ({}));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { debug: () => () => {}, error: () => () => {} } }));
jest.mock('../../lib/async-data-loader', () => ({ AsyncDataLoader: { flush: async () => {} } }));
jest.mock('../../hooks', () => ({ coreHooksExecutors: { beforeHydrated: state => state, afterAppMounted: jest.fn() } }));
jest.mock('../../lib/router-manager', () => ({ RouterManager: { flushRouteQueue: jest.fn(), isRouteDispatched: () => true } }));

Vue.use(VueRouter);

function deferred () {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((_resolve, _reject) => { resolve = _resolve; reject = _reject; });
  return { promise, resolve, reject };
}

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

describe('page data in browser navigation', () => {
  let router: VueRouter;
  let request: ReturnType<typeof deferred>;
  let mapping: ReturnType<typeof deferred>;
  let visited: string[];

  const go = (path: string) => { router.push(path).catch(() => {}); };

  beforeEach(async () => {
    request = deferred();
    mapping = deferred();
    visited = [];
    const page = { render: h => h('div') };
    router = new VueRouter({
      mode: 'abstract',
      routes: [
        { path: '/', name: 'home', component: page },
        { path: '/product', name: 'product', component: { ...page, asyncData: () => request.promise } as any },
        { path: '/other', name: 'other', component: page },
        { path: '/unmapped', name: 'unmapped', component: page },
        { path: '/error', name: 'error', component: page }
      ]
    });
    router.beforeEach(async (to, from, next) => {
      if (to.name === 'unmapped') await mapping.promise;
      next();
    });
    router.afterEach(to => { visited.push(to.name as string); });
    (window as any).__INITIAL_STATE__ = { storeView: { storeCode: 'petsies' } };
    mockCreateApp.mockResolvedValue({
      app: { $mount () { this._isMounted = true; } }, router, store: mockStore
    });
    await router.push('/');
    jest.isolateModules(() => { require('../../client-entry'); });
    await settle();
    visited = [];
    go('/product');
    await settle();
    expect(router.currentRoute.name).toBe('home');
  });

  it('finishes a failed load on the error page', async () => {
    request.reject(new Error('search failed'));
    await settle();
    expect(visited).toEqual(['error']);
    expect(router.currentRoute.name).toBe('error');
  });

  it('opens the page after a successful load, including a missing product', async () => {
    request.resolve();
    await settle();
    expect(visited).toEqual(['product']);
  });

  it('keeps a destination that was already opened', async () => {
    go('/other');
    await settle();
    request.reject(new Error('search failed'));
    await settle();
    expect(visited).toEqual(['other']);
    expect(router.currentRoute.name).toBe('other');
  });

  it('lets a destination finish resolving its address', async () => {
    go('/unmapped');
    await settle();
    request.reject(new Error('search failed'));
    await settle();
    expect(visited).toEqual([]);
    mapping.resolve();
    await settle();
    expect(visited).toEqual(['unmapped']);
  });

  it('stays on the current page when the customer selected it again', async () => {
    go('/');
    await settle();
    request.reject(new Error('search failed'));
    await settle();
    expect(visited).toEqual([]);
    expect(router.currentRoute.name).toBe('home');
  });
});
