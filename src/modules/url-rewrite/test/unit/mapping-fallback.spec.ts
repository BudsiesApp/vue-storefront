import { AsyncDataLoader } from '@vue-storefront/core/lib/async-data-loader';
import { setServerRedirect } from '@vue-storefront/core/request-services';

import { resolveUrlRewrite } from '../../mappingFallback';

const helpers = jest.requireMock('@vue-storefront/core/helpers');

jest.mock('@vue-storefront/core/cache-tags', () => ({ addCacheTag: jest.fn() }));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false }));
jest.mock('@vue-storefront/core/lib/async-data-loader', () => ({ AsyncDataLoader: { push: jest.fn() } }));
jest.mock('@vue-storefront/core/request-services', () => ({ setServerRedirect: jest.fn() }));
jest.mock('@vue-storefront/core/modules/url/helpers', () => ({ normalizeUrlPath: (url: string) => url }));

describe('URL rewrite resolution', () => {
  const payload = { url: '/old/', params: { page: '2' } };
  const route = { name: 'url-rewrite', path: '/old/', params: { targetPath: 'new' } };
  let dispatch: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    helpers.isServer = false;
    dispatch = jest.fn().mockResolvedValue({ targetPath: 'new', redirectCode: 301 });
  });

  it('returns the target route in the browser after one lookup', async () => {
    await expect(resolveUrlRewrite({ dispatch }, payload)).resolves.toEqual({ matched: true, route });

    expect(dispatch.mock.calls).toEqual([['urlRewrite/loadUrlRewrite', { requestPath: '/old/' }, { root: true }]]);
  });

  it.each([true, false])('reports a miss without redirecting when isServer is %p', async isServer => {
    helpers.isServer = isServer;
    dispatch.mockResolvedValue(null);

    await expect(resolveUrlRewrite({ dispatch }, payload)).resolves.toEqual({ matched: false });
    expect(AsyncDataLoader.push).not.toHaveBeenCalled();
    expect(setServerRedirect).not.toHaveBeenCalled();
  });

  it('reports a match without a route when the server redirects through the data loader', async () => {
    helpers.isServer = true;
    const context = {};

    await expect(resolveUrlRewrite({ dispatch }, payload)).resolves.toEqual({ matched: true });

    await (AsyncDataLoader.push as jest.Mock).mock.calls[0][0].execute({ context });
    expect(setServerRedirect).toHaveBeenCalledWith(context, '/new/?page=2', 301);
  });

  it('reports a match without a route when the server redirects immediately', async () => {
    helpers.isServer = true;
    const ssrContext = {} as any;
    const redirect = jest.fn();

    await expect(resolveUrlRewrite({ dispatch }, { ...payload, ssrContext })).resolves.toEqual({ matched: true });
    expect(setServerRedirect).toHaveBeenCalledWith(ssrContext, '/new/?page=2', 301);

    await expect(resolveUrlRewrite({ dispatch }, { ...payload, redirect })).resolves.toEqual({ matched: true });
    expect(redirect).toHaveBeenCalledWith('/new/?page=2', 301);
  });

  it.each([301, 302])('merges the visitor design into a server redirect with status %i', async redirectCode => {
    helpers.isServer = true;
    const redirect = jest.fn();
    dispatch.mockResolvedValue({ targetPath: 'create?front_design=paw', redirectCode });

    await resolveUrlRewrite({ dispatch }, {
      url: '/old/', params: { customization: 'front_design.star,back_design.heart' }, redirect
    });
    expect(redirect).toHaveBeenCalledWith('/create/?customization=front_design.paw,back_design.heart', redirectCode);
  });

  it('propagates a failed lookup', async () => {
    dispatch.mockRejectedValue(new Error('lookup failed'));

    await expect(resolveUrlRewrite({ dispatch }, payload)).rejects.toThrow('lookup failed');
  });
});
