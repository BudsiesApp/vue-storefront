import VueRouter from 'vue-router';

import { readCategorySelection } from '@vue-storefront/core/modules/catalog-next/helpers/category-query';
import { splitPageCacheUrl } from '../../page-cache-key';
import { initSSRRequestContext } from '../../ssr-renderer';

// Jest cannot load these CommonJS files here, and the request context does not use them.
jest.mock('lodash/omit', () => jest.fn());
jest.mock('lodash/set', () => jest.fn());
jest.mock('lodash/get', () => jest.fn());

it('keeps valid filters next to a value with an encoded percent sign', () => {
  const query = new URLSearchParams({ filters: 'price.50.0-100.0,size.50%' });
  const { cleanUrl } = splitPageCacheUrl(new URL(`https://example.test/c/caf%C3%A9/?${query}`));
  const context = initSSRRequestContext({}, { url: cleanUrl }, {}, {}, cleanUrl);
  const { route } = new VueRouter({ mode: 'abstract' }).resolve(context.url);

  expect(route.path).toBe('/c/caf\u00e9/');
  expect(readCategorySelection(route.query)).toEqual({ price: ['50.0-100.0'], size: ['50%'] });
});
