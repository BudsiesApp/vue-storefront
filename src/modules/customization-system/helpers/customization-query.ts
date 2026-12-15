import { legacyCustomizationQueryNames } from './legacy-customization-query-names';

export function readCustomizationQuery (query: { getAll: (name: string) => string[] }): [string, string][] {
  const pairs: [string, string][] = [];
  for (const value of query.getAll('customization')) {
    const separator = value.indexOf('.');
    if (separator <= 0 || separator === value.length - 1) continue;
    pairs.push([value.slice(0, separator), value.slice(separator + 1)]);
  }

  const newOptions = new Set(pairs.map(([option]) => option));
  for (const name of legacyCustomizationQueryNames) {
    if (newOptions.has(name)) continue;
    for (const value of query.getAll(name)) {
      if (value) pairs.push([name, value]);
    }
  }
  return pairs;
}

export function readCustomizationRouteQuery (query: Record<string, string | (string | null)[] | null | undefined>): [string, string][] {
  return readCustomizationQuery({
    getAll (name) {
      const value = query[name];
      return (Array.isArray(value) ? value : [value]).filter((item): item is string => item != null);
    }
  });
}

export function convertLegacyCustomizationQuery (query: URLSearchParams): URLSearchParams {
  const pairs = readCustomizationQuery(query);
  const result = new URLSearchParams(query);
  result.delete('customization');
  for (const name of legacyCustomizationQueryNames) result.delete(name);
  for (const [option, value] of pairs) result.append('customization', `${option}.${value}`);
  return result;
}
