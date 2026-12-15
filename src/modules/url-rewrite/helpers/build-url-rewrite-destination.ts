import { appendStrippedQuery } from '@vue-storefront/core/scripts/utils/page-cache-key';
import queryString from 'query-string';
import { readCustomizationRouteQuery } from 'src/modules/customization-system/helpers/customization-query';
import { legacyCustomizationQueryNames } from 'src/modules/customization-system/helpers/legacy-customization-query-names';

export function buildUrlRewriteDestination (target: string, query = ''): string {
  const hashIndex = target.indexOf('#');
  const hash = hashIndex < 0 ? '' : target.slice(hashIndex);
  const withoutHash = hashIndex < 0 ? target : target.slice(0, hashIndex);
  const queryIndex = withoutHash.indexOf('?');
  const pathname = queryIndex < 0 ? withoutHash : withoutHash.slice(0, queryIndex);
  const targetQuery = queryIndex < 0 ? '' : withoutHash.slice(queryIndex);
  const parsedTarget = queryString.parse(targetQuery);
  const targetSelections = readCustomizationRouteQuery(parsedTarget);
  const targetOptions = new Set(targetSelections.map(([option]) => option));
  for (const name of legacyCustomizationQueryNames) {
    if (Object.prototype.hasOwnProperty.call(parsedTarget, name)) targetOptions.add(name);
  }
  const customizationPairs: string[] = [];
  const requestQuery = query.replace(/^\?/, '').split('&').filter(pair => {
    const parsed = queryString.parse(`?${pair}`);
    const name = Object.keys(parsed)[0];
    if (legacyCustomizationQueryNames.includes(name) && targetOptions.has(name)) return false;
    if (name !== 'customization') return true;
    const selections = readCustomizationRouteQuery(parsed);
    if (selections.length && targetOptions.has(selections[0][0])) return false;
    if (Object.prototype.hasOwnProperty.call(parsedTarget, 'customization')) {
      if (selections.length) customizationPairs.push(pair);
      return false;
    }
    return true;
  }).join('&');
  const normalizedPath = pathname.replace(/^\/+|\/+$/g, '');
  const path = normalizedPath ? `/${normalizedPath}/` : '/';
  const destination = appendStrippedQuery(`${path}${targetQuery}`, requestQuery);
  return `${destination}${customizationPairs.length ? `&${customizationPairs.join('&')}` : ''}${hash}`;
}
