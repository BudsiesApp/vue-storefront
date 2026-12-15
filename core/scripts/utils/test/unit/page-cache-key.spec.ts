import { generatePageCacheKey } from '../../page-cache-key';

describe('generatePageCacheKey', () => {
  it('ignores the cart recovery promo-code instruction', () => {
    const withoutInstruction = generatePageCacheKey(
      'petsies_store',
      'https://example.com/alerts/recover/cart/id/1/code/2'
    );
    const withInstruction = generatePageCacheKey(
      'petsies_store',
      'https://example.com/alerts/recover/cart/id/1/code/2?applyPromoCode=true'
    );

    expect(withInstruction).toBe(withoutInstruction);
  });

  it('ignores unrelated query parameters', () => {
    const firstPage = generatePageCacheKey(
      'petsies_store',
      'https://example.com/alerts/recover/cart/id/1/code/2?step=1&applyPromoCode=true'
    );
    const secondPage = generatePageCacheKey(
      'petsies_store',
      'https://example.com/alerts/recover/cart/id/1/code/2?step=2&applyPromoCode=false'
    );

    expect(firstPage).toBe(secondPage);
  });
});

describe('Page-key behavior is preserved', () => {
  it.each([
    ['?email=&email=alice%40example.test&step=2', '/page/', 'email=&email=alice%40example.test&step=2'],
    ['?%65mail=alice%40example.test&image-url=https%3A%2F%2Fexample.test%2Falice.png', '/page/', '%65mail=alice%40example.test&image-url=https%3A%2F%2Fexample.test%2Falice.png'],
    ['?step=a%26email%3Db&step=c+d&coupon_code=', '/page/', 'step=a%26email%3Db&step=c+d&coupon_code='],
    ['?step=2', '/page/', 'step=2'],
    ['?aleid=a%2Bb&alart=c%2Fd&step=2', '/page/', 'aleid=a%2Bb&alart=c%2Fd&step=2'],
    ['?m-message-click-id=a%2Bb&m-message-click-id=c%2Fd&step=2', '/page/', 'm-message-click-id=a%2Bb&m-message-click-id=c%2Fd&step=2'],
    ['?page=2&customization=a.b&customization=a.c&other=x', '/page/?page=2&customization=a.b&customization=a.c', 'other=x'],
    ['?campaign=review&?page=2&?customization=a.b&page=3', '/page/?page=3', 'campaign=review&?page=2&?customization=a.b'],
    ['', '/page/', '']
  ])('splits %s once', (query, cleanUrl, strippedQuery) => {
    const { splitPageCacheUrl } = require('../../page-cache-key');
    const result = splitPageCacheUrl(new URL('https://example.test/page/' + query));
    expect(result).toEqual({ cleanUrl, strippedQuery });
    expect(generatePageCacheKey('synthetic', 'https://example.test/page/' + query)).toBe('page:synthetic:' + encodeURIComponent(cleanUrl));
  });
});

describe('Stripped query is appended to redirect locations', () => {
  it.each([
    ['/giftcards/', 'email=bob%40example.test&utm_source=fb', '/giftcards/?email=bob%40example.test&utm_source=fb'],
    ['/target/?step=2', 'coupon_code=BOB20', '/target/?step=2&coupon_code=BOB20'],
    ['/sign-in/?redirect-target=%2Faccount%2F', 'redirect-target=%2Fother%2F&email=bob%40example.test', '/sign-in/?redirect-target=%2Faccount%2F&email=bob%40example.test'],
    ['/target/?step=2#reviews', 'utm_source=fb', '/target/?step=2&utm_source=fb#reviews'],
    ['https://example.test/target/', 'gclid=synthetic', 'https://example.test/target/?gclid=synthetic'],
    ['/target/?step=2', '', '/target/?step=2'],
    ['/target/', '?page=2', '/target/??page=2']
  ])('%s + %s', (location, strippedQuery, expected) => {
    const { appendStrippedQuery } = require('../../page-cache-key');
    expect(appendStrippedQuery(location, strippedQuery)).toBe(expected);
  });
});

it('keeps store and allowed query dimensions significant', () => {
  const base = generatePageCacheKey('petsies_store', 'https://example.test/page/?step=1');
  expect(generatePageCacheKey('petsies_store', 'https://example.test/page/?step=1&aleid=one')).toBe(base);
  expect(generatePageCacheKey('petsies_store', 'https://example.test/page/?step=2&aleid=one')).toBe(base);
  expect(generatePageCacheKey('other_store', 'https://example.test/page/?step=1&alart=two')).not.toBe(base);
  expect(generatePageCacheKey('petsies_store', 'https://example.test/page/?step=1&ALEID=one')).toBe(base);
  expect(generatePageCacheKey('petsies_store', 'https://example.test/page/?step=1&m-message-click-id=one')).toBe(base);
  expect(generatePageCacheKey('petsies_store', 'https://example.test/page/?step=1&M-Message-Click-Id=one')).toBe(base);
  expect(generatePageCacheKey('petsies_store', 'https://example.test/page/?step=1&m-message-key-id=one')).toBe(base);
  expect(generatePageCacheKey('petsies_store', 'https://example.test/page/?page=1')).not.toBe(base);
  expect(generatePageCacheKey('petsies_store', 'https://example.test/page/?customization=a.b')).not.toBe(base);
});

it('distinguishes customization values and preserves repeat order in cache keys', () => {
  const first = generatePageCacheKey('store', 'https://example.test/p/?customization=a.one&customization=a.two');
  expect(generatePageCacheKey('store', 'https://example.test/p/?customization=a.two&customization=a.one')).not.toBe(first);
  expect(generatePageCacheKey('store', 'https://example.test/p/?customization=a.one&customization=a.three')).not.toBe(first);
  expect(generatePageCacheKey('store', 'https://example.test/p/?customization=a.one&customization=a.two&unknown=x')).toBe(first);
});
