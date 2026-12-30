import { LocalizedRoute } from '@vue-storefront/core/lib/types';

export interface UrlRewriteResolution {
  matched: boolean,
  route?: LocalizedRoute
}
