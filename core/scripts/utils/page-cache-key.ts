import { isCredentialQueryName } from '../../helpers/credential-query';

const allowedQueryKeys = new Set(['page', 'customization', 'sort', 'filters']);

export interface PageCacheUrl {
  /** Path and query without ignored parameters: the page cache key and the SSR render URL. */
  cleanUrl: string;
  /** The request's ignored query pairs, in their original encoding, joined with `&`. */
  strippedQuery: string;
}

export function getQueryPairs (search: string): string[] {
  return search.split('&').filter(Boolean);
}

export function queryPairName (pair: string): string {
  const raw = pair.split('=', 1)[0].replace(/\+/g, ' ');
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function splitPageCacheUrl (url: URL, preview = false): PageCacheUrl {
  const kept: string[] = [];
  const stripped: string[] = [];
  for (const pair of getQueryPairs(url.search.slice(1))) {
    const name = queryPairName(pair);
    if (!isCredentialQueryName(name) && (preview || allowedQueryKeys.has(name))) kept.push(pair);
    else stripped.push(pair);
  }
  return {
    cleanUrl: url.pathname + (kept.length ? `?${kept.join('&')}` : ''),
    strippedQuery: stripped.join('&')
  };
}

export function buildPageCacheKey (site: string, cleanUrl: string): string {
  return `page:${encodeURIComponent(site)}:${encodeURIComponent(cleanUrl)}`;
}

export function generatePageCacheKey (site: string, requestUrl: string): string {
  return buildPageCacheKey(site, splitPageCacheUrl(new URL(requestUrl)).cleanUrl);
}

/**
 * Appends the current request's ignored query pairs to a redirect location.
 * Keys the location already contains are kept as they are; a fragment stays last.
 */
export function appendStrippedQuery (location: string, strippedQuery: string): string {
  if (!strippedQuery) {
    return location;
  }

  const hashIndex = location.indexOf('#');
  const hash = hashIndex >= 0 ? location.slice(hashIndex) : '';
  const withoutHash = hashIndex >= 0 ? location.slice(0, hashIndex) : location;
  const queryIndex = withoutHash.indexOf('?');
  const path = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
  const locationPairs = getQueryPairs(queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : '');
  const locationKeys = new Set(locationPairs.map(queryPairName));
  const appendedPairs = getQueryPairs(strippedQuery).filter((pair) => {
    return !locationKeys.has(queryPairName(pair));
  });

  if (!appendedPairs.length) {
    return location;
  }

  return `${path}?${[...locationPairs, ...appendedPairs].join('&')}${hash}`;
}
