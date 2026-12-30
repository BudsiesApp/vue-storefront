import { QueryList, QueryListPair, readRouteQueryList, RouteQuery } from '@vue-storefront/core/helpers/query-list';

export const customizationQueryList: QueryList = {
  name: 'customization',
  legacyNames: [
    'product_design',
    'background_design',
    'background_style',
    'back_design',
    'front_design',
    'keychain_style'
  ]
};

export function readCustomizationRouteQuery (query: RouteQuery): QueryListPair[] {
  return readRouteQueryList(query, customizationQueryList);
}
