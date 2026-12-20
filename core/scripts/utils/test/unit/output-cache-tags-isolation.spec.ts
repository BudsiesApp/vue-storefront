import { serverHarness } from './fixtures/output-cache';

jest.mock('@vue-storefront/core/modules/catalog/helpers/search', () => ({
  getOptimizedFields: () => ({ excluded: null, included: null }), canCache: () => false, storeProductToCache: jest.fn()
}));
jest.mock('@vue-storefront/core/modules/catalog/helpers', () => ({ doPlatformPricesSync: jest.fn() }));
jest.mock('@vue-storefront/core/modules/catalog/helpers/prepare', () => ({ prepareProducts: products => products }));
jest.mock('@vue-storefront/core/modules/catalog/helpers/configure', () => ({ configureProducts: async ({ products }) => products }));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: true }));
jest.mock('@vue-storefront/core/helpers/getApiEndpointUrl', () => jest.fn());
jest.mock('@vue-storefront/core/helpers/get-products-ids-from-search-query.function', () => ({
  getProductsIdsFromSearchQuery: query => [query.id]
}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ currentStoreView: () => ({}) }));
jest.mock('@vue-storefront/core/lib/sync', () => ({ TaskQueue: {} }));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: {} }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/i18n', () => ({}));
jest.mock('src/modules/shared', () => ({}));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({}));
jest.mock('config', () => ({ cart: {}, products: {} }));

const pages = {
  pillows: { id: 101, resultId: 102, sku: 'pillows', story: 'pillows-top' },
  pajamas: { id: 201, resultId: 202, sku: 'pajamas', story: 'pajamas-top' }
};

function deferred<T> () {
  let complete: (value: T) => void;
  const promise = new Promise<T>(resolve => { complete = resolve; });
  return { promise, resolve: value => complete(value) };
}

// Each isolated registry models a server bundle evaluation; Vue remains external
// and is deliberately shared by all evaluations, as in the production renderer.
const sharedVue = require('vue');
jest.doMock('vue', () => sharedVue);
const sharedSearch = jest.fn();
jest.doMock('@vue-storefront/core/lib/search', () => ({ quickSearchByQuery: sharedSearch, isOnline: () => true }));

function bundle () {
  let result;
  jest.isolateModules(() => {
    result = {
      tags: require('../../../../cache-tags'),
      products: require('../../../../data-resolver/ProductService').ProductService,
      rush: require('src/modules/budsies/store/actions').actions,
      stories: require('src/modules/vsf-storyblok-module/store/actions').actions
    };
  });
  return result;
}

function sorted (tags: Iterable<string>) { return Array.from(tags).sort(); }
function headerTags (response) { return sorted(response.get('x-vs-cache-tags').split(' ')); }

function renderer (pending: Map<number, ReturnType<typeof deferred<any>>>, version: () => string, started = new Map<number, ReturnType<typeof deferred<void>>>()) {
  return async ctx => {
    sharedSearch.mockImplementation(({ query }) => {
      started.get(query.id)?.resolve();
      return pending.get(query.id).promise;
    });
    const page = ctx.url.startsWith('/buddy-pillows/') ? pages.pillows : pages.pajamas;
    const { tags, products, rush, stories } = bundle();
    tags.bindCacheTags(ctx.output.cacheTags);
    const loading = products.getProducts({ query: { id: page.id } });
    await rush.loadProductsRushAddons({ state: { isRushAddonsLoaded: true } }, { productSku: page.sku });
    await loading;
    await stories.loadStory({ state: { stories: { [page.story]: { story: {} } } } }, { fullSlug: page.story });
    return `${page.sku}:${version()}`;
  };
}

function load (page) {
  const gate = deferred<any>();
  return { gate, complete: () => gate.resolve({ items: [{ id: page.resultId }] }) };
}

