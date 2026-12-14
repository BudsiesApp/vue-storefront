import { initSSRRequestContext } from '../../ssr-renderer';
import { splitPageCacheUrl } from '../../page-cache-key';

jest.mock('lodash/omit', () => jest.fn());
jest.mock('lodash/set', () => jest.fn());
jest.mock('lodash/get', () => jest.fn());

it.each(['page=2%', 'customization=front_design.blue%'])(
  'passes malformed allowed query %s to routing without throwing',
  query => {
    const cleanUrl = splitPageCacheUrl(new URL(`https://example.test/photo-pillows/create/?${query}`)).cleanUrl;
    const context = initSSRRequestContext({}, { url: cleanUrl }, {}, {}, cleanUrl);
    expect(context.url).toBe(`/photo-pillows/create/?${query}`);
  }
);
