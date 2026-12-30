import { createOutputCache } from '../../output-cache';
import { serverHarness } from './fixtures/output-cache';

it('bypasses a warm cache for previews while excluding only credentials from rendering', async () => {
  const cache = { get: jest.fn(), set: jest.fn(), invalidate: jest.fn() };
  const output = createOutputCache({
    cache,
    config: { server: { useOutputCache: true, useOutputCacheTagging: true, storyblokPreviewQueryPrefix: '_storyblok' } },
    logger: { warn: jest.fn(), error: jest.fn() }
  });
  const request = output.createRequest('store', 'https://example.test/page/?_storyblok=1&utm_source=test&%70assword=secret');
  expect(request.cleanUrl).toBe('/page/?_storyblok=1&utm_source=test');
  expect(request.strippedQuery).toBe('%70assword=secret');
  expect(await output.read(request)).toBeNull();
  await output.write(request, {
    headersSent: false, headers: {}, body: 'preview', httpCode: 200, redirect: null,
    cacheTags: new Set(), cookieReads: []
  });
  expect(cache.get).not.toHaveBeenCalled();
  expect(cache.set).not.toHaveBeenCalled();
});

it('renders preview redirects without reading or writing a warm public entry', async () => {
  const h = serverHarness(ctx => {
    ctx.output.redirect = { code: 301, path: '/target/' + ctx.url.slice(ctx.url.indexOf('?')) };
    return '';
  });
  await h.visit('/page/');
  const reads = h.cache.get.mock.calls.length;
  const writes = h.cache.set.mock.calls.length;
  const response = await h.visit('/page/?_storyblok=1&utm_source=test&password=hidden%2Bvalue');
  expect(response.get('location')).toBe('/target/?_storyblok=1&utm_source=test&password=hidden%2Bvalue');
  expect(h.cache.get).toHaveBeenCalledTimes(reads);
  expect(h.cache.set).toHaveBeenCalledTimes(writes);
});
