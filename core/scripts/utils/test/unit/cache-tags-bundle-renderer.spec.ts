/** @jest-environment node */
import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import { createBundleRenderer } from 'vue-server-renderer';

function deferred<T> () {
  let complete: (value: T) => void;
  const promise = new Promise<T>(resolve => { complete = resolve; });
  return { promise, resolve: (value: T) => complete(value) };
}

// Transpile only the four production modules needed for the test. The small
// CommonJS module table below substitutes their unrelated network dependencies;
// Vue's bundle renderer, not this table, evaluates the bundle for each render.
function testBundle () {
  const files = {
    tags: 'core/cache-tags.ts',
    products: 'core/data-resolver/ProductService.ts',
    rush: 'src/modules/budsies/store/actions.ts',
    stories: 'src/modules/vsf-storyblok-module/store/actions.ts'
  };
  const factories = Object.entries(files).map(([name, file]) => {
    const source = fs.readFileSync(path.resolve(process.cwd(), file), 'utf8');
    const code = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019, esModuleInterop: true }
    }).outputText;
    return `${JSON.stringify(name)}: function (module, exports, require) {\n${code}\n}`;
  });
  return `
    const Vue = require('vue');
    const factories = { ${factories.join(',\n')} };
    const modules = {};
    const helpers = { getOptimizedFields: () => ({}), canCache: () => false };
    function load(name) {
      if (modules[name]) return modules[name].exports;
      const module = modules[name] = { exports: {} };
      factories[name](module, module.exports, dependency);
      return module.exports;
    }
    function dependency(name) {
      if (name === '@vue-storefront/core/cache-tags') return load('tags');
      if (name === 'vue') return Vue;
      if (name.endsWith('catalog/helpers/search')) return helpers;
      if (name === '@vue-storefront/core/lib/search') return { quickSearchByQuery: ({ query }) => { query.started(); return query.pending; } };
      if (name.endsWith('get-products-ids-from-search-query.function')) return { getProductsIdsFromSearchQuery: query => [query.id] };
      if (name.endsWith('catalog/helpers/prepare')) return { prepareProducts: products => products };
      if (name.endsWith('catalog/helpers/configure')) return { configureProducts: async ({ products }) => products };
      if (name === '@vue-storefront/core/helpers') return { isServer: true };
      if (name === 'config') return { cart: {}, products: {} };
      return {};
    }
    const tags = load('tags');
    const products = load('products').ProductService;
    const rush = load('rush').actions;
    const stories = load('stories').actions;
    module.exports = async function (context) {
      const page = context.page;
      context.sharedVue = Vue;
      tags.bindCacheTags(context.output.cacheTags);
      const pending = products.getProducts({ query: page });
      await rush.loadProductsRushAddons({ state: { isRushAddonsLoaded: true } }, { productSku: page.sku });
      await pending;
      await stories.loadStory({ state: { stories: { [page.story]: { story: {} } } } }, { fullSlug: page.story });
      return new Vue({ render: h => h('div', page.sku) });
    };
  `;
}

describe('Vue bundle renderer cache-tag isolation', () => {
  it.each([false, true])('evaluates the bundle per render with shared Vue; pajamas starts first: %s', async reverse => {
    const renderer = createBundleRenderer(testBundle());
    const cases = [
      { id: 101, resultId: 102, sku: 'pillows', story: 'pillows-top' },
      { id: 201, resultId: 202, sku: 'pajamas', story: 'pajamas-top' }
    ].map(page => {
      const loading = deferred<any>();
      const started = deferred<void>();
      return {
        page, loading, started,
        context: { output: { cacheTags: new Set<string>() }, page: { ...page, pending: loading.promise, started: () => started.resolve() } }
      };
    });
    const [first, second] = reverse ? [...cases].reverse() : cases;
    const firstRender = renderer.renderToString(first.context);
    await Promise.race([first.started.promise, firstRender.then(() => { throw new Error('First render did not load products'); })]);
    const secondRender = renderer.renderToString(second.context);
    await Promise.race([second.started.promise, secondRender.then(() => { throw new Error('Second render did not load products'); })]);
    for (const item of cases) item.loading.resolve({ items: [{ id: item.page.resultId }] });
    const html = await Promise.all([firstRender, secondRender]);
    expect(html[0]).toContain(first.page.sku);
    expect(html[1]).toContain(second.page.sku);
    expect(first.context['sharedVue']).toBe(second.context['sharedVue']);
    for (const { page, context } of cases) {
      expect([...context.output.cacheTags].sort()).toEqual([
        'product', `product_${page.id}`, `product_${page.resultId}`,
        'rush_addons', `rush_addons_${page.sku}`, 'storyblok', `storyblok_${page.story}`
      ].sort());
    }
  });
});
