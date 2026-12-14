import { buildUrlRewriteDestination } from '../../helpers/build-url-rewrite-destination';
import { getUrlRewriteRouteData } from '../../helpers/get-url-rewrite-route-data.function';
import { convertLegacyCustomizationQuery } from 'src/modules/customization-system/helpers/customization-query';

jest.mock('@vue-storefront/core/modules/url/helpers', () => ({
  normalizeUrlPath: (path: string) => path
}));

it('normalizes the pathname and merges only request keys absent from the target', () => {
  expect(buildUrlRewriteDestination('/create?front_design=paw&x=1&x=2#details', 'x=3&utm_source=a%2Bb'))
    .toBe('/create/?front_design=paw&x=1&x=2&utm_source=a%2Bb#details');
});

it('preserves an unrelated question-mark-prefixed request key during a rewrite', () => {
  expect(buildUrlRewriteDestination('/create?front_design=paw', 'utm_source=test&?front_design=other'))
    .toBe('/create/?front_design=paw&utm_source=test&?front_design=other');
});

it('gives the rewrite target precedence over conflicting legacy selections on both entry points', () => {
  const target = '/photo-pillows/create?front_design=phrasepetsiesfoundpaw';
  const request = 'front_design=phrasePetsiesForeverInHeart&back_design=heart&utm_source=test';
  const converted = convertLegacyCustomizationQuery(new URLSearchParams(request)).toString();
  const server = buildUrlRewriteDestination(target, converted);
  const browser = getUrlRewriteRouteData('/pet-paw-custom-pillow/', target, request).params.targetPath;
  for (const destination of [server, browser]) {
    const url = new URL(destination, 'https://example.test');
    expect(url.searchParams.get('front_design')).toBe('phrasepetsiesfoundpaw');
    expect(url.searchParams.getAll('customization')).not.toContain('front_design.phrasePetsiesForeverInHeart');
    expect(url.searchParams.get('utm_source')).toBe('test');
    expect(url.searchParams.get('back_design') || url.searchParams.get('customization')).toMatch(/heart/);
  }
});

it('works in an SSR sandbox without URLSearchParams', () => {
  const original = global.URLSearchParams;
  try {
    (global as any).URLSearchParams = undefined;
    expect(buildUrlRewriteDestination('create?front_design=paw', 'utm_source=test'))
      .toBe('/create/?front_design=paw&utm_source=test');
  } finally {
    global.URLSearchParams = original;
  }
});
