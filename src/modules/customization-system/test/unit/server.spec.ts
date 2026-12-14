import { serverHooksExecutors } from '@vue-storefront/core/server/hooks';
import '../../server';

it('redirects legacy GET requests before later middleware and preserves repeated values', () => {
  const app = { use: jest.fn() };
  serverHooksExecutors.afterApplicationInitialized({ app: app as any, config: {}, isProd: false });
  const middleware = app.use.mock.calls[0][0];
  const res = { redirect: jest.fn() };
  const next = jest.fn();
  middleware({
    method: 'GET',
    originalUrl: '/create?front_design=PAW&back_design=one&back_design=two&utm_source=example'
  }, res, next);
  expect(next).not.toHaveBeenCalled();
  const [status, location] = res.redirect.mock.calls[0];
  const url = new URL(location, 'http://localhost');
  expect(status).toBe(301);
  expect(url.pathname).toBe('/create/');
  expect(url.searchParams.getAll('customization')).toEqual(['back_design.one', 'back_design.two', 'front_design.PAW']);
  expect(url.searchParams.get('utm_source')).toBe('example');
});

it('preserves a first query name beginning with a question mark', () => {
  const app = { use: jest.fn() };
  serverHooksExecutors.afterApplicationInitialized({ app: app as any, config: {}, isProd: false });
  const res = { redirect: jest.fn() };
  const next = jest.fn();
  app.use.mock.calls[0][0]({
    method: 'GET',
    originalUrl: '/create/??front_design=placeholder&back_design=heart'
  }, res, next);
  expect(next).not.toHaveBeenCalled();
  const [status, location] = res.redirect.mock.calls[0];
  const url = new URL(location, 'http://localhost');
  expect(status).toBe(301);
  expect(url.searchParams.get('?front_design')).toBe('placeholder');
  expect(url.searchParams.getAll('customization')).toEqual(['back_design.heart']);
});

it.each([
  '//evil.example/path?front_design=paw',
  '/\\evil.example/path?front_design=paw',
  'https://evil.example/path?front_design=paw'
])('does not redirect unsafe request target %s', originalUrl => {
  const app = { use: jest.fn() };
  serverHooksExecutors.afterApplicationInitialized({ app: app as any, config: {}, isProd: false });
  const res = { redirect: jest.fn() };
  const next = jest.fn();
  app.use.mock.calls[0][0]({ method: 'GET', originalUrl }, res, next);
  expect(next).toHaveBeenCalled();
  expect(res.redirect).not.toHaveBeenCalled();
});
