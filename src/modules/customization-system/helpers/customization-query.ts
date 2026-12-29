import { QueryList, QueryListPair, readRouteQueryList, RouteQuery } from '@vue-storefront/core/helpers/query-list';
import { legacyCustomizationQueryNames } from './legacy-customization-query-names';

export const customizationQueryList: QueryList = {
  name: 'customization',
  legacyNames: legacyCustomizationQueryNames
};

export function readCustomizationRouteQuery (query: RouteQuery): QueryListPair[] {
  return readRouteQueryList(query, customizationQueryList);
}
