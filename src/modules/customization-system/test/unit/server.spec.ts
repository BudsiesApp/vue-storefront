import { serverHooksExecutors } from '@vue-storefront/core/server/hooks';
import '../../server';

function request (originalUrl: string, method = 'GET') {
  const app = { use: jest.fn() };
  serverHooksExecutors.afterApplicationInitialized({ app: app as any, config: {}, isProd: false });
  const res = { redirect: jest.fn() };
  const next = jest.fn();
  app.use.mock.calls[0][0]({ method, originalUrl }, res, next);
  expect(next).toHaveBeenCalledTimes(res.redirect.mock.calls.length ? 0 : 1);
  return res.redirect.mock.calls[0];
}

it.each([
  [
    '/create?front_design=PAW&back_design=one&back_design=two&utm_source=example',
    '/create/?utm_source=example&customization=back_design.one,back_design.two,front_design.PAW'
  ],
  [
    '/create/?customization=front_design.paw&front_design=star&back_design=heart&ref=a&ref=b',
    '/create/?ref=a&ref=b&customization=front_design.paw,back_design.heart'
  ],
  [
    '/c/photo-pillows-designs?color=12&color=15&size=34&sort=final_price:desc&page=2&utm_source=example',
    '/c/photo-pillows-designs/?sort=final_price%3Adesc&page=2&utm_source=example&filters=color.12,color.15,size.34'
  ],
  [
    '/c/photo-pillows-designs/?filters=color.12%2Ccolor.15&color=17&size=34',
    '/c/photo-pillows-designs/?filters=color.12,color.15,size.34'
  ],
  ['/C/photo-pillows-designs?price=150.0-*', '/C/photo-pillows-designs/?filters=price.150.0-*'],
  [
    '/c/photo-pillows-designs/?size=34&customization=style.a%2Cstyle.b&front_design=paw',
    '/c/photo-pillows-designs/?customization=style.a,style.b,front_design.paw&filters=size.34'
  ]
])('redirects the legacy link %s', (originalUrl, location) => {
  expect(request(originalUrl)).toEqual([301, location]);
});

it.each([
  '/forevers/create/?size=34&color=12',
  '/c/photo-pillows-designs/details/?size=34',
  '/create/?customization=front_design.paw&utm_source=example',
  '/c/photo-pillows-designs/?filters=color.12&sort=final_price'
])('leaves %s to later middleware', originalUrl => {
  expect(request(originalUrl)).toBeUndefined();
});

it('does not redirect other methods', () => {
  expect(request('/create/?front_design=paw', 'POST')).toBeUndefined();
});

it('preserves a first query name beginning with a question mark', () => {
  const [status, location] = request('/create/??front_design=placeholder&back_design=heart');
  const url = new URL(location, 'http://localhost');
  expect(status).toBe(301);
  expect(url.searchParams.get('?front_design')).toBe('placeholder');
  expect(url.searchParams.get('customization')).toBe('back_design.heart');
});

it.each([
  '//evil.example/path?front_design=paw',
  '/\\evil.example/path?front_design=paw',
  'https://evil.example/path?front_design=paw'
])('does not redirect unsafe request target %s', originalUrl => {
  expect(request(originalUrl)).toBeUndefined();
});
