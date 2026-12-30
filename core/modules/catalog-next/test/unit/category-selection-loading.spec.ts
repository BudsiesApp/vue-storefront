import Vue from 'vue';
import Vuex from 'vuex';
import { router } from '@vue-storefront/core/app';
import { quickSearchByQuery } from '@vue-storefront/core/lib/search';
import actions from '../../store/category/actions';
import getters from '../../store/category/getters';
import mutations from '../../store/category/mutations';

jest.mock('config', () => ({
  api: { saveBandwidthOverCache: true },
  entities: { productList: {}, attribute: {}, category: {} },
  products: {
    defaultFilters: ['color', 'price', 'size'],
    systemFilterNames: ['sort'],
    routerFiltersSource: 'query',
    defaultSortBy: { attribute: 'updated_at', order: 'desc' },
    sortByAttributes: { Latest: 'updated_at:desc', Price: 'final_price:desc' }
  }
}));
jest.mock('@vue-storefront/core/app', () => ({ router: { currentRoute: { query: {} }, push: jest.fn() } }));
jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  buildFilterProductsQuery: jest.requireActual('@vue-storefront/core/helpers').buildFilterProductsQuery
}));
jest.mock('@vue-storefront/core/helpers/price', () => ({}));
jest.mock('@vue-storefront/core/store', () => ({}));
jest.mock('@vue-storefront/core/modules/url/helpers', () => ({}));
jest.mock('@vue-storefront/core/lib/search', () => ({ quickSearchByQuery: jest.fn() }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({
  currentStoreView: () => ({ i18n: { currencySign: '$' } }),
  removeStoreCodeFromRoute: value => value
}));
jest.mock('@vue-storefront/core/data-resolver', () => ({ CategoryService: {} }));
jest.mock('@vue-storefront/core/modules/breadcrumbs/helpers', () => ({ parseCategoryPath: jest.fn() }));
jest.mock('@vue-storefront/core/modules/catalog/helpers', () => ({ optionLabel: (_state, { optionId }) => optionId }));
jest.mock('@vue-storefront/core/modules/catalog/helpers/createCategoryListQuery', () => jest.fn());
jest.mock('@vue-storefront/core/modules/catalog/helpers/slugifyCategories', () => jest.fn());
jest.mock('@vue-storefront/core/modules/url/helpers/transformUrl', () => ({}));
jest.mock('../../helpers/cacheProductsHelper', () => ({}));
jest.mock('../../helpers/categoryHelpers', () => ({
  compareByLabel: (a, b) => a.label.localeCompare(b.label),
  getSearchOptionsFromRouteParams: params => params
}));
jest.mock('../../store/category/index', () => ({ nonReactiveState: { products: [] } }));
jest.mock('../../store/category/deprecatedActions', () => ({
  __esModule: true,
  default: { processCategoryProducts: (_context, { products }) => products }
}));

Vue.use(Vuex);

const catalog = [
  { sku: 'a', color: '12', size: '34', price: 40 },
  { sku: 'b', color: '12', size: '34', price: 80 },
  { sku: 'c', color: '15', size: '34', price: 30 },
  { sku: 'd', color: '17', size: '99', price: 90 }
];
const priceRanges = [{ key: '0.0-50.0', from: 0, to: 50 }, { key: '50.0-100.0', from: 50, to: 100 }, { key: '150.0-*', from: 150 }];

function aggregate (products) {
  const terms = name => ({ buckets: [...new Set(products.map(product => product[name]))].map(key => ({ key })) });
  return { agg_terms_color: terms('color'), agg_terms_size: terms('size'), agg_range_price: { buckets: priceRanges } };
}

function search ({ configuration = {}, start = 0, size = 50 }: any) {
  const products = catalog.filter(product => Object.entries<any[]>(configuration).every(([name, variants]) => variants.some(
    variant => name === 'price' ? product.price >= variant.from && product.price < (variant.to || Infinity) : product[name] === variant.id
  )));
  return {
    items: products.slice(start, start + size), start, perPage: size, total: products.length, aggregations: aggregate(products)
  };
}

function createStore () {
  const category = { id: 7, slug: 'pillows', url_path: 'c/pillows' };
  const findProducts = jest.fn(async (_context, payload) => search(payload));
  const store = new Vuex.Store<any>({
    state: { route: { params: { slug: 'pillows' }, query: {} }, attribute: {} },
    modules: {
      product: { namespaced: true, actions: { findProducts } },
      'category-next': {
        namespaced: true,
        state: { categoriesMap: { 7: category }, filtersMap: {}, products: [], searchProductsStats: {} } as any,
        actions,
        getters,
        mutations
      }
    }
  });
  const load = async (query, pageSize = 50, page = 1) => {
    const route = { path: '/c/pillows/', params: { slug: 'pillows' }, query };
    await store.dispatch('category-next/loadCategoryProducts', { route, category, page, pageSize });
    store.state.route = route;
    return store.state['category-next'].products;
  };
  return { store, load, findProducts, category };
}

beforeEach(() => {
  jest.clearAllMocks();
  (quickSearchByQuery as jest.Mock).mockImplementation(async () => ({ aggregations: aggregate(catalog) }));
});

it.each([
  [{ filters: 'color.12,color.15' }, ['a', 'b', 'c']],
  [{ filters: 'price.0.0-50.0,color.12,bad,unknown.1,size.missing' }, ['a']],
  [{ color: ['12', '15'], price: '0.0-50.0' }, ['a', 'c']],
  [{ filters: 'color.12', color: '17', size: '34' }, ['a', 'b']]
])('applies the available filters of %p', async (query, skus) => {
  const { store, load } = createStore();
  expect(await load(query)).toEqual(skus);
  expect(store.getters['category-next/getCategoryProductsTotal']).toBe(skus.length);
});

describe('price ranges', () => {
  // the searches of a first page, a numbered page, and scrolling on after hydration
  async function searches (query) {
    const { store, load, findProducts } = createStore();
    await load(query, 1);
    await load(query, 1, 2);
    store.replaceState(JSON.parse(JSON.stringify(store.state)));
    await store.dispatch('category-next/loadMoreCategoryProducts');
    return findProducts.mock.calls.map(([, { query, configuration, start }]) => ({
      filters: query.getAppliedFilters(), configuration, start
    }));
  }

  it.each([
    ['the first of two', { filters: 'price.0.0-50.0,price.50.0-100.0' }, 'price.0.0-50.0', { lte: 50 }],
    ['the first in reverse order', { filters: 'price.50.0-100.0,price.0.0-50.0' }, 'price.50.0-100.0', { gte: 50, lte: 100 }],
    ['the first available', { filters: 'price.missing,price.150.0-*,price.0.0-50.0,color.12,color.15' },
      'price.150.0-*,color.12,color.15', { gte: 150 }],
    ['the first available old value', { price: ['missing', '0.0-50.0', '50.0-100.0'] }, 'price.0.0-50.0', { lte: 50 }],
    ['none if the listed one is unavailable', { filters: 'price.missing,color.12', price: '0.0-50.0' }, 'color.12', undefined]
  ])('uses %s in every search', async (_name, query, equivalent, range) => {
    const actual = await searches(query);
    expect(actual).toEqual(await searches({ filters: equivalent }));
    expect(actual.map(({ filters }) => filters.find(({ attribute }) => attribute === 'price')?.value))
      .toEqual(actual.map(() => range));
  });
});

it('finds an available size that an earlier color search hid', async () => {
  const { store, load } = createStore();
  await load({ filters: 'color.12' });
  expect(store.state['category-next'].filtersMap[7].size.map(({ id }) => id)).toEqual(['34']);
  expect(quickSearchByQuery).toHaveBeenCalledTimes(1);

  expect(await load({ filters: 'color.12,size.34' })).toEqual(['a', 'b']);
  expect(quickSearchByQuery).toHaveBeenCalledTimes(1);

  expect(await load({ filters: 'size.99' })).toEqual(['d']);
  expect(quickSearchByQuery).toHaveBeenCalledTimes(2);
});

it('does not look up filters for unknown names or unrelated parameters', async () => {
  const { load } = createStore();
  await load({ utm_source: 'example' });
  await load({ filters: 'unknown.1' });
  expect(quickSearchByQuery).not.toHaveBeenCalled();
});

it('continues scrolling after the requested page with the same filters and order', async () => {
  const { store, load, findProducts } = createStore();
  expect(await load({ filters: 'size.34', sort: 'final_price:desc' }, 1, 2)).toEqual(['b']);
  expect(store.getters['category-next/getCategoryProductsTotal']).toBe(3);

  await store.dispatch('category-next/loadMoreCategoryProducts');
  expect(store.state['category-next'].products).toEqual(['b', 'c']);
  expect(findProducts.mock.calls.map(([, { sort }]) => sort)).toEqual(Array(3).fill('final_price:desc'));
});

it('shows no products for a page past the end without searching for it', async () => {
  const { store, load, findProducts } = createStore();
  expect(await load({ filters: 'color.12' }, 1, 3)).toEqual([]);
  expect(store.getters['category-next/getCategoryProductsTotal']).toBe(2);
  await store.dispatch('category-next/loadMoreCategoryProducts');
  expect(findProducts).toHaveBeenCalledTimes(1);
});

it('keeps the shown products, total and position until the requested page of a new selection loads', async () => {
  const { store, load, findProducts } = createStore();
  await load({ filters: 'color.12' }, 1);
  const shown = () => {
    const { products, searchProductsStats } = store.state['category-next'];
    return { products: [...products], searchProductsStats };
  };
  const before = shown();

  findProducts
    .mockImplementationOnce(async (_context, payload) => search(payload))
    .mockRejectedValueOnce(new Error('search failed'));
  await expect(load({ filters: 'size.34' }, 1, 2)).rejects.toThrow('search failed');
  expect(shown()).toEqual(before);

  expect(await load({ filters: 'size.34' }, 1, 2)).toEqual(['b']);
  expect(shown().searchProductsStats).toEqual({ perPage: 1, start: 1, total: 3 });
});

it('discards a scroll response after a new search replaced the products', async () => {
  const { store, load, findProducts } = createStore();
  await load({ filters: 'size.34' }, 1);
  let finishScroll;
  findProducts.mockImplementationOnce(() => new Promise(resolve => { finishScroll = resolve; }));
  const scroll = store.dispatch('category-next/loadMoreCategoryProducts');

  await load({ filters: 'color.12' }, 1);
  const stats = store.state['category-next'].searchProductsStats;
  finishScroll(search({ start: 1, size: 1 }));
  await scroll;
  expect(store.state['category-next'].products).toEqual(['a']);
  expect(store.state['category-next'].searchProductsStats).toEqual(stats);

  await store.dispatch('category-next/loadMoreCategoryProducts');
  expect(store.state['category-next'].products).toEqual(['a', 'b']);
});

describe('controls', () => {
  const query = { filters: 'color.12', sort: 'final_price:desc', page: '3', utm_source: 'example' };
  const color = { id: '15', type: 'color', label: '15' };

  it.each([
    ['adds a value', query, 'switchSearchFilters', [color],
      { filters: 'color.12,color.15', sort: 'final_price:desc', utm_source: 'example' }],
    ['removes the last value', query, 'switchSearchFilters', [{ ...color, id: '12' }],
      { sort: 'final_price:desc', utm_source: 'example' }],
    ['replaces a single-choice value', { ...query, filters: 'price.0.0-50.0' }, 'switchSearchFilters',
      [{ id: '50.0-100.0', type: 'price', label: '', single: true }],
      { filters: 'price.50.0-100.0', sort: 'final_price:desc', utm_source: 'example' }],
    ['changes the order', query, 'switchSearchFilters', [{ id: 'updated_at:desc', type: 'sort', label: '' }],
      { filters: 'color.12', sort: 'updated_at:desc', utm_source: 'example' }],
    ['rewrites legacy names', { color: '12', page: '3' }, 'switchSearchFilters', [color],
      { filters: 'color.12,color.15' }],
    ['clears filters', { ...query, size: '34' }, 'resetSearchFilters', undefined,
      { sort: 'final_price:desc', utm_source: 'example' }]
  ])('%s', async (_name, currentQuery, action, payload, expected) => {
    (router as any).currentRoute = { query: currentQuery };
    await createStore().store.dispatch(`category-next/${action}`, payload);
    expect((router.push as jest.Mock).mock.calls).toEqual([[{ query: expected }]]);
  });
});
