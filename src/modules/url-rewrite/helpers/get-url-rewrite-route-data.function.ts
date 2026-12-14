import { normalizeUrlPath } from '@vue-storefront/core/modules/url/helpers';
import { buildUrlRewriteDestination } from './build-url-rewrite-destination';

export function getUrlRewriteRouteData (
  requestPath: string,
  redirectPath: string,
  query?: string
) {
  requestPath = normalizeUrlPath(requestPath, false);

  if (!requestPath.endsWith('/')) {
    requestPath = `${requestPath}/`
  }

  return {
    name: 'url-rewrite',
    path: requestPath,
    params: {
      targetPath: buildUrlRewriteDestination(redirectPath, query)
    }
  };
}
