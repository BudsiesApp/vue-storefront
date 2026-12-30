import { queryPairName } from '../scripts/utils/page-cache-key';

export type QueryListPair = [name: string, value: string];
export type RouteQuery = Record<string, string | (string | null)[] | null | undefined>;

export interface QueryList {
  name: string,
  legacyNames: string[]
}

export function parseQueryList (list: string): QueryListPair[] {
  const pairs: QueryListPair[] = [];
  for (const item of list.split(',')) {
    const separator = item.indexOf('.');
    if (separator <= 0 || separator === item.length - 1) continue;
    pairs.push([item.slice(0, separator), item.slice(separator + 1)]);
  }
  return pairs;
}

export function formatQueryList (pairs: QueryListPair[]): string {
  return pairs.map(([name, value]) => `${name}.${value}`).join(',');
}

function readQueryListWithLegacyFallback (getAll: (name: string) => string[], { name: listName, legacyNames }: QueryList): QueryListPair[] {
  const pairs = parseQueryList(getAll(listName)[0] || '');
  const listedNames = new Set(pairs.map(([name]) => name));
  for (const name of legacyNames) {
    if (listedNames.has(name)) continue;
    for (const value of getAll(name)) {
      if (value) pairs.push([name, value]);
    }
  }
  return pairs;
}

export function readRouteQueryList (query: RouteQuery, list: QueryList): QueryListPair[] {
  return readQueryListWithLegacyFallback((name) => {
    const value = query[name];
    return (Array.isArray(value) ? value : [value]).filter((item): item is string => item != null);
  }, list);
}

export function convertLegacyQueryList (query: URLSearchParams, list: QueryList): void {
  const pairs = readQueryListWithLegacyFallback((name) => query.getAll(name), list);
  for (const name of [list.name, ...list.legacyNames]) query.delete(name);
  if (pairs.length) query.set(list.name, formatQueryList(pairs));
}

/** Server serializers escape commas; storefront addresses show them. Expects a query without the leading `?`. */
export function restoreListCommas (query: string): string {
  return query.split('&')
    .map((pair) => ['customization', 'filters'].includes(queryPairName(pair)) ? pair.replace(/%2C/gi, ',') : pair)
    .join('&');
}
