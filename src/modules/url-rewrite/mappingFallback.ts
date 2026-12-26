import { addCacheTag } from '@vue-storefront/core/cache-tags';
import { ActionContext } from 'vuex';
import queryString from 'query-string';

import { LocalizedRoute } from '@vue-storefront/core/lib/types';
import RootState from '@vue-storefront/core/types/RootState';
import { UrlState } from '@vue-storefront/core/modules/url/types/UrlState';
import { AsyncDataLoader } from '@vue-storefront/core/lib/async-data-loader';
import { isServer } from '@vue-storefront/core/helpers';
import { setServerRedirect } from '@vue-storefront/core/request-services';
import { Context } from '@vue-storefront/core/scripts/utils/types';

import { getUrlRewriteRouteData } from './helpers/get-url-rewrite-route-data.function';
import { UrlRewrite } from './store/types/url-rewrite.interface';
import { UrlRewriteResolution } from './types/url-rewrite-resolution.interface';

interface UrlRewritePayload {
  url: string,
  params: queryString.ParsedQuery<string>,
  ssrContext?: Context,
  redirect?: (path: string, statusCode?: number) => void
}

/**
 * On the server a matched rewrite is applied as a redirect and has no `route`.
 */
export const resolveUrlRewrite = async (
  { dispatch }: Pick<ActionContext<UrlState, RootState>, 'dispatch'>,
  {
    url,
    params,
    ssrContext,
    redirect
  }: UrlRewritePayload
): Promise<UrlRewriteResolution> => {
  addCacheTag(`url_rewrite`);
  addCacheTag(`url_rewrite_${url}`);

  const urlRewriteForRequestPath: UrlRewrite = await dispatch('urlRewrite/loadUrlRewrite', { requestPath: url }, { root: true });

  if (!urlRewriteForRequestPath) {
    return { matched: false };
  }

  const targetPath = urlRewriteForRequestPath.targetPath;
  const redirectCode = urlRewriteForRequestPath.redirectCode;

  if (!isServer) {
    return {
      matched: true,
      route: getUrlRewriteRouteData(
        url,
        targetPath,
        queryString.stringify(params)
      )
    };
  }

  let query = queryString.stringify(params);

  if (query) {
    query = `?${query}`;
  }

  const ssrRedirectFullPath = `/${targetPath}/${query}`;

  // serverPrefetch case, AsyncDataLoader is not used
  if (redirect) {
    redirect(ssrRedirectFullPath, redirectCode);
    return { matched: true };
  }

  if (ssrContext) {
    setServerRedirect(ssrContext, ssrRedirectFullPath, redirectCode);
    return { matched: true };
  }

  AsyncDataLoader.push({
    execute: async ({ context }) => {
      if (context) {
        setServerRedirect(context, ssrRedirectFullPath, redirectCode);
      }
    }
  })

  return { matched: true };
}

export const mappingFallbackForUrlRewrite = async (
  context: ActionContext<UrlState, RootState>,
  payload: UrlRewritePayload
): Promise<LocalizedRoute | undefined> => {
  const { route } = await resolveUrlRewrite(context, payload);

  return route;
}