async function sequentialTags (page, url: string) {
  const loading = load(page);
  const h = serverHarness(renderer(new Map([[page.id, loading.gate]]), () => 'old'));
  const visit = h.visit(url);
  loading.complete();
  const response = await visit;
  if (h.logger.error.mock.calls.length) throw h.logger.error.mock.calls[0][2];
  return headerTags(response);
}

describe('render bundle cache-tag isolation', () => {
  const pillowUrl = '/buddy-pillows/create/';
  const pajamaUrl = '/custom-pajamas/';

  it.each([false, true])('keeps complete tags when overlapping; pajamas starts first: %s', async reverse => {
    const expectedPillows = await sequentialTags(pages.pillows, pillowUrl);
    const expectedPajamas = await sequentialTags(pages.pajamas, pajamaUrl);
    expect(expectedPillows).toEqual(sorted(['product', 'product_101', 'product_102', 'rush_addons', 'rush_addons_pillows', 'storyblok', 'storyblok_pillows-top']));
    expect(expectedPajamas).toEqual(sorted(['product', 'product_201', 'product_202', 'rush_addons', 'rush_addons_pajamas', 'storyblok', 'storyblok_pajamas-top']));

    const pillowLoad = load(pages.pillows);
    const pajamaLoad = load(pages.pajamas);
    const started = new Map([[101, deferred<void>()], [201, deferred<void>()]]);
    const h = serverHarness(renderer(new Map([[101, pillowLoad.gate], [201, pajamaLoad.gate]]), () => 'old', started));
    const first = reverse ? pajamaUrl : pillowUrl;
    const second = reverse ? pillowUrl : pajamaUrl;
    const firstVisit = h.visit(first);
    // Wait for the first resolver's pre-await product write before starting the second render.
    await started.get(reverse ? 201 : 101).promise;
    const secondVisit = h.visit(second);
    await started.get(reverse ? 101 : 201).promise;
    pillowLoad.complete();
    pajamaLoad.complete();
    const responses = await Promise.all([firstVisit, secondVisit]);
    expect(headerTags(responses[reverse ? 1 : 0])).toEqual(expectedPillows);
    expect(headerTags(responses[reverse ? 0 : 1])).toEqual(expectedPajamas);
  });

  it('invalidates both Pillows variants but retains the unrelated Pajamas entry', async () => {
    const pillowLoad = load(pages.pillows);
    const pajamaLoad = load(pages.pajamas);
    let version = 'old';
    const h = serverHarness(renderer(new Map([[101, pillowLoad.gate], [201, pajamaLoad.gate]]), () => version));
    h.config.server.availableCacheTags.push('storyblok');
    const urls = [pillowUrl, pillowUrl + '?step=2', pajamaUrl];
    const visits = urls.map(url => h.visit(url));
    pillowLoad.complete();
    pajamaLoad.complete();
    const responses = await Promise.all(visits);
    const expected = [await sequentialTags(pages.pillows, pillowUrl), await sequentialTags(pages.pillows, pillowUrl), await sequentialTags(pages.pajamas, pajamaUrl)];
    responses.forEach((res, i) => expect(headerTags(res)).toEqual(expected[i]));
    for (let i = 0; i < urls.length; i++) {
      const key = h.outputCache.createRequest('main', 'https://example.test' + urls[i]).key;
      expect(sorted([...h.cache.tags].filter(([, keys]) => keys.has(key)).map(([tag]) => tag))).toEqual(expected[i]);
      expect(h.cache.entries.has(key)).toBe(true);
    }
    version = 'published';
    expect((await h.invalidate('storyblok_pillows-top')).statusCode).toBe(200);
    for (const url of urls.slice(0, 2)) {
      const res = await h.visit(url);
      expect(res.body).toBe('pillows:published');
      expect(res.get('x-vs-cache')).not.toBe('Hit');
    }
    const pajamas = await h.visit(pajamaUrl);
    expect(pajamas.get('x-vs-cache')).toBe('Hit');
    expect(pajamas.body).toBe('pajamas:old');
    expect(h.renderer.renderToString).toHaveBeenCalledTimes(5);
  });
});
