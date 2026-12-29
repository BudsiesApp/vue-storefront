import { formatQueryList, restoreListCommas } from '@vue-storefront/core/helpers/query-list';
import { appendStrippedQuery, getQueryPairs, queryPairName } from '@vue-storefront/core/scripts/utils/page-cache-key';
import queryString from 'query-string';
import { customizationQueryList, readCustomizationRouteQuery } from 'src/modules/customization-system/helpers/customization-query';

const customizationKeys = [customizationQueryList.name, ...customizationQueryList.legacyNames];

function withoutCustomization (query: string): string[] {
  return getQueryPairs(query).filter((pair) => !customizationKeys.includes(queryPairName(pair)));
}

export function buildUrlRewriteDestination (target: string, query = ''): string {
  const hashIndex = target.indexOf('#');
  const hash = hashIndex < 0 ? '' : target.slice(hashIndex);
  const withoutHash = hashIndex < 0 ? target : target.slice(0, hashIndex);
  const queryIndex = withoutHash.indexOf('?');
  const pathname = queryIndex < 0 ? withoutHash : withoutHash.slice(0, queryIndex);
  const targetQuery = queryIndex < 0 ? '' : withoutHash.slice(queryIndex + 1);

  const targetSelections = readCustomizationRouteQuery(queryString.parse(targetQuery));
  const targetOptions = new Set(targetSelections.map(([option]) => option));
  const requestSelections = readCustomizationRouteQuery(queryString.parse(query))
    .filter(([option]) => !targetOptions.has(option));
  const customization = formatQueryList([...targetSelections, ...requestSelections]);

  const destinationPairs = withoutCustomization(targetQuery);
  if (customization) destinationPairs.push(`${customizationQueryList.name}=${encodeURIComponent(customization)}`);
  const normalizedPath = pathname.replace(/^\/+|\/+$/g, '');
  const path = normalizedPath ? `/${normalizedPath}/` : '/';
  const destination = appendStrippedQuery(`?${destinationPairs.join('&')}`, withoutCustomization(query).join('&'));
  const destinationQuery = restoreListCommas(destination.slice(1));
  return `${path}${destinationQuery ? `?${destinationQuery}` : ''}${hash}`;
}
